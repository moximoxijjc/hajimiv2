import React, { useState, useCallback, useEffect } from "react";
import { useTranslations } from "@/i18n/compat/client";
import { 
  ErrorType, 
  classifyError, 
  getErrorInfo,
  type ErrorInfo 
} from "@/types/errors";
import { toast } from "sonner";

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  fallbackClassName?: string;
  fallbackStyle?: React.CSSProperties;
  showPlaceholder?: boolean;
  showErrorToast?: boolean;
  retryCount?: number;
  onLoad?: () => void;
  onError?: (error: Error) => void;
}

const PlaceholderImage: React.FC<{
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}> = ({ alt, className, style }) => {
  const t = useTranslations("errors");
  
  return (
    <div
      className={`flex items-center justify-center bg-gray-100 dark:bg-gray-800 ${className || ""}`}
      style={style}
      role="img"
      aria-label={t("image.placeholderAlt")}
    >
      <div className="text-center p-4">
        <svg
          className="mx-auto h-12 w-12 text-gray-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          {alt}
        </p>
      </div>
    </div>
  );
};

const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt,
  className,
  style,
  fallbackClassName,
  fallbackStyle,
  showPlaceholder = true,
  showErrorToast = false,
  retryCount = 2,
  onLoad,
  onError,
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentRetry, setCurrentRetry] = useState(0);
  const [errorInfo, setErrorInfo] = useState<ErrorInfo | null>(null);
  const t = useTranslations("errors");

  const handleError = useCallback((event: React.SyntheticEvent<HTMLImageElement>) => {
    const imgElement = event.currentTarget;
    const errorMessage = `Failed to load image: ${imgElement.src}`;
    const errorObj = new Error(errorMessage);
    
    const errorType = classifyError(errorObj);
    const info = getErrorInfo(errorType);
    setErrorInfo(info);
    
    if (currentRetry < retryCount && info.retryable) {
      setCurrentRetry(prev => prev + 1);
      setIsLoading(true);
      
      const img = new Image();
      img.onload = () => {
        setIsLoading(false);
        setHasError(false);
        setErrorInfo(null);
        onLoad?.();
      };
      img.onerror = () => {
        setIsLoading(false);
        setHasError(true);
        onError?.(errorObj);
      };
      img.src = `${src}?retry=${currentRetry + 1}`;
    } else {
      setIsLoading(false);
      setHasError(true);
      onError?.(errorObj);
      
      if (showErrorToast) {
        toast.error(t(info.message), {
          description: t(info.suggestion),
        });
      }
    }
  }, [currentRetry, retryCount, src, onError, onLoad, showErrorToast, t]);

  const handleLoad = useCallback(() => {
    setIsLoading(false);
    setHasError(false);
    setErrorInfo(null);
    onLoad?.();
  }, [onLoad]);

  useEffect(() => {
    setHasError(false);
    setIsLoading(true);
    setCurrentRetry(0);
    setErrorInfo(null);
  }, [src]);

  if (hasError && showPlaceholder) {
    return <PlaceholderImage alt={alt} className={fallbackClassName || className} style={fallbackStyle || style} />;
  }

  return (
    <div className="relative">
      {isLoading && (
        <div 
          className={`absolute inset-0 flex items-center justify-center bg-gray-50 dark:bg-gray-900 ${className || ""}`}
          style={style}
        >
          <div className="animate-pulse flex space-x-2">
            <div className="h-3 w-3 bg-gray-300 rounded-full"></div>
            <div className="h-3 w-3 bg-gray-300 rounded-full"></div>
            <div className="h-3 w-3 bg-gray-300 rounded-full"></div>
          </div>
        </div>
      )}
      <img
        src={src}
        alt={alt}
        className={className}
        style={{ ...style, display: isLoading ? 'none' : 'block' }}
        onError={handleError}
        onLoad={handleLoad}
      />
    </div>
  );
};

export default ImageWithFallback;
export { PlaceholderImage };
