import { isAuthSessionMissingError } from '@supabase/supabase-js';

import { createServerClient } from '@/shared/lib/supabase/server';
import { type GetAuthenticatedUserResult } from '@/shared/model/auth';
import { AUTH_UNAUTHORIZED_ERROR, INTERNAL_SERVER_ERROR } from '@/shared/model/error';

export async function getAuthenticatedUser(): Promise<GetAuthenticatedUserResult> {
  const supabase = await createServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    const isUnauthenticated = error.status === 401 || isAuthSessionMissingError(error);

    if (isUnauthenticated) {
      return { user: null, error: AUTH_UNAUTHORIZED_ERROR };
    }

    console.error('[Supabase Auth Error in getAuthenticatedUser]:', error);
    return { user: null, error: INTERNAL_SERVER_ERROR };
  }

  if (!user) {
    console.error('[Supabase Auth Error in getAuthenticatedUser]: user is null without error');
    return { user: null, error: INTERNAL_SERVER_ERROR };
  }

  return { user, error: null };
}
