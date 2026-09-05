import { NextResponse } from 'next/server';

import { createServerClient } from '@/shared/lib/supabase/server';
import { type ApiErrorResponse, AUTH_SESSION_EXPIRED_ERROR } from '@/shared/model/error';

export const runtime = 'edge';

export async function POST() {
  const supabase = await createServerClient();
  const { data, error } = await supabase.auth.refreshSession();

  if (error || !data.session) {
    if (error) {
      console.error('[Auth Error in session refresh]:', error);
    }

    return NextResponse.json<ApiErrorResponse>(
      { error: AUTH_SESSION_EXPIRED_ERROR },
      { status: 401 },
    );
  }

  return NextResponse.json({ success: true }, { status: 200 });
}
