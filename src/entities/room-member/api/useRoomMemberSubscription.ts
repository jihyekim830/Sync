import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { roomMemberKeys } from '@/entities/room-member/api/query-keys';
import { useRoomMemberChannelStore } from '@/entities/room-member/model/store';
import { type RoomMemberPresenceUser } from '@/entities/room-member/model/types';

interface UseRoomMemberSubscriptionParams {
  roomId: string;
  user?: RoomMemberPresenceUser | null;
}

export default function useRoomMemberSubscription({
  roomId,
  user,
}: UseRoomMemberSubscriptionParams) {
  const queryClient = useQueryClient();

  const channelStatus = useRoomMemberChannelStore((state) => state.channelStatus);
  const onlineMembers = useRoomMemberChannelStore((state) => state.onlineMembers);
  const subscribe = useRoomMemberChannelStore((state) => state.subscribe);
  const unsubscribe = useRoomMemberChannelStore((state) => state.unsubscribe);

  useEffect(() => {
    if (!user) {
      return;
    }

    subscribe(roomId, user);

    return () => unsubscribe();
  }, [roomId, user, subscribe, unsubscribe]);

  useEffect(() => {
    if (channelStatus === 'ERROR') {
      queryClient.invalidateQueries({ queryKey: roomMemberKeys.list(roomId) });
    }
  }, [channelStatus, queryClient, roomId]);

  return { onlineMembers, channelStatus };
}
