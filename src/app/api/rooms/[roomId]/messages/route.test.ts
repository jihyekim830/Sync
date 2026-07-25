import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GET } from '@/app/api/rooms/[roomId]/messages/route';
import { MESSAGE_PAGE_SIZE, selectMessagesByRoomId } from '@/entities/message/api/db-queries';
import { selectRoomMemberExists } from '@/entities/room-member/api/db-queries';
import { createServerClient } from '@/shared/lib/supabase/server';
import { AUTH_UNAUTHORIZED_ERROR, ERROR_CODES, ROOM_MEMBER_NOT_FOUND_ERROR } from '@/shared/model/error';

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

vi.mock('@/entities/message/api/db-queries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/entities/message/api/db-queries')>();
  return {
    ...actual,
    selectMessagesByRoomId: vi.fn(),
  };
});

vi.mock('@/entities/room-member/api/db-queries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/entities/room-member/api/db-queries')>();
  return {
    ...actual,
    selectRoomMemberExists: vi.fn(),
  };
});

describe('GET /api/rooms/[roomId]/messages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(selectRoomMemberExists).mockResolvedValue({ data: true, error: null });
  });

  it('로그인 유저가 없으면 401을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: null }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);

    const response = await GET(new Request('http://localhost/api/rooms/room-id/messages'), {
      params: Promise.resolve({ roomId: 'room-id' }),
    });

    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error).toEqual(AUTH_UNAUTHORIZED_ERROR);
    expect(selectMessagesByRoomId).not.toHaveBeenCalled();
  });

  it('조회된 데이터가 페이지 사이즈를 초과할 경우, 해당 사이즈만큼만 반환하고 has_more=true를 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);

    const mockMessages = Array.from({ length: MESSAGE_PAGE_SIZE + 1 }, (_, i) => ({
      id: `id-${i}`,
      room_id: 'room-id',
      user_id: 'user-id',
      content: `message ${i}`,
      type: 'TEXT' as const,
      created_at: new Date(new Date('2026-07-01T00:00:00.000Z').getTime() + i * 1000),
      user: null,
    }));

    vi.mocked(selectMessagesByRoomId).mockResolvedValue({
      data: mockMessages,
      error: null,
    });

    const response = await GET(new Request('http://localhost/api/rooms/room-id/messages'), {
      params: Promise.resolve({ roomId: 'room-id' }),
    });

    expect(response.status).toBe(200);
    const body = await response.json();

    expect(body.has_more).toBe(true);
    expect(body.messages.length).toBe(MESSAGE_PAGE_SIZE);
  });

  it('조회된 데이터가 페이지 사이즈 이하일 경우, 잘라내기 없이 데이터 전체와 has_more=false를 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);

    const testSize = Math.max(1, Math.floor(MESSAGE_PAGE_SIZE / 2));
    const mockMessages = Array.from({ length: testSize }, (_, i) => ({
      id: `id-${i}`,
      room_id: 'room-id',
      user_id: 'user-id',
      content: `message ${i}`,
      type: 'TEXT' as const,
      created_at: new Date(new Date('2026-07-01T00:00:00.000Z').getTime() + i * 1000),
      user: null,
    }));

    vi.mocked(selectMessagesByRoomId).mockResolvedValue({
      data: mockMessages,
      error: null,
    });

    const response = await GET(new Request('http://localhost/api/rooms/room-id/messages'), {
      params: Promise.resolve({ roomId: 'room-id' }),
    });

    expect(response.status).toBe(200);
    const body = await response.json();

    expect(body.has_more).toBe(false);
    expect(body.messages.length).toBe(testSize);
  });

  it('채팅방 비참여 오류(ROOM_MEMBER_NOT_FOUND) 발생 시 403을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);

    vi.mocked(selectRoomMemberExists).mockResolvedValue({ data: false, error: null });

    const response = await GET(new Request('http://localhost/api/rooms/room-id/messages'), {
      params: Promise.resolve({ roomId: 'room-id' }),
    });

    expect(response.status).toBe(403);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.ROOM.MEMBER_NOT_FOUND);
  });

  it('기타 데이터베이스 에러 발생 시 500을 반환하고 DATABASE_ERROR로 매핑해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);

    vi.mocked(selectMessagesByRoomId).mockResolvedValue({
      data: null,
      error: { code: 'PGRST_SOME_RAW_ERROR', message: '', details: 'connection timeout' },
    });

    const response = await GET(new Request('http://localhost/api/rooms/room-id/messages'), {
      params: Promise.resolve({ roomId: 'room-id' }),
    });

    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.SYSTEM.DATABASE_ERROR);
  });
});

