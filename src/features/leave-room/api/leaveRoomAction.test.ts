import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type User } from '@supabase/supabase-js';

import { deleteRoomMessageImages } from '@/entities/message/api/storage.server';
import { selectRoomById } from '@/entities/room/api/db-queries';
import { createMockRawRoom } from '@/entities/room/model/mock';
import { deleteRoomMemberByRoomIdAndUserId } from '@/entities/room-member/api/db-queries';
import { MOCK_ROOM_ID, MOCK_ROOM_MEMBER_USER_ID } from '@/entities/room-member/model/mock';
import leaveRoomAction from '@/features/leave-room/api/leaveRoomAction';
import { getAuthenticatedUser } from '@/shared/api/auth';
import {
  AUTH_UNAUTHORIZED_ERROR,
  INTERNAL_SERVER_ERROR,
  ROOM_ID_INVALID_ERROR,
} from '@/shared/model/error';

const { mockAfter } = vi.hoisted(() => ({
  mockAfter: vi.fn((callback: () => void | Promise<void>) => callback()),
}));

vi.mock('next/server', () => ({
  after: mockAfter,
}));

vi.mock('@/entities/message/api/storage.server', () => ({
  deleteRoomMessageImages: vi.fn(),
}));

vi.mock('@/entities/room/api/db-queries', () => ({
  selectRoomById: vi.fn(),
}));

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
    vi.mocked(selectRoomById).mockResolvedValue({
      data: createMockRawRoom(),
      error: null,
    });
    vi.mocked(deleteRoomMessageImages).mockResolvedValue({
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

  describe('퇴장 성공 후 후속 처리', () => {
    it('방이 아직 존재하면 Storage 이미지를 삭제하지 않아야 한다', async () => {
      const result = await leaveRoomAction(MOCK_ROOM_ID);

      expect(deleteRoomMemberByRoomIdAndUserId).toHaveBeenCalledWith({
        room_id: MOCK_ROOM_ID,
        user_id: MOCK_AUTH_USER.id,
      });
      expect(selectRoomById).toHaveBeenCalledWith(MOCK_ROOM_ID);
      expect(mockAfter).not.toHaveBeenCalled();
      expect(deleteRoomMessageImages).not.toHaveBeenCalled();
      expect(result).toEqual({
        status: 'success',
        data: null,
        error: null,
      });
    });

    it('방이 존재하지 않으면 Storage 이미지를 삭제해야 한다', async () => {
      vi.mocked(selectRoomById).mockResolvedValue({
        data: null,
        error: null,
      });

      const result = await leaveRoomAction(MOCK_ROOM_ID);

      expect(mockAfter).toHaveBeenCalledTimes(1);
      expect(deleteRoomMessageImages).toHaveBeenCalledWith(MOCK_ROOM_ID);
      expect(result).toEqual({
        status: 'success',
        data: null,
        error: null,
      });
    });

    it('방 존재 여부 조회에 실패해도 Storage 이미지 삭제 없이 퇴장 성공 응답을 반환해야 한다', async () => {
      vi.mocked(selectRoomById).mockResolvedValue({
        data: null,
        error: { code: 'PGRST500', message: 'Select Error' },
      });

      const result = await leaveRoomAction(MOCK_ROOM_ID);

      expect(mockAfter).not.toHaveBeenCalled();
      expect(deleteRoomMessageImages).not.toHaveBeenCalled();
      expect(result).toEqual({
        status: 'success',
        data: null,
        error: null,
      });
    });

    it('Storage 이미지 삭제에 실패해도 퇴장 성공 응답을 반환해야 한다', async () => {
      vi.mocked(selectRoomById).mockResolvedValue({
        data: null,
        error: null,
      });
      vi.mocked(deleteRoomMessageImages).mockResolvedValue({
        data: null,
        error: INTERNAL_SERVER_ERROR,
      });

      const result = await leaveRoomAction(MOCK_ROOM_ID);

      expect(mockAfter).toHaveBeenCalledTimes(1);
      expect(deleteRoomMessageImages).toHaveBeenCalledWith(MOCK_ROOM_ID);
      expect(result).toEqual({
        status: 'success',
        data: null,
        error: null,
      });
    });
  });
});
