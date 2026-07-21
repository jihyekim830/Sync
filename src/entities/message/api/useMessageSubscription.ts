import { useEffect } from 'react';

import { createBrowserClient } from '@/shared/lib/supabase/client';

interface UseMessageSubscriptionParams {
  roomId: string;
}

export function useMessageSubscription({ roomId }: UseMessageSubscriptionParams) {
  useEffect(() => {
    const supabase = createBrowserClient();
    const channel = supabase.channel(`room:${roomId}:messages`, {
      config: { private: true },
    });

    // TODO: 이벤트 핸들러(.on) 및 TanStack Query 캐시 갱신 로직 추가
    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId]);
}
