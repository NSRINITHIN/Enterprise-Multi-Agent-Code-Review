/**
 * Utility Functions and Classes
 *
 * Exports error handling, rate limiting, logging, and report generation utilities.
 */

import { withRetry, withTimeout, withRetryAndTimeout } from './error-handler.js';

export { withRetry, withTimeout, withRetryAndTimeout } from './error-handler.js';
export type { RetryOptions, TimeoutOptions } from './error-handler.js';

export { RateLimiter } from './rate-limiter.js';
export type { RateLimiterConfig } from './rate-limiter.js';

export { Logger, createLogger, LogLevel } from './logger.js';

export { ReportGenerator } from './report-generator.js';

export default {
  errorHandling: {
    withRetry,
    withTimeout,
    withRetryAndTimeout,
  },
};
