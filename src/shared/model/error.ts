export const AUTH_ERRORS = {
  UNAUTHORIZED: 'AUTH_UNAUTHORIZED',
} as const;

export const ROOM_ERRORS = {
  INVALID_ID: 'ROOM_INVALID_ID',
  MEMBER_NOT_FOUND: 'ROOM_MEMBER_NOT_FOUND',
} as const;

export const SYSTEM_ERRORS = {
  DATABASE_ERROR: 'DATABASE_ERROR',
  ZOD_VALIDATION_ERROR: 'ZOD_VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',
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

export const AUTH_UNAUTHORIZED_ERROR = {
  code: ERROR_CODES.AUTH.UNAUTHORIZED,
  message: '로그인이 필요합니다.',
} as const;

export const ROOM_ID_INVALID_ERROR = {
  code: ERROR_CODES.ROOM.INVALID_ID,
  message: '유효하지 않은 채팅방 ID입니다.',
} as const;

export const ROOM_MEMBER_NOT_FOUND_ERROR = {
  code: ERROR_CODES.ROOM.MEMBER_NOT_FOUND,
  message: '채팅방 참여 정보를 찾을 수 없습니다.',
} as const;

export class AppError extends Error {
  code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'AppError';
    this.code = code;
  }
}
