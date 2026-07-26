import { beforeEach, describe, expect, it, vi } from 'vitest';

import { POST } from '@/app/api/rooms/[roomId]/images/route';
import { selectRoomMemberExists } from '@/entities/room-member/api/db-queries';
import { createServerClient } from '@/shared/lib/supabase/server';
import {
  AUTH_UNAUTHORIZED_ERROR,
  ERROR_CODES,
  ROOM_MEMBER_NOT_FOUND_ERROR,
} from '@/shared/model/error';

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

vi.mock('@/entities/room-member/api/db-queries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/entities/room-member/api/db-queries')>();
  return {
    ...actual,
    selectRoomMemberExists: vi.fn(),
  };
});

describe('POST /api/rooms/[roomId]/images', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('로그인 유저가 없으면 401을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: null }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);

    const response = await POST(
      new Request('http://localhost/api/rooms/room-id/images', { method: 'POST' }),
      {
        params: Promise.resolve({ roomId: 'room-id' }),
      },
    );

    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error).toEqual(AUTH_UNAUTHORIZED_ERROR);
  });

  it('방 멤버가 아니면 403을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExists).mockResolvedValue({ data: false, error: null });

    const response = await POST(
      new Request('http://localhost/api/rooms/room-id/images', { method: 'POST' }),
      {
        params: Promise.resolve({ roomId: 'room-id' }),
      },
    );

    expect(response.status).toBe(403);
    const body = await response.json();
    expect(body.error).toEqual(ROOM_MEMBER_NOT_FOUND_ERROR);
  });

  it('이미지 파일이 없거나 텍스트 형식이면 400을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExists).mockResolvedValue({ data: true, error: null });

    const formData = new FormData();
    formData.set('image', 'this is text not a file');

    const req = new Request('http://localhost/api/rooms/room-id/images', { method: 'POST' });
    req.formData = async () => formData;

    const response = await POST(req, { params: Promise.resolve({ roomId: 'room-id' }) });

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.SYSTEM.INVALID_INPUT);
  });

  it('지원하지 않는 이미지 형식이면 400을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExists).mockResolvedValue({ data: true, error: null });

    const file = new File(['dummy content'], 'test.bmp', { type: 'image/bmp' });
    const formData = new FormData();
    formData.set('image', file);

    const req = new Request('http://localhost/api/rooms/room-id/images', { method: 'POST' });
    req.formData = async () => formData;

    const response = await POST(req, { params: Promise.resolve({ roomId: 'room-id' }) });

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.SYSTEM.INVALID_INPUT);
  });

  it('성공 시 201과 imageUrl을 반환해야 한다', async () => {
    const upload = vi.fn().mockResolvedValue({ error: null });
    const getPublicUrl = vi.fn(() => ({
      data: { publicUrl: 'https://example.com/messages/room-id/test.png' },
    }));
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
      storage: {
        from: vi.fn(() => ({ upload, getPublicUrl })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExists).mockResolvedValue({ data: true, error: null });

    const file = new File(['dummy content'], 'test.png', { type: 'image/png' });
    const formData = new FormData();
    formData.set('image', file);

    const req = new Request('http://localhost/api/rooms/room-id/images', { method: 'POST' });
    req.formData = async () => formData;

    const response = await POST(req, { params: Promise.resolve({ roomId: 'room-id' }) });

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.imageUrl).toBe('https://example.com/messages/room-id/test.png');
    expect(upload).toHaveBeenCalledOnce();
    expect(getPublicUrl).toHaveBeenCalledOnce();
  });

  it('이미지 업로드 실패 시 500을 반환해야 한다', async () => {
    const upload = vi.fn().mockResolvedValue({ error: { message: 'upload failed' } });
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
      storage: {
        from: vi.fn(() => ({ upload })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExists).mockResolvedValue({ data: true, error: null });

    const file = new File(['dummy content'], 'test.png', { type: 'image/png' });
    const formData = new FormData();
    formData.set('image', file);

    const req = new Request('http://localhost/api/rooms/room-id/images', { method: 'POST' });
    req.formData = async () => formData;

    const response = await POST(req, { params: Promise.resolve({ roomId: 'room-id' }) });

    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.SYSTEM.DATABASE_ERROR);
    expect(upload).toHaveBeenCalledOnce();
  });

  it('이미지 크기가 5MB를 초과하면 400을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExists).mockResolvedValue({ data: true, error: null });

    const largeFile = new File([new Uint8Array(6 * 1024 * 1024)], 'large.png', {
      type: 'image/png',
    });
    const formData = new FormData();
    formData.set('image', largeFile);

    const req = new Request('http://localhost/api/rooms/room-id/images', { method: 'POST' });
    req.formData = async () => formData;

    const response = await POST(req, { params: Promise.resolve({ roomId: 'room-id' }) });

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.SYSTEM.INVALID_INPUT);
  });

  it('formData 파싱이 실패하면 400을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExists).mockResolvedValue({ data: true, error: null });

    const req = new Request('http://localhost/api/rooms/room-id/images', { method: 'POST' });
    req.formData = async () => {
      throw new Error('formData parse error');
    };

    const response = await POST(req, { params: Promise.resolve({ roomId: 'room-id' }) });

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.SYSTEM.INVALID_INPUT);
  });
});
