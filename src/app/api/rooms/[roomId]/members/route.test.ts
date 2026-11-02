import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GET } from '@/app/api/rooms/[roomId]/members/route';
import {
  selectRoomMemberExistsByRoomIdAndUserId,
  selectRoomMembersByRoomId,
} from '@/entities/room-member/api/db-queries';
import { createServerClient } from '@/shared/lib/supabase/server';
import {
  AUTH_UNAUTHORIZED_ERROR,
  INTERNAL_SERVER_ERROR,
  ROOM_ID_INVALID_ERROR,
  ROOM_MEMBER_NOT_FOUND_ERROR,
} from '@/shared/model/error';

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

vi.mock('@/entities/room-member/api/db-queries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/entities/room-member/api/db-queries')>();
  return {
    ...actual,
    selectRoomMemberExistsByRoomIdAndUserId: vi.fn(),
    selectRoomMembersByRoomId: vi.fn(),
  };
});

const mockRoomId = 'd3b07384-d113-4956-a5cc-9c6001d8985c';
const mockUserId = 'e2c07384-d113-4956-a5cc-9c6001d8985d';

function mockUserSession(userId: string | null) {
  vi.mocked(createServerClient).mockResolvedValue({
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: userId ? { id: userId } : null },
        error: null,
      })),
    },
  } as unknown as Awaited<ReturnType<typeof createServerClient>>);
}

const mockMembers = [
  {
    room_id: mockRoomId,
    user_id: mockUserId,
    joined_at: new Date('2026-07-22T00:00:00.000Z'),
    user: {
      id: mockUserId,
      nickname: '테스트유저',
      profile_img: null,
    },
  },
];

describe('GET /api/rooms/[roomId]/members', () => {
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

      const response = await GET(new Request(`http://localhost/api/rooms/${mockRoomId}/members`), {
        params: Promise.resolve({ roomId: mockRoomId }),
      });

      expect(response.status).toBe(401);
      const body = await response.json();
      expect(body.error).toEqual(AUTH_UNAUTHORIZED_ERROR);
      expect(selectRoomMemberExistsByRoomIdAndUserId).not.toHaveBeenCalled();
      expect(selectRoomMembersByRoomId).not.toHaveBeenCalled();
    });

    it('roomId가 유효하지 않으면 에러와 400을 반환해야 한다', async () => {
      mockUserSession(mockUserId);

      const response = await GET(new Request('http://localhost/api/rooms/not-a-uuid/members'), {
        params: Promise.resolve({ roomId: 'not-a-uuid' }),
      });

      expect(response.status).toBe(400);
      const body = await response.json();
      expect(body.error).toEqual(ROOM_ID_INVALID_ERROR);
      expect(selectRoomMemberExistsByRoomIdAndUserId).not.toHaveBeenCalled();
      expect(selectRoomMembersByRoomId).not.toHaveBeenCalled();
    });
  });

  describe('방 멤버십 검증', () => {
    it('방 멤버십 검증 중 오류가 발생하면 에러와 500을 반환해야 한다', async () => {
      mockUserSession(mockUserId);
      vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
        data: null,
        error: { code: 'PGRST116', message: 'DB 에러', details: '' },
      });

      const response = await GET(new Request(`http://localhost/api/rooms/${mockRoomId}/members`), {
        params: Promise.resolve({ roomId: mockRoomId }),
      });

      expect(response.status).toBe(500);
      const body = await response.json();
      expect(body.error).toEqual(INTERNAL_SERVER_ERROR);
      expect(selectRoomMembersByRoomId).not.toHaveBeenCalled();
    });

    it('해당 방의 멤버가 아니면 에러와 403을 반환해야 한다', async () => {
      mockUserSession(mockUserId);
      vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
        data: false,
        error: null,
      });

      const response = await GET(new Request(`http://localhost/api/rooms/${mockRoomId}/members`), {
        params: Promise.resolve({ roomId: mockRoomId }),
      });

      expect(response.status).toBe(403);
      const body = await response.json();
      expect(body.error).toEqual(ROOM_MEMBER_NOT_FOUND_ERROR);
      expect(selectRoomMembersByRoomId).not.toHaveBeenCalled();
    });
  });

  describe('참여자 목록 조회 및 응답', () => {
    it('참여자 목록 조회 중 오류가 발생하면 에러와 500을 반환해야 한다', async () => {
      mockUserSession(mockUserId);
      vi.mocked(selectRoomMembersByRoomId).mockResolvedValue({
        data: null,
        error: { code: 'PGRST116', message: 'DB 에러', details: '' },
      });

      const response = await GET(new Request(`http://localhost/api/rooms/${mockRoomId}/members`), {
        params: Promise.resolve({ roomId: mockRoomId }),
      });

      expect(response.status).toBe(500);
      const body = await response.json();
      expect(body.error).toEqual(INTERNAL_SERVER_ERROR);
    });

    it('참여자 목록 조회에 성공하면 멤버 목록과 200을 반환해야 한다', async () => {
      mockUserSession(mockUserId);
      vi.mocked(selectRoomMembersByRoomId).mockResolvedValue({
        data: mockMembers,
        error: null,
      });

      const response = await GET(new Request(`http://localhost/api/rooms/${mockRoomId}/members`), {
        params: Promise.resolve({ roomId: mockRoomId }),
      });

      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body).toEqual([
        {
          ...mockMembers[0],
          joined_at: '2026-07-22T00:00:00.000Z',
        },
      ]);
    });

    it('참여자가 0명인 경우 빈 배열([])과 200을 반환해야 한다', async () => {
      mockUserSession(mockUserId);
      vi.mocked(selectRoomMembersByRoomId).mockResolvedValue({
        data: [],
        error: null,
      });

      const response = await GET(new Request(`http://localhost/api/rooms/${mockRoomId}/members`), {
        params: Promise.resolve({ roomId: mockRoomId }),
      });

      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body).toEqual([]);
    });
  });
});
