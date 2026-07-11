import { ERROR_CODES } from '@/shared/model/error-code';

export interface DbError {
  code?: string;
  message: string;
  details?: string;
}

export type DbResult<T> = { data: T; error: null } | { data: null; error: DbError };

export const ZOD_VALIDATION_ERROR = {
  code: ERROR_CODES.SYSTEM.ZOD_VALIDATION_ERROR,
  message: 'DB 응답 데이터가 정의된 규격과 다릅니다.',
} as const;
