import { type RoomMemberWithUser } from '@/entities/room-member/model/schema';

// Room Member Status
export type RoomMemberStatus = 'ONLINE' | 'OFFLINE';

// Room Member With User And Status
export type RoomMemberWithUserAndStatus = RoomMemberWithUser & {
  status: RoomMemberStatus;
  isMe: boolean;
};

// Room Member List
export type RoomMemberList = RoomMemberWithUserAndStatus[];
