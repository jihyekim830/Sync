import {
  type RawRoomMember,
  type RawRoomMemberWithUser,
  type RoomMember,
  type RoomMemberPresencePayload,
  type RoomMemberWithUser,
} from '@/entities/room-member/model/schema';

export const MOCK_ROOM_ID = 'd3b07384-d113-4956-a5cc-9c6001d8985c';
export const MOCK_ROOM_MEMBER_USER_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
export const MOCK_ROOM_MEMBER_NICKNAME = '철수';

export const MOCK_ANOTHER_ROOM_MEMBER_USER_ID = 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22';
export const MOCK_ANOTHER_ROOM_MEMBER_NICKNAME = '영희';

export const MOCK_ROOM_MEMBER_JOINED_AT = new Date('2026-07-22T00:00:00.000Z');
export const MOCK_PRESENCE_ONLINE_AT = '2026-11-04T00:00:00.000Z';

export function createMockRawRoomMember(overrides: Partial<RawRoomMember> = {}): RawRoomMember {
  return {
    room_id: MOCK_ROOM_ID,
    user_id: MOCK_ROOM_MEMBER_USER_ID,
    joined_at: MOCK_ROOM_MEMBER_JOINED_AT,
    ...overrides,
  };
}

export function createMockRoomMember(overrides: Partial<RoomMember> = {}): RoomMember {
  return {
    roomId: MOCK_ROOM_ID,
    userId: MOCK_ROOM_MEMBER_USER_ID,
    joinedAt: MOCK_ROOM_MEMBER_JOINED_AT,
    ...overrides,
  };
}

export function createMockRawRoomMemberWithUser(
  overrides: Partial<RawRoomMemberWithUser> = {},
): RawRoomMemberWithUser {
  return {
    room_id: MOCK_ROOM_ID,
    user_id: MOCK_ROOM_MEMBER_USER_ID,
    joined_at: MOCK_ROOM_MEMBER_JOINED_AT,
    user: {
      id: MOCK_ROOM_MEMBER_USER_ID,
      nickname: MOCK_ROOM_MEMBER_NICKNAME,
      profile_img: null,
    },
    ...overrides,
  };
}

export function createMockRoomMemberWithUser(
  overrides: Partial<RoomMemberWithUser> = {},
): RoomMemberWithUser {
  return {
    roomId: MOCK_ROOM_ID,
    userId: MOCK_ROOM_MEMBER_USER_ID,
    joinedAt: MOCK_ROOM_MEMBER_JOINED_AT,
    user: {
      id: MOCK_ROOM_MEMBER_USER_ID,
      nickname: MOCK_ROOM_MEMBER_NICKNAME,
      profileImg: null,
    },
    ...overrides,
  };
}

export function createMockRoomMemberPresencePayload(
  overrides: Partial<RoomMemberPresencePayload> = {},
): RoomMemberPresencePayload {
  return {
    userId: MOCK_ROOM_MEMBER_USER_ID,
    nickname: MOCK_ROOM_MEMBER_NICKNAME,
    onlineAt: MOCK_PRESENCE_ONLINE_AT,
    ...overrides,
  };
}
