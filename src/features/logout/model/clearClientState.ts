import { useRoomMemberChannelStore } from '@/entities/room-member/model/store';
import { useUserStore } from '@/entities/user/model/store';
import { getQueryClient } from '@/shared/lib/tanstack-query/client';

export default function clearClientState() {
  useUserStore.getState().clearUser();
  useRoomMemberChannelStore.getState().reset();
  getQueryClient().clear();
}
