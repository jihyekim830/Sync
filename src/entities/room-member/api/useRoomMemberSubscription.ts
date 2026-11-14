import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { roomMemberKeys } from '@/entities/room-member/api/query-keys';
import { type RoomMembersSelectByRoomIdResult } from '@/entities/room-member/model/schema';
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

    const prevOnlineMembers = prevOnlineMembersRef.current;
    const cachedMembers = queryClient.getQueryData<RoomMembersSelectByRoomIdResult>(
      roomMemberKeys.list(roomId),
    );
    let hasNewMember = false;

    for (const [memberId, member] of Object.entries(onlineMembers)) {
      if (memberId !== user?.id && !prevOnlineMembers[memberId]) {
        toast.info(`${member.nickname}님이 접속했습니다.`);

        if (
          !hasNewMember &&
          cachedMembers &&
          !cachedMembers.some((cached) => cached.userId === memberId)
        ) {
          hasNewMember = true;
        }
      }
    }

    if (hasNewMember) {
      queryClient.invalidateQueries({ queryKey: roomMemberKeys.list(roomId) });
    }

    prevOnlineMembersRef.current = onlineMembers;
  }, [channelStatus, isInitialSyncDone, onlineMembers, queryClient, roomId, user?.id]);

  return { onlineMembers, channelStatus };
}
