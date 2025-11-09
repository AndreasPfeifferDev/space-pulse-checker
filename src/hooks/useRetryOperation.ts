import { useState } from 'react';

interface RetryConfig {
  maxAttempts?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  backoffMultiplier?: number;
  retryableErrors?: string[];
}

const defaultConfig: Required<RetryConfig> = {
  maxAttempts: 3,
  initialDelayMs: 1000,
  maxDelayMs: 10000,
  backoffMultiplier: 2,
  retryableErrors: [
    'FetchError',
    'NetworkError',
    'PGRST301', // JWT expired
    'PGRST116', // Row level security violation (can be transient)
    '23505', // Unique violation (can retry with different data)
  ],
};

export const useRetryOperation = (config: RetryConfig = {}) => {
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const mergedConfig = { ...defaultConfig, ...config };

  const shouldRetry = (error: any, attempt: number): boolean => {
    if (attempt >= mergedConfig.maxAttempts) return false;
    
    const errorCode = error?.code || error?.name || '';
    const errorMessage = error?.message || '';
    
    return mergedConfig.retryableErrors.some(
      retryable => errorCode.includes(retryable) || errorMessage.includes(retryable)
    );
  };

  const calculateDelay = (attempt: number): number => {
    const delay = mergedConfig.initialDelayMs * Math.pow(mergedConfig.backoffMultiplier, attempt);
    return Math.min(delay, mergedConfig.maxDelayMs);
  };

  const executeWithRetry = async <T>(
    operation: () => Promise<T>,
    onRetry?: (attempt: number, error: any) => void
  ): Promise<T> => {
    let lastError: any;
    
    for (let attempt = 0; attempt < mergedConfig.maxAttempts; attempt++) {
      try {
        setRetryCount(attempt);
        const result = await operation();
        setIsRetrying(false);
        setRetryCount(0);
        return result;
      } catch (error: any) {
        lastError = error;
        
        if (!shouldRetry(error, attempt)) {
          setIsRetrying(false);
          setRetryCount(0);
          throw error;
        }
        
        setIsRetrying(true);
        
        if (onRetry) {
          onRetry(attempt + 1, error);
        }
        
        const delay = calculateDelay(attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    setIsRetrying(false);
    setRetryCount(0);
    throw lastError;
  };

  return {
    executeWithRetry,
    isRetrying,
    retryCount,
  };
};
