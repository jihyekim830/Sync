import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type User } from '@supabase/supabase-js';

import { deleteRoomMemberByRoomIdAndUserId } from '@/entities/room-member/api/db-queries';
import { MOCK_ROOM_ID, MOCK_ROOM_MEMBER_USER_ID } from '@/entities/room-member/model/mock';
import leaveRoomAction from '@/features/leave-room/api/leaveRoomAction';
import { getAuthenticatedUser } from '@/shared/api/auth';
import {
  AUTH_UNAUTHORIZED_ERROR,
  INTERNAL_SERVER_ERROR,
  ROOM_ID_INVALID_ERROR,
} from '@/shared/model/error';

vi.mock('@/entities/room-member/api/db-queries', () => ({
  deleteRoomMemberByRoomIdAndUserId: vi.fn(),
}));

vi.mock('@/shared/api/auth', () => ({
  getAuthenticatedUser: vi.fn(),
}));

const MOCK_AUTH_USER = {
  id: MOCK_ROOM_MEMBER_USER_ID,
  app_metadata: {},
  user_metadata: {},
  aud: 'authenticated',
  created_at: new Date().toISOString(),
} as User;

describe('leaveRoomAction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      user: MOCK_AUTH_USER,
      error: null,
    });
    vi.mocked(deleteRoomMemberByRoomIdAndUserId).mockResolvedValue({
      data: null,
      error: null,
    });
  });

  it('로그인하지 않은 경우 에러를 반환해야 한다', async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      user: null,
      error: AUTH_UNAUTHORIZED_ERROR,
    });

    const result = await leaveRoomAction(MOCK_ROOM_ID);

    expect(result).toEqual({
      status: 'error',
      data: null,
      error: AUTH_UNAUTHORIZED_ERROR,
    });
    expect(deleteRoomMemberByRoomIdAndUserId).not.toHaveBeenCalled();
  });

  it('채팅방 ID가 유효하지 않은 형식이면 에러를 반환해야 한다', async () => {
    const result = await leaveRoomAction('invalid-room-id');

    expect(result).toEqual({
      status: 'error',
      data: null,
      error: ROOM_ID_INVALID_ERROR,
    });
    expect(deleteRoomMemberByRoomIdAndUserId).not.toHaveBeenCalled();
  });

  it('채팅방 퇴장에 실패하면 에러를 반환해야 한다', async () => {
    vi.mocked(deleteRoomMemberByRoomIdAndUserId).mockResolvedValue({
      data: null,
      error: { code: 'PGRST500', message: 'DB Error' },
    });

    const result = await leaveRoomAction(MOCK_ROOM_ID);

    expect(result).toEqual({
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    });
  });

  it('채팅방 퇴장에 성공하면 성공 상태를 반환해야 한다', async () => {
    const result = await leaveRoomAction(MOCK_ROOM_ID);

    expect(deleteRoomMemberByRoomIdAndUserId).toHaveBeenCalledWith({
      room_id: MOCK_ROOM_ID,
      user_id: MOCK_AUTH_USER.id,
    });
    expect(result).toEqual({
      status: 'success',
      data: null,
      error: null,
    });
  });
});
