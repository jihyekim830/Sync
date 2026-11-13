import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { roomMemberKeys } from '@/entities/room-member/api/query-keys';
import { useRoomMemberChannelStore } from '@/entities/room-member/model/store';
import {
  type RoomMemberPresenceState,
  type RoomMemberPresenceUser,
} from '@/entities/room-member/model/types';
import useRoomMemberCacheActions from '@/entities/room-member/model/useRoomMemberCacheActions';
import { toast } from '@/shared/ui/Toast';

interface UseRoomMemberSubscriptionParams {
  roomId: string;
  user?: RoomMemberPresenceUser | null;
}

export default function useRoomMemberSubscription({
  roomId,
  user,
}: UseRoomMemberSubscriptionParams) {
  const queryClient = useQueryClient();
  const { removeMember } = useRoomMemberCacheActions({ roomId });

  const channelStatus = useRoomMemberChannelStore((state) => state.channelStatus);
  const onlineMembers = useRoomMemberChannelStore((state) => state.onlineMembers);
  const isInitialSyncDone = useRoomMemberChannelStore((state) => state.isInitialSyncDone);
  const subscribe = useRoomMemberChannelStore((state) => state.subscribe);
  const unsubscribe = useRoomMemberChannelStore((state) => state.unsubscribe);

  const prevOnlineMembersRef = useRef<RoomMemberPresenceState | null>(null);

  useEffect(() => {
    if (!user) {
      return;
    }

    subscribe(roomId, user, {
      onMemberLeft: removeMember,
    });

    return () => unsubscribe();
  }, [roomId, user, subscribe, unsubscribe, removeMember]);

  useEffect(() => {
    if (channelStatus === 'ERROR') {
      queryClient.invalidateQueries({ queryKey: roomMemberKeys.list(roomId) });
    }
  }, [channelStatus, queryClient, roomId]);

  useEffect(() => {
    if (!isInitialSyncDone || channelStatus !== 'CONNECTED') {
      prevOnlineMembersRef.current = null;
      return;
    }

    if (prevOnlineMembersRef.current === null) {
      prevOnlineMembersRef.current = onlineMembers;
      return;
    }

    const prevMembers = prevOnlineMembersRef.current;
    for (const [memberId, member] of Object.entries(onlineMembers)) {
      if (memberId !== user?.id && !prevMembers[memberId]) {
        toast.info(`${member.nickname}님이 접속했습니다.`);
      }
    }

    prevOnlineMembersRef.current = onlineMembers;
  }, [channelStatus, isInitialSyncDone, onlineMembers, user?.id]);

  return { onlineMembers, channelStatus };
}
