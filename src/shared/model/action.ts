import { type ErrorCode } from '@/shared/model/error';

export interface ActionError {
  code: ErrorCode;
  message: string;
}

export type ActionState<T> =
  | { status: 'idle'; data: null; error: null }
  | { status: 'success'; data: T; error: null }
  | { status: 'error'; data: null; error: ActionError };

export function createInitialActionState<T>(): ActionState<T> {
  return {
    status: 'idle',
    data: null,
    error: null,
  };
}
