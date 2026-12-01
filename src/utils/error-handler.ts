/**
 * Error Handler Utilities
 *
 * Provides retry logic with exponential backoff and timeout wrappers.
 */

import { ReviewError } from '../types/index.js';

export interface RetryOptions {
  maxRetries?: number;
  initialDelayMs?: number;
  backoffMultiplier?: number;
  maxDelayMs?: number;
  jitterFactor?: number; // 0-1, adds randomness to prevent thundering herd
}

export interface TimeoutOptions {
  timeoutMs?: number;
}

/**
 * Retry logic with exponential backoff and jitter
 *
 * Algorithm:
 * 1. Try to execute the function
 * 2. If it succeeds, return the result
 * 3. If it fails and retries remain:
 *    - Calculate backoff delay: initialDelayMs * (backoffMultiplier ^ attemptNumber)
 *    - Add jitter (random delay 0-100ms) to prevent thundering herd
 *    - Wait for the calculated duration
 *    - Retry
 * 4. If all retries exhausted, throw ReviewError with RETRY_EXHAUSTED code
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const {
    maxRetries = 3,
    initialDelayMs = 1000,
    backoffMultiplier = 2,
    maxDelayMs = 30000,
    jitterFactor = 0.1,
  } = options;

  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt === maxRetries) {
        // Retries exhausted
        throw new ReviewError(
          'RETRY_EXHAUSTED',
          `Operation failed after ${maxRetries + 1} attempts: ${lastError.message}`,
          { originalError: lastError, attempts: maxRetries + 1 },
        );
      }

      // Calculate exponential backoff delay
      const exponentialDelay = initialDelayMs * Math.pow(backoffMultiplier, attempt);
      const cappedDelay = Math.min(exponentialDelay, maxDelayMs);

      // Add jitter (random delay 0-100ms * jitterFactor)
      const jitter = Math.random() * 100 * jitterFactor;
      const totalDelay = cappedDelay + jitter;

      // Wait before retrying
      await new Promise((resolve) => setTimeout(resolve, totalDelay));
    }
  }

  // This should never be reached, but TypeScript requires a return
  throw lastError || new ReviewError('UNKNOWN', 'Unknown retry error');
}

/**
 * Timeout wrapper using Promise.race
 *
 * Algorithm:
 * 1. Race the provided function against a timeout promise
 * 2. The timeout promise should reject after timeoutMs milliseconds
 * 3. Whichever completes first wins
 */
export async function withTimeout<T>(
  fn: () => Promise<T>,
  options: TimeoutOptions = {},
): Promise<T> {
  const { timeoutMs = 30000 } = options;

  const timeoutPromise = new Promise<T>((_resolve, reject) => {
    setTimeout(() => {
      reject(
        new ReviewError(
          'TIMEOUT',
          `Operation timed out after ${timeoutMs}ms`,
          { timeoutMs },
        ),
      );
    }, timeoutMs);
  });

  return Promise.race([fn(), timeoutPromise]);
}

/**
 * Combine retry and timeout logic
 */
export async function withRetryAndTimeout<T>(
  fn: () => Promise<T>,
  retryOptions: RetryOptions = {},
  timeoutOptions: TimeoutOptions = {},
): Promise<T> {
  return withRetry(
    () => withTimeout(fn, timeoutOptions),
    retryOptions,
  );
}

export default {
  withRetry,
  withTimeout,
  withRetryAndTimeout,
};
