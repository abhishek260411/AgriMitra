export class OrderError extends Error {
  constructor(message: string, public retryable: boolean = true) {
    super(message);
    this.name = 'OrderError';
    Object.setPrototypeOf(this, OrderError.prototype);
  }
}

export const withRetry = async <T>(
  operation: () => Promise<T>,
  maxRetries = 3,
  delay = 1000
): Promise<T> => {
  let lastError: Error | null = null;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;
      const isRetryable = error?.retryable ?? true;

      if (!isRetryable || attempt === maxRetries) {
        if (isRetryable === false) {
          throw error;
        }
        throw new OrderError(error.message, false);
      }
      
      // Exponential backoff
      const waitTime = delay * Math.pow(2, attempt - 1);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
  
  throw lastError || new OrderError('Unknown error occurred');
};
