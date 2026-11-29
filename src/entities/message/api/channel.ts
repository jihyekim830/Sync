import { createBrowserClient } from '@/shared/lib/supabase/client';

export function getMessageChannel(roomId: string) {
  return createBrowserClient().channel(`room:${roomId}:messages`, {
    config: { private: true },
  });
}
