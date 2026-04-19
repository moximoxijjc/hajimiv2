import { useState, useCallback, useEffect } from "react";
import { useTranslations } from "@/i18n/compat/client";
import { toast } from "sonner";
import {
  ErrorType,
  classifyError,
  getErrorInfo,
  withRetry,
  type ErrorInfo,
  type RetryConfig,
} from "@/types/errors";

interface UseNetworkRequestOptions {
  maxRetries?: number;
  retryDelay?: number;
  exponentialBackoff?: boolean;
  showErrorToast?: boolean;
  onSuccess?: (data: any) => void;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface UseNetworkRequestReturn<T> {
  data: T | null;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  isLoading: boolean;
  execute: () => Promise<T | null>;
  retry: () => Promise<T | null>;
  reset: () => void;
}

export function useNetworkRequest<T>(
  requestFn: () => Promise<T>,
  options: UseNetworkRequestOptions = {}
): UseNetworkRequestReturn<T> {
  const {
    maxRetries = 3,
    retryDelay = 1000,
    exponentialBackoff = true,
    showErrorToast = true,
    onSuccess,
    onError,
  } = options;

  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [errorInfo, setErrorInfo] = useState<ErrorInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const t = useTranslations("errors");

  const execute = useCallback(async (): Promise<T | null> => {
    setIsLoading(true);
    setError(null);
    setErrorInfo(null);

    try {
      const result = await withRetry(requestFn, {
        maxRetries,
        retryDelay,
        exponentialBackoff,
      });

      setData(result);
      onSuccess?.(result);
      return result;
    } catch (err) {
      const errorObj = err instanceof Error ? err : new Error(String(err));
      const errorType = classifyError(errorObj);
      const info = getErrorInfo(errorType);

      setError(errorObj);
      setErrorInfo(info);
      onError?.(errorObj, info);

      if (showErrorToast) {
        toast.error(t(info.message), {
          description: t(info.suggestion),
          action: info.retryable
            ? {
                label: t("retry"),
                onClick: () => execute(),
              }
            : undefined,
        });
      }

      return null;
    } finally {
      setIsLoading(false);
    }
  }, [requestFn, maxRetries, retryDelay, exponentialBackoff, showErrorToast, onSuccess, onError, t]);

  const retry = useCallback(async (): Promise<T | null> => {
    return execute();
  }, [execute]);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setErrorInfo(null);
    setIsLoading(false);
  }, []);

  return {
    data,
    error,
    errorInfo,
    isLoading,
    execute,
    retry,
    reset,
  };
}

interface UseFetchOptions extends RequestInit, UseNetworkRequestOptions {
  url: string;
}

export function useFetch<T = any>(options: UseFetchOptions): UseNetworkRequestReturn<T> & {
  refetch: () => Promise<T | null>;
} {
  const { url, ...fetchOptions } = options;

  const requestFn = useCallback(async () => {
    const response = await fetch(url, fetchOptions);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Request failed: ${response.status}`);
    }

    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      return response.json();
    }

    return response.blob();
  }, [url, JSON.stringify(fetchOptions)]);

  const networkRequest = useNetworkRequest<T>(requestFn as () => Promise<T>, options);

  return {
    ...networkRequest,
    refetch: networkRequest.retry,
  };
}

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const t = useTranslations("errors");

  const handleOnline = useCallback(() => {
    setIsOnline(true);
    toast.success(t("network.online") || "网络已连接");
  }, [t]);

  const handleOffline = useCallback(() => {
    setIsOnline(false);
    toast.error(t("network.offline"), {
      description: t("network.offlineSuggestion"),
    });
  }, [t]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
      }
    };
  }, [handleOnline, handleOffline]);

  return {
    isOnline,
    isOffline: !isOnline,
  };
}
