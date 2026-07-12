import { ErrorCode } from '@/shared/model/error-code';

export interface ApiErrorResponse {
  error: {
    code: ErrorCode;
    message?: string;
    details?: string;
    errors?: Record<string, string[]>;
  };
}

export class ApiError extends Error {
  statusCode: number;
  info: ApiErrorResponse['error'];

  constructor(statusCode: number, errorData: ApiErrorResponse['error']) {
    super(errorData.message ?? '요청을 처리하는 중 오류가 발생했습니다.');
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.info = errorData;
  }
}
