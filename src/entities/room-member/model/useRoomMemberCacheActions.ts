import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { roomMemberKeys } from '@/entities/room-member/api/query-keys';
import { type RoomMembersSelectByRoomIdResult } from '@/entities/room-member/model/schema';

interface UseRoomMemberCacheActionsParams {
  roomId: string;
}

export default function useRoomMemberCacheActions({ roomId }: UseRoomMemberCacheActionsParams) {
  const queryClient = useQueryClient();

  const removeMember = useCallback(
    (userId: string) => {
      queryClient.setQueryData<RoomMembersSelectByRoomIdResult>(
        roomMemberKeys.list(roomId),
        (oldMembers) => {
          if (!oldMembers) return oldMembers;
          return oldMembers.filter((member) => member.userId !== userId);
        },
      );
    },
    [queryClient, roomId],
  );

  return { removeMember };
}
