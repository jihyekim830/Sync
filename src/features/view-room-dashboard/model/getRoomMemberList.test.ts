import { describe, expect, it } from 'vitest';

import {
  createMockRoomMemberPresencePayload,
  createMockRoomMemberWithUser,
  MOCK_ANOTHER_ROOM_MEMBER_NICKNAME,
  MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
  MOCK_ROOM_MEMBER_USER_ID,
} from '@/entities/room-member/model/mock';
import { type RoomMemberPresenceState } from '@/entities/room-member/model/types';
import getRoomMemberList from '@/features/view-room-dashboard/model/getRoomMemberList';

const MOCK_THIRD_ROOM_MEMBER_USER_ID = 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33';
const MOCK_THIRD_ROOM_MEMBER_NICKNAME = '민수';

describe('getRoomMemberList', () => {
  const currentUserId = MOCK_ROOM_MEMBER_USER_ID;
  const otherOnlineUserId = MOCK_ANOTHER_ROOM_MEMBER_USER_ID;
  const otherOfflineUserId = MOCK_THIRD_ROOM_MEMBER_USER_ID;

  const currentMember = createMockRoomMemberWithUser();
  const otherOnlineMember = createMockRoomMemberWithUser({
    userId: otherOnlineUserId,
    user: { id: otherOnlineUserId, nickname: MOCK_ANOTHER_ROOM_MEMBER_NICKNAME, profileImg: null },
  });
  const otherOfflineMember = createMockRoomMemberWithUser({
    userId: otherOfflineUserId,
    user: { id: otherOfflineUserId, nickname: MOCK_THIRD_ROOM_MEMBER_NICKNAME, profileImg: null },
  });

  const onlineMembers: RoomMemberPresenceState = {
    [currentUserId]: createMockRoomMemberPresencePayload({ userId: currentUserId }),
    [otherOnlineUserId]: createMockRoomMemberPresencePayload({ userId: otherOnlineUserId }),
  };

  it('목록의 최상단에는 본인이 위치해야 한다', () => {
    const members = [otherOnlineMember, currentMember];

    const result = getRoomMemberList({
      members,
      onlineMembers,
      currentUserId,
    });

    expect(result[0].user.id).toBe(currentUserId);
    expect(result[0].isMe).toBe(true);
    expect(result[0].status).toBe('ONLINE');
  });

  it('본인 다음에는 온라인 사용자가 위치해야 한다', () => {
    const members = [otherOfflineMember, currentMember, otherOnlineMember];

    const result = getRoomMemberList({
      members,
      onlineMembers,
      currentUserId,
    });

    expect(result).toHaveLength(3);

    expect(result[0].user.id).toBe(currentUserId);
    expect(result[0].isMe).toBe(true);
    expect(result[0].status).toBe('ONLINE');

    expect(result[1].user.id).toBe(otherOnlineUserId);
    expect(result[1].isMe).toBe(false);
    expect(result[1].status).toBe('ONLINE');

    expect(result[2].user.id).toBe(otherOfflineUserId);
    expect(result[2].isMe).toBe(false);
    expect(result[2].status).toBe('OFFLINE');
  });
});
