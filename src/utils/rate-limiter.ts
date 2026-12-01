/**
 * Rate Limiter
 *
 * Prevents API throttling using token bucket algorithm with sliding window.
 * Tracks requests and tokens in a sliding 60-second time window.
 */

export interface RateLimiterConfig {
  maxRequestsPerMinute?: number;
  maxTokensPerMinute?: number;
  maxConcurrentRequests?: number;
}

interface RequestRecord {
  timestamp: number;
  tokens: number;
}

/**
 * Rate Limiter using sliding window approach
 *
 * The sliding window tracks requests made in the last 60 seconds:
 * - At any moment, only count requests from the past 60 seconds
 * - As time passes, old requests "fall off" the window
 * - Provides smooth rate limiting vs. fixed time buckets
 */
export class RateLimiter {
  private requestHistory: RequestRecord[] = [];
  private activeRequests = 0;
  private waitQueue: Array<() => void> = [];

  private readonly maxRequestsPerMinute: number;
  private readonly maxTokensPerMinute: number;
  private readonly maxConcurrentRequests: number;
  private readonly windowMs = 60 * 1000; // 60 seconds

  constructor(config: RateLimiterConfig = {}) {
    this.maxRequestsPerMinute = config.maxRequestsPerMinute || 30;
    this.maxTokensPerMinute = config.maxTokensPerMinute || 90000;
    this.maxConcurrentRequests = config.maxConcurrentRequests || 5;
  }

  /**
   * Prune old records outside the sliding window
   *
   * Filters requestHistory to keep only records from the last 60 seconds
   */
  private pruneOldRecords(): void {
    const now = Date.now();
    const windowStart = now - this.windowMs;

    this.requestHistory = this.requestHistory.filter(
      (record) => record.timestamp > windowStart,
    );
  }

  /**
   * Check if request can proceed immediately without waiting
   */
  private canProceed(estimatedTokens: number): boolean {
    this.pruneOldRecords();

    // Check concurrent request limit
    if (this.activeRequests >= this.maxConcurrentRequests) {
      return false;
    }

    // Check requests per minute limit
    if (this.requestHistory.length >= this.maxRequestsPerMinute) {
      return false;
    }

    // Check tokens per minute limit
    const totalTokens = this.requestHistory.reduce((sum, r) => sum + r.tokens, 0);
    if (totalTokens + estimatedTokens > this.maxTokensPerMinute) {
      return false;
    }

    return true;
  }

  /**
   * Wait for a concurrent request slot
   *
   * Creates a Promise and adds its resolve function to waitQueue.
   * The resolve will be called later by release()
   */
  private waitForSlot(): Promise<void> {
    return new Promise((resolve) => {
      if (this.activeRequests < this.maxConcurrentRequests) {
        resolve();
      } else {
        this.waitQueue.push(resolve);
      }
    });
  }

  /**
   * Wait until rate limits allow the request
   *
   * Loops while canProceed() returns false,
   * calculates wait time based on when the oldest request expires
   */
  private async waitForRateLimit(estimatedTokens: number): Promise<void> {
    while (!this.canProceed(estimatedTokens)) {
      this.pruneOldRecords();

      if (this.requestHistory.length === 0) {
        // No requests in window, can proceed immediately
        return;
      }

      // Calculate how long until the oldest request expires
      const oldestRequestTime = this.requestHistory[0]!.timestamp;
      const expiryTime = oldestRequestTime + this.windowMs;
      const waitTime = Math.max(100, expiryTime - Date.now());

      // Sleep and check again
      await new Promise((resolve) => setTimeout(resolve, waitTime));
    }
  }

  /**
   * Acquire a request slot
   *
   * Main entry point for acquiring rate limit capacity
   */
  public async acquire(estimatedTokens: number = 1000): Promise<void> {
    // Wait for concurrent slot
    await this.waitForSlot();

    // Wait for rate limit
    await this.waitForRateLimit(estimatedTokens);

    // Record the request
    this.activeRequests++;
    this.requestHistory.push({
      timestamp: Date.now(),
      tokens: estimatedTokens,
    });
  }

  /**
   * Release a request slot
   *
   * Signals completion and allows next waiting request to proceed
   */
  public release(): void {
    this.activeRequests--;

    // Process next waiting request
    const nextResolve = this.waitQueue.shift();
    if (nextResolve) {
      nextResolve();
    }
  }

  /**
   * Get current rate limiter stats
   */
  public getStats(): {
    activeRequests: number;
    recordedRequests: number;
    totalTokens: number;
    waitingRequests: number;
  } {
    this.pruneOldRecords();

    const totalTokens = this.requestHistory.reduce((sum, r) => sum + r.tokens, 0);

    return {
      activeRequests: this.activeRequests,
      recordedRequests: this.requestHistory.length,
      totalTokens,
      waitingRequests: this.waitQueue.length,
    };
  }

  /**
   * Reset the rate limiter
   */
  public reset(): void {
    this.requestHistory = [];
    this.activeRequests = 0;
    this.waitQueue = [];
  }
}

export default RateLimiter;
