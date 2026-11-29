import { type RoomMemberWithUser } from '@/entities/room-member/model/schema';
import { type RoomMemberPresenceState } from '@/entities/room-member/model/types';
import {
  type RoomMemberList,
  type RoomMemberWithUserAndStatus,
} from '@/features/view-room-dashboard/model/types';

interface GetRoomMemberListParams {
  members: RoomMemberWithUser[];
  onlineMembers: RoomMemberPresenceState;
  currentUserId: string;
}

export default function getRoomMemberList({
  members,
  onlineMembers,
  currentUserId,
}: GetRoomMemberListParams): RoomMemberList {
  const myMemberInfo: RoomMemberList = [];
  const onlineMemberList: RoomMemberList = [];
  const offlineMemberList: RoomMemberList = [];

  for (const member of members) {
    const isOnline = Boolean(onlineMembers[member.user.id]);
    const isMe = member.user.id === currentUserId;
    const status = isOnline ? 'ONLINE' : 'OFFLINE';

    const memberWithStatus: RoomMemberWithUserAndStatus = {
      ...member,
      status,
      isMe,
    };

    if (isMe) {
      myMemberInfo.push(memberWithStatus);
      continue;
    }
    if (isOnline) {
      onlineMemberList.push(memberWithStatus);
      continue;
    }
    offlineMemberList.push(memberWithStatus);
  }

  return [...myMemberInfo, ...onlineMemberList, ...offlineMemberList];
}
