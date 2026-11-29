import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthSessionMissingError } from '@supabase/supabase-js';

import { POST } from '@/app/api/rooms/[roomId]/images/route';
import { selectRoomMemberExistsByRoomIdAndUserId } from '@/entities/room-member/api/db-queries';
import { createServerClient } from '@/shared/lib/supabase/server';
import {
  AUTH_UNAUTHORIZED_ERROR,
  ERROR_CODES,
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
  };
});

describe('POST /api/rooms/[roomId]/images', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('로그인 유저가 없으면 401을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: {
        getUser: vi.fn(async () => ({
          data: { user: null },
          error: new AuthSessionMissingError(),
        })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);

    const response = await POST(
      new Request('http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/images', {
        method: 'POST',
      }),
      {
        params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }),
      },
    );

    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error).toEqual(AUTH_UNAUTHORIZED_ERROR);
  });

  it('UUID 형식이 아닌 roomId는 DB 조회 없이 공통 Room error와 400을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: true,
      error: null,
    });

    const response = await POST(
      new Request('http://localhost/api/rooms/not-a-uuid/images', { method: 'POST' }),
      { params: Promise.resolve({ roomId: 'not-a-uuid' }) },
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toEqual(ROOM_ID_INVALID_ERROR);
    expect(selectRoomMemberExistsByRoomIdAndUserId).not.toHaveBeenCalled();
  });

  it('방 멤버십 조회가 실패하면 500을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: null,
      error: { message: 'membership lookup failed' },
    } as Awaited<ReturnType<typeof selectRoomMemberExistsByRoomIdAndUserId>>);

    const response = await POST(
      new Request('http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/images', {
        method: 'POST',
      }),
      { params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }) },
    );

    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.error).toEqual(INTERNAL_SERVER_ERROR);
  });

  it('방 멤버가 아니면 403을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: false,
      error: null,
    });

    const response = await POST(
      new Request('http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/images', {
        method: 'POST',
      }),
      {
        params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }),
      },
    );

    expect(response.status).toBe(403);
    const body = await response.json();
    expect(body.error).toEqual(ROOM_MEMBER_NOT_FOUND_ERROR);
  });

  it('image 필드가 텍스트이면 400을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: true,
      error: null,
    });

    const formData = new FormData();
    formData.set('image', 'this is text not a file');

    const req = new Request(
      'http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/images',
      { method: 'POST' },
    );
    req.formData = async () => formData;

    const response = await POST(req, {
      params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }),
    });

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.MESSAGE.IMAGE_INVALID);
  });

  it('image 필드가 없으면 400을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: true,
      error: null,
    });

    const formData = new FormData();
    const req = new Request(
      'http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/images',
      { method: 'POST' },
    );
    req.formData = async () => formData;

    const response = await POST(req, {
      params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }),
    });

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.MESSAGE.IMAGE_INVALID);
  });

  it('빈 이미지 파일이면 400을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: true,
      error: null,
    });

    const formData = new FormData();
    formData.set('image', new File([], 'empty.png', { type: 'image/png' }));
    const req = new Request(
      'http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/images',
      { method: 'POST' },
    );
    req.formData = async () => formData;

    const response = await POST(req, {
      params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }),
    });

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.MESSAGE.IMAGE_INVALID);
  });

  it('지원하지 않는 이미지 형식이면 400을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: true,
      error: null,
    });

    const file = new File(['dummy content'], 'test.bmp', { type: 'image/bmp' });
    const formData = new FormData();
    formData.set('image', file);

    const req = new Request(
      'http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/images',
      { method: 'POST' },
    );
    req.formData = async () => formData;

    const response = await POST(req, {
      params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }),
    });

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.MESSAGE.IMAGE_INVALID);
  });

  it('성공 시 201과 imageUrl을 반환해야 한다', async () => {
    const upload = vi.fn().mockResolvedValue({ error: null });
    const getPublicUrl = vi.fn(() => ({
      data: {
        publicUrl: 'https://example.com/messages/d3b07384-d113-4956-a5cc-9c6001d8985c/test.png',
      },
    }));
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
      storage: {
        from: vi.fn(() => ({ upload, getPublicUrl })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: true,
      error: null,
    });

    const file = new File(['dummy content'], 'test.png', { type: 'image/png' });
    const formData = new FormData();
    formData.set('image', file);

    const req = new Request(
      'http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/images',
      { method: 'POST' },
    );
    req.formData = async () => formData;

    const response = await POST(req, {
      params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }),
    });

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.image_url).toBe(
      'https://example.com/messages/d3b07384-d113-4956-a5cc-9c6001d8985c/test.png',
    );
    expect(body.storage_path).toMatch(
      /^d3b07384-d113-4956-a5cc-9c6001d8985c\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.png$/i,
    );
    expect(upload).toHaveBeenCalledWith(body.storage_path, file, { contentType: 'image/png' });
    expect(getPublicUrl).toHaveBeenCalledWith(body.storage_path);
  });

  it('이미지 업로드 실패 시 500을 반환해야 한다', async () => {
    const upload = vi.fn().mockResolvedValue({ error: { message: 'upload failed' } });
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
      storage: {
        from: vi.fn(() => ({ upload })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: true,
      error: null,
    });

    const file = new File(['dummy content'], 'test.png', { type: 'image/png' });
    const formData = new FormData();
    formData.set('image', file);

    const req = new Request(
      'http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/images',
      { method: 'POST' },
    );
    req.formData = async () => formData;

    const response = await POST(req, {
      params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }),
    });

    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.error).toEqual(INTERNAL_SERVER_ERROR);
    expect(upload).toHaveBeenCalledOnce();
  });

  it('이미지 크기가 5MB를 초과하면 400을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: true,
      error: null,
    });

    const largeFile = new File([new Uint8Array(6 * 1024 * 1024)], 'large.png', {
      type: 'image/png',
    });
    const formData = new FormData();
    formData.set('image', largeFile);

    const req = new Request(
      'http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/images',
      { method: 'POST' },
    );
    req.formData = async () => formData;

    const response = await POST(req, {
      params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }),
    });

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.MESSAGE.IMAGE_INVALID);
  });

  it('formData 파싱이 실패하면 400을 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomMemberExistsByRoomIdAndUserId).mockResolvedValue({
      data: true,
      error: null,
    });

    const req = new Request(
      'http://localhost/api/rooms/d3b07384-d113-4956-a5cc-9c6001d8985c/images',
      { method: 'POST' },
    );
    req.formData = async () => {
      throw new Error('formData parse error');
    };

    const response = await POST(req, {
      params: Promise.resolve({ roomId: 'd3b07384-d113-4956-a5cc-9c6001d8985c' }),
    });

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe(ERROR_CODES.MESSAGE.IMAGE_INVALID);
  });
});
