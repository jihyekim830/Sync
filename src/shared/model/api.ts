import { ErrorCode } from '@/shared/model/error-code';

export interface ApiErrorResponse {
  error: {
    code: ErrorCode;
    message?: string;
    details?: string;
    errors?: Record<string, string[]>;
  };
}
