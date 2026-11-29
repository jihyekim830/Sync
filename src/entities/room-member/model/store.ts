import { create } from 'zustand';
import { type RealtimeChannel } from '@supabase/supabase-js';

import { getRoomMemberChannel } from '@/entities/room-member/api/channel';
import {
  RoomMemberLeftBroadcastPayloadSchema,
  type RoomMemberPresencePayload,
  RoomMemberPresencePayloadSchema,
} from '@/entities/room-member/model/schema';
import {
  ROOM_MEMBER_BROADCAST_EVENT,
  type RoomMemberChannelStatus,
  type RoomMemberPresenceState,
  type RoomMemberPresenceUser,
} from '@/entities/room-member/model/types';
import { registerClientStateResetter } from '@/shared/lib/client-state';
import { createBrowserClient } from '@/shared/lib/supabase/client';

export interface RoomMemberSubscribeOptions {
  onMemberLeft?: (userId: string) => void;
}

interface RoomMemberChannelState {
  channelStatus: RoomMemberChannelStatus;
  onlineMembers: RoomMemberPresenceState;
  isInitialSyncDone: boolean;
  channel: RealtimeChannel | null;
  roomId: string | null;
  refCount: number;

  subscribe: (
    roomId: string,
    user: RoomMemberPresenceUser,
    options?: RoomMemberSubscribeOptions,
  ) => void;
  unsubscribe: () => void;
  reset: () => void;
}

export type RoomMemberChannelInitialState = Pick<
  RoomMemberChannelState,
  'channelStatus' | 'onlineMembers' | 'isInitialSyncDone' | 'channel' | 'roomId' | 'refCount'
>;

export function createInitialRoomMemberChannelState(): RoomMemberChannelInitialState {
  return {
    channelStatus: 'IDLE',
    onlineMembers: {},
    isInitialSyncDone: false,
    channel: null,
    roomId: null,
    refCount: 0,
  };
}

export const useRoomMemberChannelStore = create<RoomMemberChannelState>()((set, get) => ({
  ...createInitialRoomMemberChannelState(),

  subscribe: (roomId, user, options) => {
    const { channel, roomId: currentRoomId, refCount } = get();

    if (channel && currentRoomId === roomId) {
      set({ refCount: refCount + 1 });
      return;
    }

    if (channel) {
      get().reset();
    }

    const newChannel = getRoomMemberChannel(roomId, user.id);
    set({
      channel: newChannel,
      roomId,
      refCount: 1,
    });

    newChannel
      .on('presence', { event: 'sync' }, () => {
        const presenceState = newChannel.presenceState<RoomMemberPresencePayload>();
        const nextOnlineMembers: RoomMemberPresenceState = {};

        // presenceState의 각 항목은 동일 유저의 동시 접속 세션(다중 탭) 배열입니다.
        for (const [userId, sessions] of Object.entries(presenceState)) {
          const session = sessions[0];
          if (!session) continue;

          const parsed = RoomMemberPresencePayloadSchema.safeParse(session);
          if (parsed.success) {
            nextOnlineMembers[userId] = parsed.data;
          }
        }

        set({ onlineMembers: nextOnlineMembers, isInitialSyncDone: true });
      })
      .on('broadcast', { event: ROOM_MEMBER_BROADCAST_EVENT.MEMBER_LEFT }, ({ payload }) => {
        const parsed = RoomMemberLeftBroadcastPayloadSchema.safeParse(payload);
        if (parsed.success) {
          options?.onMemberLeft?.(parsed.data.userId);
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          newChannel.track({
            userId: user.id,
            nickname: user.nickname,
            onlineAt: new Date().toISOString(),
          });
          set({ channelStatus: 'CONNECTED' });
          return;
        }

        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          set({ channelStatus: 'ERROR' });
        }
      });
  },

  unsubscribe: () => {
    const { channel, refCount } = get();

    if (!channel) {
      return;
    }

    if (refCount > 1) {
      set({ refCount: refCount - 1 });
      return;
    }

    get().reset();
  },

  reset: () => {
    const { channel } = get();

    if (channel) {
      createBrowserClient().removeChannel(channel);
    }

    set(createInitialRoomMemberChannelState());
  },
}));

registerClientStateResetter(useRoomMemberChannelStore.getState().reset);
