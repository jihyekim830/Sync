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
