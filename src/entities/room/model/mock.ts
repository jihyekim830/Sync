import { type RawRoom, type Room } from '@/entities/room/model/schema';

export const MOCK_ROOM_ID = 'd3b07384-d113-4956-a5cc-9c6001d8985c';
export const MOCK_ANOTHER_ROOM_ID = 'e4b07384-d113-4956-a5cc-9c6001d8985d';
export const MOCK_ROOM_HOST_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
export const MOCK_ROOM_INVITE_CODE = 'SYNC-1234';
export const MOCK_ROOM_NAME = '테스트 채팅방';
export const MOCK_ROOM_MAX_USER = 15;

export function createMockRawRoom(overrides: Partial<RawRoom> = {}): RawRoom {
  return {
    id: MOCK_ROOM_ID,
    host_id: MOCK_ROOM_HOST_ID,
    invite_code: MOCK_ROOM_INVITE_CODE,
    name: MOCK_ROOM_NAME,
    status: 'WAITING',
    max_user: MOCK_ROOM_MAX_USER,
    ...overrides,
  };
}

export function createMockRoom(overrides: Partial<Room> = {}): Room {
  return {
    id: MOCK_ROOM_ID,
    hostId: MOCK_ROOM_HOST_ID,
    inviteCode: MOCK_ROOM_INVITE_CODE,
    name: MOCK_ROOM_NAME,
    status: 'WAITING',
    maxUser: MOCK_ROOM_MAX_USER,
    ...overrides,
  };
}
