'use server';

import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';
import { INTERNAL_SERVER_ERROR } from '@/shared/model/error';

export default async function logoutAction(): Promise<ActionState<null>> {
  const supabase = await createServerClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error('[Supabase Error in signOut]:', error);
    return {
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    };
  }

  return {
    status: 'success',
    data: null,
    error: null,
  };
}
