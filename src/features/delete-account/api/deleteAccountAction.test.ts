import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type User } from '@supabase/supabase-js';

import { deleteRoomMessageImages } from '@/entities/message/api/storage.server';
import { selectRoomById } from '@/entities/room/api/db-queries';
import { createMockRawRoom, MOCK_ANOTHER_ROOM_ID } from '@/entities/room/model/mock';
import { selectJoinedRoomIdsByUserId } from '@/entities/room-member/api/db-queries';
import { MOCK_ROOM_ID, MOCK_ROOM_MEMBER_USER_ID } from '@/entities/room-member/model/mock';
import { ROOM_MEMBER_BROADCAST_EVENT } from '@/entities/room-member/model/types';
import { MOCK_USER_EMAIL } from '@/entities/user/model/mock';
import deleteAccountAction from '@/features/delete-account/api/deleteAccountAction';
import { getAuthenticatedUser } from '@/shared/api/auth';
import { createAdminClient } from '@/shared/lib/supabase/admin';
import { createServerClient } from '@/shared/lib/supabase/server';
import {
  AUTH_PERMISSION_DENIED_ERROR,
  AUTH_UNAUTHORIZED_ERROR,
  INTERNAL_SERVER_ERROR,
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
  selectJoinedRoomIdsByUserId: vi.fn(),
}));

vi.mock('@/shared/api/auth', () => ({
  getAuthenticatedUser: vi.fn(),
}));

vi.mock('@/shared/lib/supabase/admin', () => ({
  createAdminClient: vi.fn(),
}));

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

const MOCK_AUTH_USER = {
  id: MOCK_ROOM_MEMBER_USER_ID,
  app_metadata: {},
  user_metadata: {},
  aud: 'authenticated',
  created_at: new Date().toISOString(),
} as User;

describe('deleteAccountAction', () => {
  const deleteUser = vi.fn();
  const signOut = vi.fn();
  const httpSend = vi.fn();
  const channel = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      user: MOCK_AUTH_USER,
      error: null,
    });
    vi.mocked(selectJoinedRoomIdsByUserId).mockResolvedValue({
      data: [],
      error: null,
    });
    channel.mockReturnValue({ httpSend });
    httpSend.mockResolvedValue({ success: true });
    vi.mocked(createAdminClient).mockReturnValue({
      auth: { admin: { deleteUser } },
      channel,
    } as unknown as ReturnType<typeof createAdminClient>);
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { signOut },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    deleteUser.mockResolvedValue({ data: { user: MOCK_AUTH_USER }, error: null });
    signOut.mockResolvedValue({ error: null });
    vi.mocked(selectRoomById).mockResolvedValue({
      data: createMockRawRoom(),
      error: null,
    });
    vi.mocked(deleteRoomMessageImages).mockResolvedValue({
      data: null,
      error: null,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('테스트 계정으로 회원 탈퇴를 시도하면 에러를 반환해야 한다', async () => {
    vi.stubEnv('TEST_USER_1_EMAIL', MOCK_USER_EMAIL);
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      user: { ...MOCK_AUTH_USER, email: MOCK_USER_EMAIL },
      error: null,
    });

    const result = await deleteAccountAction();

    expect(result).toEqual({
      status: 'error',
      data: null,
      error: AUTH_PERMISSION_DENIED_ERROR,
    });
    expect(selectJoinedRoomIdsByUserId).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it('로그인하지 않은 경우 에러를 반환해야 한다', async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue({
      user: null,
      error: AUTH_UNAUTHORIZED_ERROR,
    });

    const result = await deleteAccountAction();

    expect(result).toEqual({
      status: 'error',
      data: null,
      error: AUTH_UNAUTHORIZED_ERROR,
    });
    expect(selectJoinedRoomIdsByUserId).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it('계정 삭제에 실패하면 에러를 반환해야 한다', async () => {
    deleteUser.mockResolvedValue({
      data: { user: null },
      error: { message: 'Delete user failed' },
    });

    const result = await deleteAccountAction();

    expect(deleteUser).toHaveBeenCalledWith(MOCK_AUTH_USER.id);
    expect(signOut).not.toHaveBeenCalled();
    expect(mockAfter).not.toHaveBeenCalled();
    expect(result).toEqual({
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    });
  });

  describe('탈퇴 성공 및 후속 처리', () => {
    it('참여 중인 방이 없으면 계정 삭제 및 로그아웃 후 성공 응답을 반환해야 한다', async () => {
      const result = await deleteAccountAction();

      expect(selectJoinedRoomIdsByUserId).toHaveBeenCalledWith(MOCK_AUTH_USER.id);
      expect(deleteUser).toHaveBeenCalledWith(MOCK_AUTH_USER.id);
      expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
      expect(mockAfter).not.toHaveBeenCalled();
      expect(result).toEqual({
        status: 'success',
        data: null,
        error: null,
      });
    });

    it('참여 방 목록 조회에 실패해도 계정 삭제 및 로그아웃은 정상 진행해야 한다', async () => {
      vi.mocked(selectJoinedRoomIdsByUserId).mockResolvedValue({
        data: null,
        error: { code: 'PGRST500', message: 'DB Error' },
      });

      const result = await deleteAccountAction();

      expect(deleteUser).toHaveBeenCalledWith(MOCK_AUTH_USER.id);
      expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
      expect(mockAfter).not.toHaveBeenCalled();
      expect(result).toEqual({
        status: 'success',
        data: null,
        error: null,
      });
    });

    it('탈퇴 후 빈 방이 되어 삭제된 방은 Storage 이미지를 삭제해야 한다', async () => {
      vi.mocked(selectJoinedRoomIdsByUserId).mockResolvedValue({
        data: [{ room_id: MOCK_ROOM_ID }],
        error: null,
      });
      vi.mocked(selectRoomById).mockResolvedValue({ data: null, error: null });

      const result = await deleteAccountAction();

      expect(mockAfter).toHaveBeenCalledTimes(1);
      expect(selectRoomById).toHaveBeenCalledWith(MOCK_ROOM_ID, { useAdmin: true });
      expect(deleteRoomMessageImages).toHaveBeenCalledTimes(1);
      expect(deleteRoomMessageImages).toHaveBeenCalledWith(MOCK_ROOM_ID);
      expect(httpSend).not.toHaveBeenCalled();
      expect(result).toEqual({
        status: 'success',
        data: null,
        error: null,
      });
    });

    it('탈퇴 후 멤버가 남아 있는 방에는 멤버 퇴장 이벤트를 브로드캐스트해야 한다', async () => {
      vi.mocked(selectJoinedRoomIdsByUserId).mockResolvedValue({
        data: [{ room_id: MOCK_ROOM_ID }],
        error: null,
      });
      vi.mocked(selectRoomById).mockResolvedValue({
        data: createMockRawRoom({ id: MOCK_ROOM_ID }),
        error: null,
      });

      const result = await deleteAccountAction();

      expect(mockAfter).toHaveBeenCalledTimes(1);
      expect(selectRoomById).toHaveBeenCalledWith(MOCK_ROOM_ID, { useAdmin: true });
      expect(deleteRoomMessageImages).not.toHaveBeenCalled();
      expect(channel).toHaveBeenCalledTimes(1);
      expect(channel).toHaveBeenCalledWith(`room:${MOCK_ROOM_ID}:members`, {
        config: { private: true },
      });
      expect(httpSend).toHaveBeenCalledTimes(1);
      expect(httpSend).toHaveBeenCalledWith(ROOM_MEMBER_BROADCAST_EVENT.MEMBER_LEFT, {
        userId: MOCK_AUTH_USER.id,
      });
      expect(result).toEqual({
        status: 'success',
        data: null,
        error: null,
      });
    });

    it('방 존재 여부 조회에 실패한 방은 Storage 이미지를 삭제하지 않고 성공 응답을 반환해야 한다', async () => {
      vi.mocked(selectJoinedRoomIdsByUserId).mockResolvedValue({
        data: [{ room_id: MOCK_ROOM_ID }, { room_id: MOCK_ANOTHER_ROOM_ID }],
        error: null,
      });
      vi.mocked(selectRoomById)
        .mockResolvedValueOnce({
          data: null,
          error: { code: 'PGRST500', message: 'Select Error' },
        })
        .mockResolvedValueOnce({ data: null, error: null });

      const result = await deleteAccountAction();

      expect(mockAfter).toHaveBeenCalledTimes(1);
      expect(deleteRoomMessageImages).toHaveBeenCalledTimes(1);
      expect(deleteRoomMessageImages).toHaveBeenCalledWith(MOCK_ANOTHER_ROOM_ID);
      expect(result).toEqual({
        status: 'success',
        data: null,
        error: null,
      });
    });

    it('Storage 이미지 삭제에 실패해도 성공 응답을 반환해야 한다', async () => {
      vi.mocked(selectJoinedRoomIdsByUserId).mockResolvedValue({
        data: [{ room_id: MOCK_ROOM_ID }],
        error: null,
      });
      vi.mocked(selectRoomById).mockResolvedValue({
        data: null,
        error: null,
      });
      vi.mocked(deleteRoomMessageImages).mockResolvedValue({
        data: null,
        error: INTERNAL_SERVER_ERROR,
      });

      const result = await deleteAccountAction();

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
