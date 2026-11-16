import { useQuery, type UseQueryOptions } from '@tanstack/react-query';

import { roomKeys } from '@/entities/room/api/query-keys';
import { getRoom } from '@/entities/room/api/service.client';
import { type RoomSelectByIdResult } from '@/entities/room/model/schema';
import { type AppError } from '@/shared/model/error';

interface UseRoomParams {
  roomId: string;
  options?: Omit<
    UseQueryOptions<
      RoomSelectByIdResult,
      AppError,
      RoomSelectByIdResult,
      ReturnType<typeof roomKeys.detail>
    >,
    'queryKey' | 'queryFn' | 'enabled'
  >;
}

export default function useRoom({ roomId, options }: UseRoomParams) {
  return useQuery({
    queryKey: roomKeys.detail(roomId),
    queryFn: () => getRoom(roomId),
    enabled: Boolean(roomId),
    ...options,
  });
}
