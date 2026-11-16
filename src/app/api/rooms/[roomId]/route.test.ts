import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthSessionMissingError } from '@supabase/supabase-js';

import { GET } from '@/app/api/rooms/[roomId]/route';
import { selectRoomById } from '@/entities/room/api/db-queries';
import { type RawRoomSelectByIdResult } from '@/entities/room/model/schema';
import { selectRoomMemberExistsByRoomIdAndUserId } from '@/entities/room-member/api/db-queries';
import { MOCK_ROOM_ID } from '@/entities/room-member/model/mock';
import { MOCK_USER_ID } from '@/entities/user/model/mock';
import { createServerClient } from '@/shared/lib/supabase/server';
import {
  AUTH_UNAUTHORIZED_ERROR,
  INTERNAL_SERVER_ERROR,
  ROOM_ID_INVALID_ERROR,
  ROOM_MEMBER_NOT_FOUND_ERROR,
  ROOM_NOT_FOUND_ERROR,
} from '@/shared/model/error';

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

vi.mock('@/entities/room/api/db-queries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/entities/room/api/db-queries')>();
  return {
    ...actual,
    selectRoomById: vi.fn(),
  };
});

vi.mock('@/entities/room-member/api/db-queries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/entities/room-member/api/db-queries')>();
  return {
    ...actual,
    selectRoomMemberExistsByRoomIdAndUserId: vi.fn(),
  };
});

function mockUserSession(userId: string | null) {
  vi.mocked(createServerClient).mockResolvedValue({
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: userId ? { id: userId } : null },
        error: userId ? null : new AuthSessionMissingError(),
      })),
    },
  } as unknown as Awaited<ReturnType<typeof createServerClient>>);
}

const mockRoom: RawRoomSelectByIdResult = {
  id: MOCK_ROOM_ID,
  host_id: MOCK_USER_ID,
  invite_code: 'SYNC-1234',
  name: '테스트 채팅방',
  status: 'WAITING',
  max_user: 8,
};

describe('GET /api/rooms/[roomId]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: true,
      error: null,
    });
  });

  describe('인증 및 파라미터 검증', () => {
    it('인증되지 않은 유저면 에러와 401을 반환해야 한다', async () => {
      mockUserSession(null);

      const response = await GET(new Request(`http://localhost/api/rooms/${MOCK_ROOM_ID}`), {
        params: Promise.resolve({ roomId: MOCK_ROOM_ID }),
      });

      expect(response.status).toBe(401);
      const body = await response.json();
      expect(body.error).toEqual(AUTH_UNAUTHORIZED_ERROR);
      expect(selectRoomMemberExistsByRoomIdAndUserId).not.toHaveBeenCalled();
      expect(selectRoomById).not.toHaveBeenCalled();
    });

    it('방 ID가 유효하지 않으면 에러와 400을 반환해야 한다', async () => {
      mockUserSession(MOCK_USER_ID);

      const response = await GET(new Request('http://localhost/api/rooms/not-a-uuid'), {
        params: Promise.resolve({ roomId: 'not-a-uuid' }),
      });

      expect(response.status).toBe(400);
      const body = await response.json();
      expect(body.error).toEqual(ROOM_ID_INVALID_ERROR);
      expect(selectRoomMemberExistsByRoomIdAndUserId).not.toHaveBeenCalled();
      expect(selectRoomById).not.toHaveBeenCalled();
    });
  });

  describe('방 멤버십 검증', () => {
    it('방 멤버십 검증 중 오류가 발생하면 에러와 500을 반환해야 한다', async () => {
      mockUserSession(MOCK_USER_ID);
      vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
        data: null,
        error: { code: 'PGRST116', message: 'DB 에러', details: '' },
      });

      const response = await GET(new Request(`http://localhost/api/rooms/${MOCK_ROOM_ID}`), {
        params: Promise.resolve({ roomId: MOCK_ROOM_ID }),
      });

      expect(response.status).toBe(500);
      const body = await response.json();
      expect(body.error).toEqual(INTERNAL_SERVER_ERROR);
      expect(selectRoomById).not.toHaveBeenCalled();
    });

    it('해당 방의 멤버가 아니면 에러와 403을 반환해야 한다', async () => {
      mockUserSession(MOCK_USER_ID);
      vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
        data: false,
        error: null,
      });

      const response = await GET(new Request(`http://localhost/api/rooms/${MOCK_ROOM_ID}`), {
        params: Promise.resolve({ roomId: MOCK_ROOM_ID }),
      });

      expect(response.status).toBe(403);
      const body = await response.json();
      expect(body.error).toEqual(ROOM_MEMBER_NOT_FOUND_ERROR);
      expect(selectRoomById).not.toHaveBeenCalled();
    });
  });

  describe('채팅방 정보 조회 및 응답', () => {
    it('채팅방 조회 중 오류가 발생하면 에러와 500을 반환해야 한다', async () => {
      mockUserSession(MOCK_USER_ID);
      vi.mocked(selectRoomById).mockResolvedValue({
        data: null,
        error: { code: 'PGRST116', message: 'DB 에러', details: '' },
      });

      const response = await GET(new Request(`http://localhost/api/rooms/${MOCK_ROOM_ID}`), {
        params: Promise.resolve({ roomId: MOCK_ROOM_ID }),
      });

      expect(response.status).toBe(500);
      const body = await response.json();
      expect(body.error).toEqual(INTERNAL_SERVER_ERROR);
    });

    it('채팅방이 존재하지 않으면 에러와 404를 반환해야 한다', async () => {
      mockUserSession(MOCK_USER_ID);
      vi.mocked(selectRoomById).mockResolvedValue({
        data: null,
        error: null,
      });

      const response = await GET(new Request(`http://localhost/api/rooms/${MOCK_ROOM_ID}`), {
        params: Promise.resolve({ roomId: MOCK_ROOM_ID }),
      });

      expect(response.status).toBe(404);
      const body = await response.json();
      expect(body.error).toEqual(ROOM_NOT_FOUND_ERROR);
    });

    it('채팅방 조회에 성공하면 방 정보와 200을 반환해야 한다', async () => {
      mockUserSession(MOCK_USER_ID);
      vi.mocked(selectRoomById).mockResolvedValue({
        data: mockRoom,
        error: null,
      });

      const response = await GET(new Request(`http://localhost/api/rooms/${MOCK_ROOM_ID}`), {
        params: Promise.resolve({ roomId: MOCK_ROOM_ID }),
      });

      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body).toEqual(mockRoom);
    });
  });
});
