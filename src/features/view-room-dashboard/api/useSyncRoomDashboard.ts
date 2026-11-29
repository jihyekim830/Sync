import { useCallback, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { roomKeys } from '@/entities/room/api/query-keys';
import { roomMemberKeys } from '@/entities/room-member/api/query-keys';
import { type RoomMembersSelectByRoomIdResult } from '@/entities/room-member/model/schema';
import { useRoomMemberChannelStore } from '@/entities/room-member/model/store';
import {
  type RoomMemberPresenceState,
  type RoomMemberPresenceUser,
} from '@/entities/room-member/model/types';
import useRoomMemberCacheActions from '@/entities/room-member/model/useRoomMemberCacheActions';
import { toast } from '@/shared/ui/Toast';

interface UseSyncRoomDashboardParams {
  roomId: string;
  user: RoomMemberPresenceUser | null;
}

export default function useSyncRoomDashboard({ roomId, user }: UseSyncRoomDashboardParams) {
  const queryClient = useQueryClient();
  const { removeMember } = useRoomMemberCacheActions({ roomId });

  const channelStatus = useRoomMemberChannelStore((state) => state.channelStatus);
  const onlineMembers = useRoomMemberChannelStore((state) => state.onlineMembers);
  const isInitialSyncDone = useRoomMemberChannelStore((state) => state.isInitialSyncDone);
  const subscribe = useRoomMemberChannelStore((state) => state.subscribe);
  const unsubscribe = useRoomMemberChannelStore((state) => state.unsubscribe);

  const prevOnlineMembersRef = useRef<RoomMemberPresenceState | null>(null);

  const handleMemberLeft = useCallback(
    (userId: string) => {
      removeMember(userId);
      queryClient.invalidateQueries({ queryKey: roomKeys.detail(roomId) });
    },
    [queryClient, removeMember, roomId],
  );

  useEffect(() => {
    if (!user) {
      return;
    }

    subscribe(roomId, user, {
      onMemberLeft: handleMemberLeft,
    });

    return () => unsubscribe();
  }, [roomId, user, subscribe, unsubscribe, handleMemberLeft]);

  useEffect(() => {
    if (channelStatus === 'ERROR') {
      queryClient.invalidateQueries({ queryKey: roomMemberKeys.list(roomId) });
      queryClient.invalidateQueries({ queryKey: roomKeys.detail(roomId) });
    }
  }, [channelStatus, queryClient, roomId]);

  useEffect(() => {
    if (!isInitialSyncDone || channelStatus !== 'CONNECTED' || !user) {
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
      if (memberId !== user.id && !prevOnlineMembers[memberId]) {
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
  }, [channelStatus, isInitialSyncDone, onlineMembers, queryClient, roomId, user]);

  return { onlineMembers, channelStatus };
}
