import { createBrowserClient } from '@/shared/lib/supabase/client';

export function getRoomMemberChannel(roomId: string, userId: string) {
  return createBrowserClient().channel(`room:${roomId}:members`, {
    config: {
      private: true,
      presence: {
        key: userId,
        enabled: true,
      },
    },
  });
}
