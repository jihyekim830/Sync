import { ErrorCode } from '@/shared/model/error-code';

export interface ActionState<T> {
  status: 'idle' | 'success' | 'error';
  message?: string;
  data: T | null;
  errors?: Record<string, string[]>;
}

export function createInitialActionState<T>(): ActionState<T> {
  return {
    status: 'idle',
    message: '',
    data: null,
  };
}

export interface ApiErrorResponse {
  error: {
    code: ErrorCode;
    message?: string;
    details?: string;
    errors?: Record<string, string[]>;
  };
}
