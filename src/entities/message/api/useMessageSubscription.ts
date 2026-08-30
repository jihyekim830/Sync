import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { messageKeys } from '@/entities/message/api/query-keys';
import { MessageWithUserSchema } from '@/entities/message/model/schema';
import useMessageCacheActions from '@/entities/message/model/useMessageCacheActions';
import { createBrowserClient } from '@/shared/lib/supabase/client';

interface UseMessageSubscriptionParams {
  roomId: string;
}

export function useMessageSubscription({ roomId }: UseMessageSubscriptionParams) {
  const queryClient = useQueryClient();
  const { addMessage } = useMessageCacheActions({ roomId });

  useEffect(() => {
    const supabase = createBrowserClient();
    const channel = supabase.channel(`room:${roomId}:messages`, {
      config: { private: true },
    });

    channel
      .on('broadcast', { event: 'INSERT' }, ({ payload }) => {
        const parsed = MessageWithUserSchema.safeParse(payload);
        if (parsed.success) {
          addMessage(parsed.data);
        }
      })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          queryClient.invalidateQueries({ queryKey: messageKeys.list(roomId) });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [addMessage, queryClient, roomId]);
}
