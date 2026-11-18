import { messageKeys } from '@/entities/message/api/query-keys';
import { roomKeys } from '@/entities/room/api/query-keys';
import { roomMemberKeys } from '@/entities/room-member/api/query-keys';
import { useRoomMemberChannelStore } from '@/entities/room-member/model/store';
import { getQueryClient } from '@/shared/lib/tanstack-query/client';

export default function clearRoomClientState(roomId: string) {
  useRoomMemberChannelStore.getState().reset();

  const queryClient = getQueryClient();
  queryClient.removeQueries({ queryKey: roomKeys.detail(roomId) });
  queryClient.removeQueries({ queryKey: roomMemberKeys.list(roomId) });
  queryClient.removeQueries({ queryKey: messageKeys.list(roomId) });
}
