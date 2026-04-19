/**
 * Application-wide constants
 * 
 * This file centralizes all magic numbers and configuration values
 * to improve code maintainability and reduce code smells.
 */

/**
 * Storage-related constants
 * Used for managing localStorage quota, compression, and data persistence
 */
export const STORAGE_CONSTANTS = {
  /** Maximum storage quota in bytes (4MB) */
  STORAGE_QUOTA: 4 * 1024 * 1024,
  /** Maximum number of resumes a user can create */
  MAX_RESUMES: 20,
  /** Maximum history entries per resume for undo/redo functionality */
  MAX_HISTORY_PER_RESUME: 10,
  /** Minimum data size in bytes to trigger compression */
  COMPRESSION_THRESHOLD: 1024,
  /** LocalStorage key for resume data */
  STORAGE_KEY: 'resume-storage',
  /** LocalStorage key for backup data */
  BACKUP_KEY: 'resume-storage-backup',
  /** Storage monitoring interval in milliseconds (30 seconds) */
  MONITOR_INTERVAL_MS: 30000,
  /** Minimum size change in bytes to trigger storage stats update */
  SIZE_CHANGE_THRESHOLD: 1024,
} as const;

/**
 * AI service-related constants
 * Used for AI API calls, retry logic, and debouncing
 */
export const AI_CONSTANTS = {
  /** Default temperature for AI responses (lower = more focused) */
  DEFAULT_TEMPERATURE: 0.3,
  /** Default maximum tokens for standard AI responses */
  DEFAULT_MAX_TOKENS: 4096,
  /** Maximum tokens for large AI responses (e.g., resume generation) */
  LARGE_MAX_TOKENS: 8192,
  /** Default number of retry attempts for failed API calls */
  DEFAULT_MAX_RETRIES: 2,
  /** Default delay between retries in milliseconds */
  DEFAULT_RETRY_DELAY_MS: 1000,
  /** Debounce delay for auto-save and quality score calculation */
  DEBOUNCE_DELAY_MS: 2000,
} as const;

/**
 * Validation-related constants
 * Used for input validation across the application
 */
export const VALIDATION_CONSTANTS = {
  /** Minimum length for API tokens */
  MIN_TOKEN_LENGTH: 10,
  /** Minimum digits for international phone numbers */
  MIN_PHONE_DIGITS_INTERNATIONAL: 6,
  /** Maximum digits for international phone numbers */
  MAX_PHONE_DIGITS_INTERNATIONAL: 14,
} as const;

/**
 * File upload-related constants
 * Used for file validation and size limits
 */
export const FILE_CONSTANTS = {
  /** Maximum size per file in bytes (10MB) */
  MAX_FILE_SIZE: 10 * 1024 * 1024,
  /** Maximum number of files that can be uploaded at once */
  MAX_TOTAL_FILES: 10,
  /** Maximum total size for all files in bytes (50MB) */
  MAX_TOTAL_SIZE: 50 * 1024 * 1024,
  /** Maximum filename length */
  MAX_FILENAME_LENGTH: 255,
  /** Number of bytes to preview when checking file content */
  CONTENT_PREVIEW_BYTES: 8192,
} as const;

/**
 * UI-related constants
 * Used for consistent UI component sizing
 */
export const UI_CONSTANTS = {
  /** Default button height in Tailwind units */
  BUTTON_HEIGHT_DEFAULT: 10,
  /** Small button height in Tailwind units */
  BUTTON_HEIGHT_SMALL: 8,
  /** Extra small button height in Tailwind units */
  BUTTON_HEIGHT_EXTRA_SMALL: 7,
} as const;

/**
 * Score threshold constants
 * Used for determining quality levels in ATS scores and quality assessments
 */
export const SCORE_THRESHOLDS = {
  /** Score threshold for excellent rating (>= 80) */
  EXCELLENT: 80,
  /** Score threshold for good rating (>= 60) */
  GOOD: 60,
} as const;

/**
 * HTTP status code constants
 * Used for handling API response status codes
 */
export const HTTP_STATUS = {
  /** Bad Request */
  BAD_REQUEST: 400,
  /** Unauthorized */
  UNAUTHORIZED: 401,
  /** Too Many Requests */
  TOO_MANY_REQUESTS: 429,
  /** Internal Server Error */
  INTERNAL_SERVER_ERROR: 500,
} as const;
