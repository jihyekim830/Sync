import { useSuspenseQuery, type UseSuspenseQueryOptions } from '@tanstack/react-query';

import { roomMemberKeys } from '@/entities/room-member/api/query-keys';
import { getRoomMembers } from '@/entities/room-member/api/service.client';
import { type RoomMembersSelectByRoomIdResult } from '@/entities/room-member/model/schema';
import { type AppError } from '@/shared/model/error';

interface UseRoomMembersParams {
  roomId: string;
  initialData?: RoomMembersSelectByRoomIdResult;
  options?: Omit<
    UseSuspenseQueryOptions<
      RoomMembersSelectByRoomIdResult,
      AppError,
      RoomMembersSelectByRoomIdResult,
      ReturnType<typeof roomMemberKeys.list>
    >,
    'queryKey' | 'queryFn' | 'initialData'
  >;
}

export function useRoomMembers({ roomId, initialData, options }: UseRoomMembersParams) {
  return useSuspenseQuery({
    queryKey: roomMemberKeys.list(roomId),
    queryFn: () => getRoomMembers(roomId),
    initialData,
    ...options,
  });
}
