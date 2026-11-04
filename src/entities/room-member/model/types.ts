import { type RoomMemberPresencePayload } from '@/entities/room-member/model/schema';

// Room Member Presence State
export type RoomMemberPresenceState = Record<string, RoomMemberPresencePayload>;

// Room Member Presence User
export interface RoomMemberPresenceUser {
  id: string;
  nickname: string;
}
