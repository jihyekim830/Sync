import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthSessionMissingError } from '@supabase/supabase-js';

import { GET, POST } from '@/app/api/rooms/[roomId]/messages/route';
import {
  insertMessage,
  MESSAGE_PAGE_SIZE,
  selectMessagesByRoomId,
} from '@/entities/message/api/db-queries';
import { selectRoomMemberExistsByRoomIdAndUserId } from '@/entities/room-member/api/db-queries';
import { createServerClient } from '@/shared/lib/supabase/server';
import {
  AUTH_UNAUTHORIZED_ERROR,
  ERROR_CODES,
  INTERNAL_SERVER_ERROR,
  MESSAGE_CONTENT_INVALID_ERROR,
  MESSAGE_ID_CONFLICT_ERROR,
  MESSAGE_ID_INVALID_ERROR,
  ROOM_ID_INVALID_ERROR,
  ROOM_MEMBER_NOT_FOUND_ERROR,
} from '@/shared/model/error';

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

const mockSelectMessageById = vi.hoisted(() => vi.fn());

vi.mock('@/entities/message/api/db-queries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/entities/message/api/db-queries')>();
  return {
    ...actual,
    selectMessagesByRoomId: vi.fn(),
    insertMessage: vi.fn(),
    selectMessageById: mockSelectMessageById,
  };
});

vi.mock('@/entities/room-member/api/db-queries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/entities/room-member/api/db-queries')>();
  return {
    ...actual,
    selectRoomMemberExistsByRoomIdAndUserId: vi.fn(),
  };
});

const mockRoomId = 'd3b07384-d113-4956-a5cc-9c6001d8985c';
const mockUserId = 'e2c07384-d113-4956-a5cc-9c6001d8985d';
const mockMessageId = 'f1a07384-d113-4956-a5cc-9c6001d8985e';
const mockSupabaseUrl = 'https://project-ref.supabase.co';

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

function createDbErrorResult(error: { code?: string; message?: string; details?: string } = {}) {
  return {
    data: null,
    error: { code: '', message: '', details: '', ...error },
  };
}

function createMockMessage(overrides?: { id?: string; content?: string; type?: 'TEXT' | 'IMAGE' }) {
  return {
    id: mockMessageId,
    room_id: mockRoomId,
    user_id: mockUserId,
    content: '테스트 메시지',
    type: 'TEXT' as const,
    created_at: new Date('2026-07-22T00:00:00.000Z'),
    user: { id: mockUserId, nickname: '길동', profile_img: null },
    ...overrides,
  };
}

describe('GET /api/rooms/[roomId]/messages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: true,
      error: null,
    });
  });

  it('로그인 유저가 없으면 401을 반환해야 한다', async () => {
    mockUserSession(null);

    const response = await GET(new Request(`http://localhost/api/rooms/${mockRoomId}/messages`), {
      params: Promise.resolve({ roomId: mockRoomId }),
    });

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
    expect(selectRoomMemberExistsByRoomIdAndUserId).not.toHaveBeenCalled();
    expect(selectMessagesByRoomId).not.toHaveBeenCalled();
  });

  it('채팅방 비참여 오류 발생 시 403을 반환해야 한다', async () => {
    mockUserSession('user-id');
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: false,
      error: null,
    });

    const response = await GET(new Request(`http://localhost/api/rooms/${mockRoomId}/messages`), {
      params: Promise.resolve({ roomId: mockRoomId }),
    });

    expect(response.status).toBe(403);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.ROOM.MEMBER_NOT_FOUND);
  });

  it('조회된 데이터가 페이지 사이즈를 초과할 경우 해당 사이즈만큼만 반환하고 has_more=true를 반환해야 한다', async () => {
    mockUserSession('user-id');

    const mockMessages = Array.from({ length: MESSAGE_PAGE_SIZE + 1 }, (_, i) => ({
      id: `id-${i}`,
      room_id: mockRoomId,
      user_id: 'user-id',
      content: `message ${i}`,
      type: 'TEXT' as const,
      created_at: new Date(new Date('2026-07-01T00:00:00.000Z').getTime() + i * 1000),
      user: null,
    }));
    vi.mocked(selectMessagesByRoomId).mockResolvedValue({ data: mockMessages, error: null });

    const response = await GET(new Request(`http://localhost/api/rooms/${mockRoomId}/messages`), {
      params: Promise.resolve({ roomId: mockRoomId }),
    });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.has_more).toBe(true);
    expect(body.messages.length).toBe(MESSAGE_PAGE_SIZE);
  });

  it('조회된 데이터가 페이지 사이즈 이하일 경우 전체 데이터와 has_more=false를 반환해야 한다', async () => {
    mockUserSession('user-id');

    const testSize = Math.max(1, Math.floor(MESSAGE_PAGE_SIZE / 2));
    const mockMessages = Array.from({ length: testSize }, (_, i) => ({
      id: `id-${i}`,
      room_id: mockRoomId,
      user_id: 'user-id',
      content: `message ${i}`,
      type: 'TEXT' as const,
      created_at: new Date(new Date('2026-07-01T00:00:00.000Z').getTime() + i * 1000),
      user: null,
    }));
    vi.mocked(selectMessagesByRoomId).mockResolvedValue({ data: mockMessages, error: null });

    const response = await GET(new Request(`http://localhost/api/rooms/${mockRoomId}/messages`), {
      params: Promise.resolve({ roomId: mockRoomId }),
    });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.has_more).toBe(false);
    expect(body.messages.length).toBe(testSize);
  });

  it('기타 데이터베이스 에러 발생 시 500을 반환해야 한다', async () => {
    mockUserSession('user-id');
    vi.mocked(selectMessagesByRoomId).mockResolvedValue(
      createDbErrorResult({ code: 'PGRST_SOME_RAW_ERROR', details: 'connection timeout' }),
    );

    const response = await GET(new Request(`http://localhost/api/rooms/${mockRoomId}/messages`), {
      params: Promise.resolve({ roomId: mockRoomId }),
    });

    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.error).toEqual(INTERNAL_SERVER_ERROR);
  });
});

describe('POST /api/rooms/[roomId]/messages', () => {
  it('로그인 유저가 없으면 401을 반환한다', async () => {
    mockUserSession(null);

    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: '안녕하세요' }),
        headers: { 'Content-Type': 'application/json' },
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(401);
  });
});

describe('POST /api/rooms/[roomId]/messages 권한 검증', () => {
  beforeEach(() => {
    mockUserSession('user-id');
  });

  it('방 비참여자는 403을 반환한다', async () => {
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: false,
      error: null,
    });

    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: '안녕' }),
        headers: { 'Content-Type': 'application/json' },
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(403);
    const body = await response.json();
    expect(body.error).toEqual(ROOM_MEMBER_NOT_FOUND_ERROR);
  });

  it('방 참여 조회 DB 오류는 500을 반환한다', async () => {
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue(
      createDbErrorResult({ code: 'some-code', message: 'database unavailable' }),
    );

    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: '안녕' }),
        headers: { 'Content-Type': 'application/json' },
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: INTERNAL_SERVER_ERROR });
  });
});

describe('POST /api/rooms/[roomId]/messages 메시지 저장 성공 및 실패', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = mockSupabaseUrl;
    mockUserSession(mockUserId);
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: true,
      error: null,
    });
  });

  it('UUID 형식이 아닌 roomId는 DB 조회 없이 400을 반환해야 한다', async () => {
    const response = await POST(
      new Request('http://localhost/api/rooms/not-a-uuid/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: mockMessageId, type: 'TEXT', content: '테스트' }),
      }),
      { params: Promise.resolve({ roomId: 'not-a-uuid' }) },
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toEqual(ROOM_ID_INVALID_ERROR);
    expect(vi.mocked(selectRoomMemberExistsByRoomIdAndUserId)).not.toHaveBeenCalled();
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
    expect(body.error).toEqual(MESSAGE_CONTENT_INVALID_ERROR);
  });

  it('올바르지 않은 메시지 타입을 전달하면 400을 반환해야 한다', async () => {
    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: mockMessageId, type: 'FILE', content: '파일내용' }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toEqual(MESSAGE_CONTENT_INVALID_ERROR);
  });

  it('메시지 내용(content)이 비어있으면 400을 반환해야 한다', async () => {
    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: mockMessageId, type: 'TEXT', content: '   ' }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toEqual(MESSAGE_CONTENT_INVALID_ERROR);
  });

  it('2,000자를 초과한 TEXT는 저장하지 않고 400을 반환해야 한다', async () => {
    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: mockMessageId, type: 'TEXT', content: 'a'.repeat(2001) }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(400);
    expect(vi.mocked(insertMessage)).not.toHaveBeenCalled();
  });

  it('message id가 없으면 DB 저장 없이 400을 반환한다', async () => {
    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'TEXT', content: '테스트 메시지' }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toEqual(MESSAGE_ID_INVALID_ERROR);
  });

  it('다른 origin의 IMAGE URL은 저장하지 않고 400을 반환해야 한다', async () => {
    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: mockMessageId,
          type: 'IMAGE',
          content: 'https://example.com/image.png',
        }),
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
          id: mockMessageId,
          type: 'IMAGE',
          content: `${mockSupabaseUrl}/storage/v1/object/public/messages/${anotherRoomId}/image.png`,
        }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(400);
    expect(vi.mocked(insertMessage)).not.toHaveBeenCalled();
  });

  it('파일명이 없는 IMAGE URL은 저장하지 않고 400을 반환해야 한다', async () => {
    const imageUrl = `${mockSupabaseUrl}/storage/v1/object/public/messages/${mockRoomId}/`;
    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: mockMessageId, type: 'IMAGE', content: imageUrl }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(400);
    expect(vi.mocked(insertMessage)).not.toHaveBeenCalled();
  });

  it('encoded slash가 포함된 IMAGE URL은 저장하지 않고 400을 반환해야 한다', async () => {
    const imageUrl = `${mockSupabaseUrl}/storage/v1/object/public/messages/${mockRoomId}/..%2Fanother-room%2Fimage.png`;
    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: mockMessageId, type: 'IMAGE', content: imageUrl }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(400);
    expect(vi.mocked(insertMessage)).not.toHaveBeenCalled();
  });

  it('텍스트 메시지 전송 성공 시 201을 반환한다', async () => {
    vi.mocked(insertMessage).mockResolvedValue({ data: createMockMessage(), error: null });

    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: mockMessageId, type: 'TEXT', content: '테스트 메시지' }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(201);
  });

  it('content의 앞뒤 공백은 trim되어 저장된다', async () => {
    vi.mocked(insertMessage).mockResolvedValue({ data: createMockMessage(), error: null });

    await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: mockMessageId, type: 'TEXT', content: '  테스트 메시지  ' }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(insertMessage).toHaveBeenCalledWith(
      expect.objectContaining({ content: '테스트 메시지' }),
    );
  });

  it('IMAGE 타입 메시지 전송 성공 시 201을 반환한다', async () => {
    const imageContent = `${mockSupabaseUrl}/storage/v1/object/public/messages/${mockRoomId}/image.png`;
    vi.mocked(insertMessage).mockResolvedValue({
      data: createMockMessage({ content: imageContent, type: 'IMAGE' }),
      error: null,
    });

    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: mockMessageId, type: 'IMAGE', content: imageContent }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.type).toBe('IMAGE');
  });

  it('동일한 message id와 payload를 재전송하면 기존 메시지를 200으로 반환한다', async () => {
    const existingMessage = createMockMessage();
    vi.mocked(insertMessage).mockResolvedValue(
      createDbErrorResult({ code: ERROR_CODES.MESSAGE.ID_CONFLICT, message: 'duplicate key' }),
    );
    mockSelectMessageById.mockResolvedValue({ data: existingMessage, error: null });

    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: existingMessage.id,
          type: existingMessage.type,
          content: existingMessage.content,
        }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.id).toBe(existingMessage.id);
  });

  it('다른 payload로 이미 사용한 message id를 재사용하면 409를 반환한다', async () => {
    vi.mocked(insertMessage).mockResolvedValue(
      createDbErrorResult({ code: ERROR_CODES.MESSAGE.ID_CONFLICT, message: 'duplicate key' }),
    );
    mockSelectMessageById.mockResolvedValue({
      data: createMockMessage({ content: '기존 메시지' }),
      error: null,
    });

    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: mockMessageId, type: 'TEXT', content: '새 메시지' }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(409);
    const body = await response.json();
    expect(body.error).toEqual(MESSAGE_ID_CONFLICT_ERROR);
  });

  it('충돌은 발생했으나 현재 사용자/방 기준으로 기존 메시지를 찾을 수 없으면 409를 반환한다', async () => {
    vi.mocked(insertMessage).mockResolvedValue(
      createDbErrorResult({ code: ERROR_CODES.MESSAGE.ID_CONFLICT, message: 'duplicate key' }),
    );
    mockSelectMessageById.mockResolvedValue({ data: null, error: null });

    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: mockMessageId, type: 'TEXT', content: '새 메시지' }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: MESSAGE_ID_CONFLICT_ERROR });
  });

  it('DB 저장 에러 발생 시 500을 반환한다', async () => {
    vi.mocked(insertMessage).mockResolvedValue(
      createDbErrorResult({ code: 'DATABASE_ERROR', message: 'DB 에러' }),
    );

    const response = await POST(
      new Request(`http://localhost/api/rooms/${mockRoomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: mockMessageId, type: 'TEXT', content: '테스트' }),
      }),
      { params: Promise.resolve({ roomId: mockRoomId }) },
    );

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: INTERNAL_SERVER_ERROR });
  });
});
