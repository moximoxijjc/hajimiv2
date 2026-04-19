export enum ErrorType {
  AI_SERVICE_UNAVAILABLE = 'AI_SERVICE_UNAVAILABLE',
  AI_REQUEST_FAILED = 'AI_REQUEST_FAILED',
  AI_RESPONSE_INVALID = 'AI_RESPONSE_INVALID',
  AI_RATE_LIMIT = 'AI_RATE_LIMIT',
  AI_API_KEY_INVALID = 'AI_API_KEY_INVALID',
  
  PDF_EXPORT_FAILED = 'PDF_EXPORT_FAILED',
  PDF_SERVER_UNAVAILABLE = 'PDF_SERVER_UNAVAILABLE',
  PDF_GENERATION_ERROR = 'PDF_GENERATION_ERROR',
  
  IMAGE_LOAD_FAILED = 'IMAGE_LOAD_FAILED',
  IMAGE_TIMEOUT = 'IMAGE_TIMEOUT',
  
  NETWORK_ERROR = 'NETWORK_ERROR',
  NETWORK_TIMEOUT = 'NETWORK_TIMEOUT',
  NETWORK_OFFLINE = 'NETWORK_OFFLINE',
  
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface ErrorInfo {
  type: ErrorType;
  message: string;
  suggestion: string;
  retryable: boolean;
  fallbackAvailable: boolean;
}

export const ERROR_CONFIGS: Record<ErrorType, Omit<ErrorInfo, 'type'>> = {
  [ErrorType.AI_SERVICE_UNAVAILABLE]: {
    message: 'errors.ai.serviceUnavailable',
    suggestion: 'errors.ai.serviceUnavailableSuggestion',
    retryable: true,
    fallbackAvailable: true,
  },
  [ErrorType.AI_REQUEST_FAILED]: {
    message: 'errors.ai.requestFailed',
    suggestion: 'errors.ai.requestFailedSuggestion',
    retryable: true,
    fallbackAvailable: true,
  },
  [ErrorType.AI_RESPONSE_INVALID]: {
    message: 'errors.ai.responseInvalid',
    suggestion: 'errors.ai.responseInvalidSuggestion',
    retryable: true,
    fallbackAvailable: false,
  },
  [ErrorType.AI_RATE_LIMIT]: {
    message: 'errors.ai.rateLimit',
    suggestion: 'errors.ai.rateLimitSuggestion',
    retryable: true,
    fallbackAvailable: false,
  },
  [ErrorType.AI_API_KEY_INVALID]: {
    message: 'errors.ai.apiKeyInvalid',
    suggestion: 'errors.ai.apiKeyInvalidSuggestion',
    retryable: false,
    fallbackAvailable: false,
  },
  
  [ErrorType.PDF_EXPORT_FAILED]: {
    message: 'errors.pdf.exportFailed',
    suggestion: 'errors.pdf.exportFailedSuggestion',
    retryable: true,
    fallbackAvailable: true,
  },
  [ErrorType.PDF_SERVER_UNAVAILABLE]: {
    message: 'errors.pdf.serverUnavailable',
    suggestion: 'errors.pdf.serverUnavailableSuggestion',
    retryable: true,
    fallbackAvailable: true,
  },
  [ErrorType.PDF_GENERATION_ERROR]: {
    message: 'errors.pdf.generationError',
    suggestion: 'errors.pdf.generationErrorSuggestion',
    retryable: true,
    fallbackAvailable: true,
  },
  
  [ErrorType.IMAGE_LOAD_FAILED]: {
    message: 'errors.image.loadFailed',
    suggestion: 'errors.image.loadFailedSuggestion',
    retryable: true,
    fallbackAvailable: true,
  },
  [ErrorType.IMAGE_TIMEOUT]: {
    message: 'errors.image.timeout',
    suggestion: 'errors.image.timeoutSuggestion',
    retryable: true,
    fallbackAvailable: true,
  },
  
  [ErrorType.NETWORK_ERROR]: {
    message: 'errors.network.error',
    suggestion: 'errors.network.errorSuggestion',
    retryable: true,
    fallbackAvailable: false,
  },
  [ErrorType.NETWORK_TIMEOUT]: {
    message: 'errors.network.timeout',
    suggestion: 'errors.network.timeoutSuggestion',
    retryable: true,
    fallbackAvailable: false,
  },
  [ErrorType.NETWORK_OFFLINE]: {
    message: 'errors.network.offline',
    suggestion: 'errors.network.offlineSuggestion',
    retryable: false,
    fallbackAvailable: false,
  },
  
  [ErrorType.UNKNOWN_ERROR]: {
    message: 'errors.unknown',
    suggestion: 'errors.unknownSuggestion',
    retryable: true,
    fallbackAvailable: false,
  },
};

export function getErrorInfo(type: ErrorType): ErrorInfo {
  const config = ERROR_CONFIGS[type] || ERROR_CONFIGS[ErrorType.UNKNOWN_ERROR];
  return {
    type,
    ...config,
  };
}

export function classifyError(error: unknown): ErrorType {
  if (!navigator.onLine) {
    return ErrorType.NETWORK_OFFLINE;
  }
  
  if (error instanceof Error) {
    const errorMessage = error.message.toLowerCase();
    
    if (errorMessage.includes('timeout') || errorMessage.includes('timed out')) {
      if (errorMessage.includes('image')) {
        return ErrorType.IMAGE_TIMEOUT;
      }
      if (errorMessage.includes('pdf')) {
        return ErrorType.PDF_SERVER_UNAVAILABLE;
      }
      return ErrorType.NETWORK_TIMEOUT;
    }
    
    if (errorMessage.includes('api key') || errorMessage.includes('unauthorized') || errorMessage.includes('401')) {
      return ErrorType.AI_API_KEY_INVALID;
    }
    
    if (errorMessage.includes('rate limit') || errorMessage.includes('429')) {
      return ErrorType.AI_RATE_LIMIT;
    }
    
    if (errorMessage.includes('network') || errorMessage.includes('fetch') || errorMessage.includes('failed to fetch')) {
      return ErrorType.NETWORK_ERROR;
    }
    
    if (errorMessage.includes('pdf') || errorMessage.includes('export')) {
      if (errorMessage.includes('server')) {
        return ErrorType.PDF_SERVER_UNAVAILABLE;
      }
      return ErrorType.PDF_EXPORT_FAILED;
    }
    
    if (errorMessage.includes('image') || errorMessage.includes('img')) {
      return ErrorType.IMAGE_LOAD_FAILED;
    }
    
    if (errorMessage.includes('ai') || errorMessage.includes('optimize') || errorMessage.includes('model')) {
      if (errorMessage.includes('invalid') || errorMessage.includes('format')) {
        return ErrorType.AI_RESPONSE_INVALID;
      }
      return ErrorType.AI_REQUEST_FAILED;
    }
  }
  
  return ErrorType.UNKNOWN_ERROR;
}

export interface RetryConfig {
  maxRetries: number;
  retryDelay: number;
  exponentialBackoff: boolean;
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  retryDelay: 1000,
  exponentialBackoff: true,
};

export async function withRetry<T>(
  operation: () => Promise<T>,
  config: Partial<RetryConfig> = {}
): Promise<T> {
  const finalConfig = { ...DEFAULT_RETRY_CONFIG, ...config };
  let lastError: Error | undefined;
  
  for (let attempt = 0; attempt <= finalConfig.maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      const errorType = classifyError(error);
      const errorInfo = getErrorInfo(errorType);
      
      if (!errorInfo.retryable || attempt === finalConfig.maxRetries) {
        throw error;
      }
      
      const delay = finalConfig.exponentialBackoff
        ? finalConfig.retryDelay * Math.pow(2, attempt)
        : finalConfig.retryDelay;
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
}
