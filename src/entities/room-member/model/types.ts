import { type User } from '@supabase/supabase-js';

import { type RoomMemberPresencePayload } from '@/entities/room-member/model/schema';
import { type ErrorCode } from '@/shared/model/error';

// Room Member Channel Status
export type RoomMemberChannelStatus = 'IDLE' | 'CONNECTED' | 'ERROR';

// Room Member Presence State
export type RoomMemberPresenceState = Record<string, RoomMemberPresencePayload>;

// Room Member Presence User
export interface RoomMemberPresenceUser {
  id: string;
  nickname: string;
}

// Room Member Verify
export interface RoomMemberVerifyError {
  code: ErrorCode;
  message: string;
}

export type RoomMemberVerifyResult =
  | {
      verified: true;
      user: User;
    }
  | {
      verified: false;
      redirectUrl: '/login' | '/dashboard';
      error: RoomMemberVerifyError;
    };

// Room Member Broadcast Event
export const ROOM_MEMBER_BROADCAST_EVENT = {
  MEMBER_LEFT: 'MEMBER_LEFT',
} as const;

export type RoomMemberBroadcastEvent =
  (typeof ROOM_MEMBER_BROADCAST_EVENT)[keyof typeof ROOM_MEMBER_BROADCAST_EVENT];
