import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GET, POST } from '@/app/api/rooms/[roomId]/messages/route';
import {
  insertMessage,
  MESSAGE_PAGE_SIZE,
  selectMessagesByRoomId,
} from '@/entities/message/api/db-queries';
import { selectRoomMemberExists } from '@/entities/room-member/api/db-queries';
import { createServerClient } from '@/shared/lib/supabase/server';
import {
  AUTH_UNAUTHORIZED_ERROR,
  ERROR_CODES,
  ROOM_ID_INVALID_ERROR,
  ROOM_MEMBER_NOT_FOUND_ERROR,
} from '@/shared/model/error';

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

vi.mock('@/entities/message/api/db-queries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/entities/message/api/db-queries')>();
  return {
    ...actual,
    selectMessagesByRoomId: vi.fn(),
    insertMessage: vi.fn(),
  };
});

vi.mock('@/entities/room-member/api/db-queries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/entities/room-member/api/db-queries')>();
  return {
    ...actual,
    selectRoomMemberExists: vi.fn(),
  };
});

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

describe('GET /api/rooms/[roomId]/messages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(selectRoomMemberExists).mockResolvedValue({ data: true, error: null });
  });

  it('로그인 유저가 없으면 401을 반환해야 한다', async () => {
    mockUserSession(null);

    const response = await GET(
      new Request('http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/messages'),
      {
        params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }),
      },
    );

    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error).toEqual(AUTH_UNAUTHORIZED_ERROR);
    expect(selectMessagesByRoomId).not.toHaveBeenCalled();
  });

  it('UUID 형식이 아닌 roomId는 DB 조회 없이 공통 Room error와 400을 반환해야 한다', async () => {
    mockUserSession('user-id');

    const response = await GET(new Request('http://localhost/api/rooms/not-a-uuid/messages'), {
      params: Promise.resolve({ roomId: 'not-a-uuid' }),
    });

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toEqual(ROOM_ID_INVALID_ERROR);
    expect(selectRoomMemberExists).not.toHaveBeenCalled();
    expect(selectMessagesByRoomId).not.toHaveBeenCalled();
  });

  it('조회된 데이터가 페이지 사이즈를 초과할 경우, 해당 사이즈만큼만 반환하고 has_more=true를 반환해야 한다', async () => {
    mockUserSession('user-id');

    const mockMessages = Array.from({ length: MESSAGE_PAGE_SIZE + 1 }, (_, i) => ({
      id: `id-${i}`,
      room_id: 'd3b07384-d113-4956-a5cc-9c6001d8985c',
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

    const response = await GET(
      new Request('http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/messages'),
      {
        params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }),
      },
    );

    expect(response.status).toBe(200);
    const body = await response.json();

    expect(body.has_more).toBe(true);
    expect(body.messages.length).toBe(MESSAGE_PAGE_SIZE);
  });

  it('조회된 데이터가 페이지 사이즈 이하일 경우, 잘라내기 없이 데이터 전체와 has_more=false를 반환해야 한다', async () => {
    mockUserSession('user-id');

    const testSize = Math.max(1, Math.floor(MESSAGE_PAGE_SIZE / 2));
    const mockMessages = Array.from({ length: testSize }, (_, i) => ({
      id: `id-${i}`,
      room_id: 'd3b07384-d113-4956-a5cc-9c6001d8985c',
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

    const response = await GET(
      new Request('http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/messages'),
      {
        params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }),
      },
    );

    expect(response.status).toBe(200);
    const body = await response.json();

    expect(body.has_more).toBe(false);
    expect(body.messages.length).toBe(testSize);
  });

  it('채팅방 비참여 오류(ROOM_MEMBER_NOT_FOUND) 발생 시 403을 반환해야 한다', async () => {
    mockUserSession('user-id');

    vi.mocked(selectRoomMemberExists).mockResolvedValue({ data: false, error: null });

    const response = await GET(
      new Request('http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/messages'),
      {
        params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }),
      },
    );

    expect(response.status).toBe(403);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.ROOM.MEMBER_NOT_FOUND);
  });

  it('기타 데이터베이스 에러 발생 시 500을 반환하고 DATABASE_ERROR로 매핑해야 한다', async () => {
    mockUserSession('user-id');

    vi.mocked(selectMessagesByRoomId).mockResolvedValue({
      data: null,
      error: { code: 'PGRST_SOME_RAW_ERROR', message: '', details: 'connection timeout' },
    });

    const response = await GET(
      new Request('http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/messages'),
      {
        params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }),
      },
    );

    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.SYSTEM.DATABASE_ERROR);
  });
});

describe('POST /api/rooms/[roomId]/messages', () => {
  it('로그인 유저가 없으면 401을 반환한다', async () => {
    mockUserSession(null);

    const response = await POST(
      new Request('http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/messages', {
        method: 'POST',
        body: JSON.stringify({ content: '안녕하세요' }),
        headers: { 'Content-Type': 'application/json' },
      }),
      { params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }) },
    );

    expect(response.status).toBe(401);
  });
});

describe('POST /api/rooms/[roomId]/messages 권한 검증', () => {
  beforeEach(() => {
    mockUserSession('user-id');
  });

  it('방 비참여자는 403을 반환한다', async () => {
    vi.mocked(selectRoomMemberExists).mockResolvedValue({ data: false, error: null });

    const response = await POST(
      new Request('http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/messages', {
        method: 'POST',
        body: JSON.stringify({ content: '안녕' }),
        headers: { 'Content-Type': 'application/json' },
      }),
      { params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }) },
    );

    expect(response.status).toBe(403);
    const body = await response.json();
    expect(body.error).toEqual(ROOM_MEMBER_NOT_FOUND_ERROR);
  });

  it('방 참여 조회 DB 오류는 500을 반환한다', async () => {
    vi.mocked(selectRoomMemberExists).mockResolvedValue({
      data: null,
      error: { code: 'some-code', message: 'database unavailable', details: '' },
    });

    const response = await POST(
      new Request('http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/messages', {
        method: 'POST',
        body: JSON.stringify({ content: '안녕' }),
        headers: { 'Content-Type': 'application/json' },
      }),
      { params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }) },
    );

    expect(response.status).toBe(500);
  });
});

describe('POST /api/rooms/[roomId]/messages 메시지 저장 성공 및 실패', () => {
  const mockRoomId = 'd3b07384-d113-4956-a5cc-9c6001d8985c';
  const mockUserId = 'e2c07384-d113-4956-a5cc-9c6001d8985d';
  const mockMsgId1 = 'f1a07384-d113-4956-a5cc-9c6001d8985e';
  const mockMsgId2 = 'f1b07384-d113-4956-a5cc-9c6001d8985f';
  const supabaseUrl = 'https://project-ref.supabase.co';

  beforeEach(() => {
    vi.resetAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = supabaseUrl;
    mockUserSession(mockUserId);
    vi.mocked(selectRoomMemberExists).mockResolvedValue({ data: true, error: null });
  });

  it('텍스트 메시지를 저장하고 실제 메시지를 반환한다', async () => {
    const mockMessage = {
      id: mockMsgId1,
      room_id: mockRoomId,
      user_id: mockUserId,
      content: '테스트 메시지',
      type: 'TEXT' as const,
      created_at: new Date('2026-07-22T00:00:00.000Z'),
      user: { id: mockUserId, nickname: '길동', profile_img: null },
    };
    vi.mocked(insertMessage).mockResolvedValue({ data: mockMessage, error: null });

    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'TEXT', content: '  테스트 메시지  ' }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.content).toBe('테스트 메시지');
    expect(insertMessage).toHaveBeenCalledWith({
      room_id: mockRoomId,
      user_id: mockUserId,
      content: '테스트 메시지',
      type: 'TEXT',
    });
  });

  it('이미지 메시지를 저장하고 실제 메시지를 반환한다', async () => {
    const mockMessage = {
      id: mockMsgId2,
      room_id: mockRoomId,
      user_id: mockUserId,
      content: `${supabaseUrl}/storage/v1/object/public/messages/${mockRoomId}/image.png`,
      type: 'IMAGE' as const,
      created_at: new Date('2026-07-22T00:00:00.000Z'),
      user: { id: mockUserId, nickname: '길동', profile_img: null },
    };
    vi.mocked(insertMessage).mockResolvedValue({ data: mockMessage, error: null });

    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'IMAGE',
          content: `${supabaseUrl}/storage/v1/object/public/messages/${mockRoomId}/image.png`,
        }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.content).toBe(
      `${supabaseUrl}/storage/v1/object/public/messages/${mockRoomId}/image.png`,
    );
    expect(insertMessage).toHaveBeenCalledWith({
      room_id: mockRoomId,
      user_id: mockUserId,
      content: `${supabaseUrl}/storage/v1/object/public/messages/${mockRoomId}/image.png`,
      type: 'IMAGE',
    });
  });

  it('다른 origin의 IMAGE URL은 저장하지 않고 400을 반환해야 한다', async () => {
    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'IMAGE', content: 'https://example.com/image.png' }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(400);
    expect(vi.mocked(insertMessage)).not.toHaveBeenCalled();
  });

  it('다른 방 경로의 IMAGE URL은 저장하지 않고 400을 반환해야 한다', async () => {
    const anotherRoomId = 'a3b07384-d113-4956-a5cc-9c6001d8985c';
    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'IMAGE',
          content: `${supabaseUrl}/storage/v1/object/public/messages/${anotherRoomId}/image.png`,
        }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(400);
    expect(vi.mocked(insertMessage)).not.toHaveBeenCalled();
  });

  it('2,000자를 초과한 TEXT는 저장하지 않고 400을 반환해야 한다', async () => {
    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'TEXT', content: 'a'.repeat(2001) }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(400);
    expect(vi.mocked(insertMessage)).not.toHaveBeenCalled();
  });

  it('UUID 형식이 아닌 roomId는 DB 조회 없이 400을 반환해야 한다', async () => {
    const response = await POST(
      new Request('http://localhost/api/rooms/not-a-uuid/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'TEXT', content: '테스트' }),
      }),
      { params: Promise.resolve({ roomId: 'not-a-uuid' }) },
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toEqual(ROOM_ID_INVALID_ERROR);
    expect(vi.mocked(selectRoomMemberExists)).not.toHaveBeenCalled();
    expect(vi.mocked(insertMessage)).not.toHaveBeenCalled();
  });

  it('object key가 없는 IMAGE URL은 저장하지 않고 400을 반환해야 한다', async () => {
    const imageUrl = `${supabaseUrl}/storage/v1/object/public/messages/${mockRoomId}/`;
    vi.mocked(insertMessage).mockResolvedValue({
      data: {
        id: mockMsgId2,
        room_id: mockRoomId,
        user_id: mockUserId,
        content: imageUrl,
        type: 'IMAGE',
        created_at: new Date('2026-07-22T00:00:00.000Z'),
        user: { id: mockUserId, nickname: '길동', profile_img: null },
      },
      error: null,
    });

    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'IMAGE', content: imageUrl }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(400);
    expect(vi.mocked(insertMessage)).not.toHaveBeenCalled();
  });

  it('encoded slash가 포함된 IMAGE URL은 저장하지 않고 400을 반환해야 한다', async () => {
    const imageUrl = `${supabaseUrl}/storage/v1/object/public/messages/${mockRoomId}/..%2Fanother-room%2Fimage.png`;
    vi.mocked(insertMessage).mockResolvedValue({
      data: {
        id: mockMsgId2,
        room_id: mockRoomId,
        user_id: mockUserId,
        content: imageUrl,
        type: 'IMAGE',
        created_at: new Date('2026-07-22T00:00:00.000Z'),
        user: { id: mockUserId, nickname: '길동', profile_img: null },
      },
      error: null,
    });

    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'IMAGE', content: imageUrl }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(400);
    expect(vi.mocked(insertMessage)).not.toHaveBeenCalled();
  });

  it('DB 저장 에러 발생 시 500을 반환한다', async () => {
    vi.mocked(insertMessage).mockResolvedValue({
      data: null,
      error: { code: 'DATABASE_ERROR', message: 'DB 에러', details: '' },
    });

    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'TEXT', content: '테스트' }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(500);
  });

  it('유효하지 않은 JSON 본문을 받으면 400을 반환해야 한다', async () => {
    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: 'invalid-json-content',
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.SYSTEM.INVALID_INPUT);
    expect(body.error.message).toBe('유효하지 않은 요청 형식입니다.');
  });

  it('올바르지 않은 메시지 타입을 전달하면 400을 반환해야 한다', async () => {
    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'FILE', content: '파일내용' }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.SYSTEM.INVALID_INPUT);
    expect(body.error.message).toBe('올바른 메시지 타입이 아닙니다.');
  });

  it('메시지 내용(content)이 비어있으면 400을 반환하고 "메시지 내용이 없습니다."를 반환해야 한다', async () => {
    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'TEXT', content: '   ' }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.SYSTEM.INVALID_INPUT);
    expect(body.error.message).toBe('메시지 내용이 없습니다.');
  });
});
