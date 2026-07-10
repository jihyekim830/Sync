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
