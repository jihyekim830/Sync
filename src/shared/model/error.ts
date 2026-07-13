export const AUTH_ERRORS = {
  UNAUTHORIZED: 'AUTH_UNAUTHORIZED',
} as const;

export const ROOM_ERRORS = {
  MEMBER_NOT_FOUND: 'ROOM_MEMBER_NOT_FOUND',
} as const;

export const SYSTEM_ERRORS = {
  DATABASE_ERROR: 'DATABASE_ERROR',
  ZOD_VALIDATION_ERROR: 'ZOD_VALIDATION_ERROR',
} as const;

export const ERROR_CODES = {
  AUTH: AUTH_ERRORS,
  ROOM: ROOM_ERRORS,
  SYSTEM: SYSTEM_ERRORS,
} as const;

export type ErrorCode =
  | (typeof AUTH_ERRORS)[keyof typeof AUTH_ERRORS]
  | (typeof ROOM_ERRORS)[keyof typeof ROOM_ERRORS]
  | (typeof SYSTEM_ERRORS)[keyof typeof SYSTEM_ERRORS];

export interface ApiErrorResponse {
  error: {
    code: ErrorCode;
    message?: string;
    details?: string;
    errors?: Record<string, string[]>;
  };
}

export interface DbError {
  code?: string;
  message: string;
  details?: string;
}

export const ZOD_VALIDATION_ERROR = {
  code: ERROR_CODES.SYSTEM.ZOD_VALIDATION_ERROR,
  message: 'DB 응답 데이터가 정의된 규격과 다릅니다.',
} as const;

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
