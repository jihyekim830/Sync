import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { getRoomMemberChannel } from '@/entities/room-member/api/channel';
import { roomMemberKeys } from '@/entities/room-member/api/query-keys';
import {
  type RoomMemberPresencePayload,
  RoomMemberPresencePayloadSchema,
} from '@/entities/room-member/model/schema';
import {
  type RoomMemberPresenceState,
  type RoomMemberPresenceUser,
} from '@/entities/room-member/model/types';
import { createBrowserClient } from '@/shared/lib/supabase/client';

interface UseRoomMemberSubscriptionParams {
  roomId: string;
  user?: RoomMemberPresenceUser | null;
}

export default function useRoomMemberSubscription({
  roomId,
  user,
}: UseRoomMemberSubscriptionParams) {
  const queryClient = useQueryClient();
  const [onlineMembers, setOnlineMembers] = useState<RoomMemberPresenceState>({});

  useEffect(() => {
    if (!user) {
      return;
    }

    const channel = getRoomMemberChannel(roomId, user.id);

    channel
      .on('presence', { event: 'sync' }, () => {
        const presenceState = channel.presenceState<RoomMemberPresencePayload>();
        const nextOnlineMembers: RoomMemberPresenceState = {};

        // presenceState의 각 항목은 동일 유저의 동시 접속 세션(다중 탭) 배열입니다.
        for (const [userId, sessions] of Object.entries(presenceState)) {
          const session = sessions[0];
          if (!session) continue;

          const parsed = RoomMemberPresencePayloadSchema.safeParse(session);
          if (parsed.success) {
            nextOnlineMembers[userId] = parsed.data;
          }
        }

        setOnlineMembers(nextOnlineMembers);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          channel.track({
            userId: user.id,
            nickname: user.nickname,
            onlineAt: new Date().toISOString(),
          });
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          queryClient.invalidateQueries({ queryKey: roomMemberKeys.list(roomId) });
        }
      });

    return () => {
      createBrowserClient().removeChannel(channel);
    };
  }, [queryClient, roomId, user]);

  return { onlineMembers };
}
