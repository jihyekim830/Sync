import { createClient } from '@supabase/supabase-js';

import 'server-only';

/**
 * 쿠키/세션 없이 `SUPABASE_SECRET_KEY` 권한으로 실행되는 서버 전용 어드민 클라이언트입니다.
 * RLS를 우회해야 하는 관리 작업에만 제한적으로 사용됩니다. (예: 삭제된 방 Storage 에셋 정리, 회원 탈퇴)
 */
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
