'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import { type RoomMemberLeftBroadcastPayload } from '@/entities/room-member/model/schema';
import { useRoomMemberChannelStore } from '@/entities/room-member/model/store';
import { ROOM_MEMBER_BROADCAST_EVENT } from '@/entities/room-member/model/types';
import { useUserStore } from '@/entities/user/model/store';
import leaveRoomAction from '@/features/leave-room/api/leaveRoomAction';
import clearRoomClientState from '@/features/leave-room/model/clearRoomClientState';
import { executeAction } from '@/shared/lib/action';
import { toast } from '@/shared/ui/Toast';

export default function useLeaveRoom(roomId: string) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const leaveRoom = () => {
    startTransition(async () => {
      const result = await executeAction(() => leaveRoomAction(roomId));

      if (result.status === 'success') {
        const channel = useRoomMemberChannelStore.getState().channel;
        const user = useUserStore.getState().user;

        if (channel && user) {
          const payload: RoomMemberLeftBroadcastPayload = { userId: user.id };
          await channel.send({
            type: 'broadcast',
            event: ROOM_MEMBER_BROADCAST_EVENT.MEMBER_LEFT,
            payload,
          });
        }

        clearRoomClientState(roomId);
        router.replace('/dashboard');
      }

      if (result.status === 'error') {
        toast.error(result.error.message);
      }
    });
  };

  return { leaveRoom, isPending };
}
