import { type User } from '@supabase/supabase-js';

import { type ErrorCode } from '@/shared/model/error';

export interface AuthError {
  code: ErrorCode;
  message: string;
}

export type GetAuthenticatedUserResult =
  | {
      user: User;
      error: null;
    }
  | {
      user: null;
      error: AuthError;
    };

export const AUTH_REDIRECT_REASON = {
  SESSION_EXPIRED: 'session_expired',
} as const;

export type AuthRedirectReason = (typeof AUTH_REDIRECT_REASON)[keyof typeof AUTH_REDIRECT_REASON];
