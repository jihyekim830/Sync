export const REQUEST_ERRORS = {
  INPUT_INVALID: 'REQUEST_INPUT_INVALID',
} as const;

export const AUTH_ERRORS = {
  UNAUTHORIZED: 'AUTH_UNAUTHORIZED',
  SESSION_EXPIRED: 'AUTH_SESSION_EXPIRED',
  CREDENTIALS_INVALID: 'AUTH_CREDENTIALS_INVALID',
  USER_ALREADY_EXISTS: 'AUTH_USER_ALREADY_EXISTS',
  PERMISSION_DENIED: 'AUTH_PERMISSION_DENIED',
} as const;

export const USER_ERRORS = {
  NOT_FOUND: 'USER_NOT_FOUND',
} as const;

export const ROOM_ERRORS = {
  ID_INVALID: 'ROOM_ID_INVALID',
  MEMBER_NOT_FOUND: 'ROOM_MEMBER_NOT_FOUND',
  NOT_FOUND: 'ROOM_NOT_FOUND',
  FULL: 'ROOM_FULL',
  COMPLETED: 'ROOM_COMPLETED',
} as const;

export const MESSAGE_ERRORS = {
  ID_CONFLICT: 'MESSAGE_ID_CONFLICT',
  ID_INVALID: 'MESSAGE_ID_INVALID',
  CONTENT_INVALID: 'MESSAGE_CONTENT_INVALID',
  IMAGE_INVALID: 'MESSAGE_IMAGE_INVALID',
} as const;

export const SYSTEM_ERRORS = {
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
  ZOD_VALIDATION_ERROR: 'ZOD_VALIDATION_ERROR',
  UNEXPECTED_ERROR: 'UNEXPECTED_ERROR',
} as const;

export const ERROR_CODES = {
  REQUEST: REQUEST_ERRORS,
  AUTH: AUTH_ERRORS,
  USER: USER_ERRORS,
  ROOM: ROOM_ERRORS,
  MESSAGE: MESSAGE_ERRORS,
  SYSTEM: SYSTEM_ERRORS,
} as const;

export type ErrorCode =
  | (typeof REQUEST_ERRORS)[keyof typeof REQUEST_ERRORS]
  | (typeof AUTH_ERRORS)[keyof typeof AUTH_ERRORS]
  | (typeof USER_ERRORS)[keyof typeof USER_ERRORS]
  | (typeof ROOM_ERRORS)[keyof typeof ROOM_ERRORS]
  | (typeof MESSAGE_ERRORS)[keyof typeof MESSAGE_ERRORS]
  | (typeof SYSTEM_ERRORS)[keyof typeof SYSTEM_ERRORS];

export interface ApiErrorResponse {
  error: {
    code: ErrorCode;
    message?: string;
  };
}

export const INTERNAL_SERVER_ERROR = {
  code: ERROR_CODES.SYSTEM.INTERNAL_SERVER_ERROR,
  message: '일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
} as const;

export const UNEXPECTED_ERROR = {
  code: ERROR_CODES.SYSTEM.UNEXPECTED_ERROR,
  message: '예기치 않은 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
} as const;

export const ZOD_VALIDATION_ERROR = {
  code: ERROR_CODES.SYSTEM.ZOD_VALIDATION_ERROR,
  message: 'DB 응답 데이터가 정의된 규격과 다릅니다.',
} as const;

export const AUTH_UNAUTHORIZED_ERROR = {
  code: ERROR_CODES.AUTH.UNAUTHORIZED,
  message: '로그인이 필요합니다.',
} as const;

export const AUTH_PERMISSION_DENIED_ERROR = {
  code: ERROR_CODES.AUTH.PERMISSION_DENIED,
  message: '허용되지 않은 요청입니다.',
} as const;

export const AUTH_SESSION_EXPIRED_ERROR = {
  code: ERROR_CODES.AUTH.SESSION_EXPIRED,
  message: '세션이 만료되었습니다. 다시 로그인해 주세요.',
} as const;

export const USER_NOT_FOUND_ERROR = {
  code: ERROR_CODES.USER.NOT_FOUND,
  message: '사용자를 찾을 수 없습니다.',
} as const;

export const MESSAGE_ID_CONFLICT_ERROR = {
  code: ERROR_CODES.MESSAGE.ID_CONFLICT,
  message: '이미 전송되었거나 중복된 메시지입니다.',
} as const;

export const MESSAGE_ID_INVALID_ERROR = {
  code: ERROR_CODES.MESSAGE.ID_INVALID,
  message: '유효하지 않은 메시지 ID입니다.',
} as const;

export const MESSAGE_CONTENT_INVALID_ERROR = {
  code: ERROR_CODES.MESSAGE.CONTENT_INVALID,
  message: '유효하지 않은 메시지 형식입니다.',
} as const;

export const ROOM_ID_INVALID_ERROR = {
  code: ERROR_CODES.ROOM.ID_INVALID,
  message: '유효하지 않은 채팅방 ID입니다.',
} as const;

export const ROOM_MEMBER_NOT_FOUND_ERROR = {
  code: ERROR_CODES.ROOM.MEMBER_NOT_FOUND,
  message: '채팅방 참여 정보를 찾을 수 없습니다.',
} as const;

export const AUTH_CREDENTIALS_INVALID_ERROR = {
  code: ERROR_CODES.AUTH.CREDENTIALS_INVALID,
  message: '이메일 또는 비밀번호가 일치하지 않습니다.',
} as const;

export const AUTH_USER_ALREADY_EXISTS_ERROR = {
  code: ERROR_CODES.AUTH.USER_ALREADY_EXISTS,
  message: '이미 등록된 이메일입니다.',
} as const;

export const ROOM_NOT_FOUND_ERROR = {
  code: ERROR_CODES.ROOM.NOT_FOUND,
  message: '채팅방을 찾을 수 없습니다.',
} as const;

export const ROOM_FULL_ERROR = {
  code: ERROR_CODES.ROOM.FULL,
  message: '채팅방 정원이 가득 찼습니다.',
} as const;

export const ROOM_COMPLETED_ERROR = {
  code: ERROR_CODES.ROOM.COMPLETED,
  message: '종료된 채팅방입니다.',
} as const;

export class AppError extends Error {
  code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'AppError';
    this.code = code;
  }
}
