import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type User } from '@supabase/supabase-js';

import { selectRoomMemberExistsByRoomIdAndUserId } from '@/entities/room-member/api/db-queries';
import { verifyRoomMember } from '@/entities/room-member/api/service.server';
import { MOCK_ROOM_ID, MOCK_ROOM_MEMBER_USER_ID } from '@/entities/room-member/model/mock';
import { getAuthenticatedUser } from '@/shared/api/auth';
import {
  AUTH_UNAUTHORIZED_ERROR,
  INTERNAL_SERVER_ERROR,
  ROOM_ID_INVALID_ERROR,
  ROOM_MEMBER_NOT_FOUND_ERROR,
} from '@/shared/model/error';

vi.mock('@/entities/room-member/api/db-queries', () => ({
  selectRoomMemberExistsByRoomIdAndUserId: vi.fn(),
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

describe('service.server', () => {
  describe('verifyRoomMember', () => {
    beforeEach(() => {
      vi.clearAllMocks();
      vi.mocked(getAuthenticatedUser).mockResolvedValue({
        user: MOCK_AUTH_USER,
        error: null,
      });
      vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
        data: true,
        error: null,
      });
    });

    it('채팅방 ID가 유효하지 않은 형식인 경우 에러와 리다이렉트 경로를 반환해야 한다 (/dashboard)', async () => {
      const result = await verifyRoomMember('invalid-room-id');

      expect(result).toEqual({
        verified: false,
        redirectUrl: '/dashboard',
        error: ROOM_ID_INVALID_ERROR,
      });
      expect(getAuthenticatedUser).not.toHaveBeenCalled();
      expect(selectRoomMemberExistsByRoomIdAndUserId).not.toHaveBeenCalled();
    });

    it('유효한 세션이 없는 경우 에러와 리다이렉트 경로를 반환해야 한다 (/login)', async () => {
      vi.mocked(getAuthenticatedUser).mockResolvedValue({
        user: null,
        error: AUTH_UNAUTHORIZED_ERROR,
      });

      const result = await verifyRoomMember(MOCK_ROOM_ID);

      expect(result).toEqual({
        verified: false,
        redirectUrl: '/login',
        error: AUTH_UNAUTHORIZED_ERROR,
      });
      expect(selectRoomMemberExistsByRoomIdAndUserId).not.toHaveBeenCalled();
    });

    it('세션 검증 중 문제가 발생한 경우 에러와 리다이렉트 경로를 반환해야 한다 (/dashboard)', async () => {
      vi.mocked(getAuthenticatedUser).mockResolvedValue({
        user: null,
        error: INTERNAL_SERVER_ERROR,
      });

      const result = await verifyRoomMember(MOCK_ROOM_ID);

      expect(result).toEqual({
        verified: false,
        redirectUrl: '/dashboard',
        error: INTERNAL_SERVER_ERROR,
      });
      expect(selectRoomMemberExistsByRoomIdAndUserId).not.toHaveBeenCalled();
    });

    it('채팅방 멤버가 아닌 경우 에러와 리다이렉트 경로를 반환해야 한다 (/dashboard)', async () => {
      vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
        data: false,
        error: null,
      });

      const result = await verifyRoomMember(MOCK_ROOM_ID);

      expect(result).toEqual({
        verified: false,
        redirectUrl: '/dashboard',
        error: ROOM_MEMBER_NOT_FOUND_ERROR,
      });
    });

    it('접근 권한 체크 중 문제가 발생한 경우 에러와 리다이렉트 경로를 반환해야 한다 (/dashboard)', async () => {
      vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
        data: null,
        error: INTERNAL_SERVER_ERROR,
      });

      const result = await verifyRoomMember(MOCK_ROOM_ID);

      expect(result).toEqual({
        verified: false,
        redirectUrl: '/dashboard',
        error: INTERNAL_SERVER_ERROR,
      });
    });

    it('접근 권한이 있는 경우 유저 정보를 반환해야 한다', async () => {
      vi.mocked(getAuthenticatedUser).mockResolvedValue({
        user: MOCK_AUTH_USER,
        error: null,
      });
      vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
        data: true,
        error: null,
      });

      const result = await verifyRoomMember(MOCK_ROOM_ID);

      expect(result).toEqual({
        verified: true,
        user: MOCK_AUTH_USER,
      });
      expect(selectRoomMemberExistsByRoomIdAndUserId).toHaveBeenCalledWith({
        room_id: MOCK_ROOM_ID,
        user_id: MOCK_AUTH_USER.id,
      });
    });
  });
});
