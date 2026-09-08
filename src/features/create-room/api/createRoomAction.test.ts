import { beforeEach, describe, expect, it, vi } from 'vitest';

import { insertRoom } from '@/entities/room/api/db-queries';
import { type RoomInsertResult } from '@/entities/room/model/schema';
import createRoomAction from '@/features/create-room/api/createRoomAction';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';

vi.mock('nanoid', () => ({
  nanoid: vi.fn(() => 'MOCK_NANOID_123'),
}));

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

vi.mock('@/entities/room/api/db-queries', () => ({
  insertRoom: vi.fn(),
}));

const MOCK_USER_ID = 'real-user-id';
const MOCK_ROOM_NAME = '새 채팅방';

const MOCK_CREATED_ROOM = {
  id: '12345678-1234-4321-abcd-123456789abc',
  invite_code: 'MOCK_NANOID_123',
};

describe('createRoomAction', () => {
  const mockState: ActionState<RoomInsertResult> = { status: 'idle', data: null };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('채팅방 이름이 비어 있으면 DB 작업 없이 에러를 반환해야 한다', async () => {
    const formData = new FormData();
    formData.set('roomName', '   ');

    const result = await createRoomAction(mockState, formData);

    expect(result).toMatchObject({
      status: 'error',
      data: null,
    });
    expect(result.message).toBeTruthy();
    expect(insertRoom).not.toHaveBeenCalled();
  });

  it('로그인 유저가 없으면 에러를 반환해야 한다', async () => {
    const mockSupabase = {
      auth: {
        getUser: vi.fn(async () => ({ data: { user: null }, error: null })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>;
    vi.mocked(createServerClient).mockResolvedValue(mockSupabase);

    const formData = new FormData();
    formData.set('roomName', MOCK_ROOM_NAME);

    const result = await createRoomAction(mockState, formData);

    expect(result).toMatchObject({
      status: 'error',
      data: null,
    });
    expect(result.message).toBeTruthy();
    expect(insertRoom).not.toHaveBeenCalled();
  });

  it('채팅방 생성에 성공하면 생성된 방 정보를 반환해야 한다', async () => {
    const mockSupabase = {
      auth: {
        getUser: vi.fn(async () => ({ data: { user: { id: MOCK_USER_ID } }, error: null })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>;
    vi.mocked(createServerClient).mockResolvedValue(mockSupabase);

    vi.mocked(insertRoom).mockResolvedValue({ data: MOCK_CREATED_ROOM, error: null });

    const formData = new FormData();
    formData.set('roomName', MOCK_ROOM_NAME);

    const result = await createRoomAction(mockState, formData);

    expect(insertRoom).toHaveBeenCalledWith({
      host_id: MOCK_USER_ID,
      invite_code: MOCK_CREATED_ROOM.invite_code,
      name: MOCK_ROOM_NAME,
    });

    expect(result).toEqual({
      status: 'success',
      data: {
        id: MOCK_CREATED_ROOM.id,
        inviteCode: MOCK_CREATED_ROOM.invite_code,
      },
    });
  });

  it('채팅방 생성에 실패하면 에러를 반환해야 한다', async () => {
    const mockSupabase = {
      auth: {
        getUser: vi.fn(async () => ({ data: { user: { id: MOCK_USER_ID } }, error: null })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>;
    vi.mocked(createServerClient).mockResolvedValue(mockSupabase);

    vi.mocked(insertRoom).mockResolvedValue({
      data: null,
      error: { message: 'DB insertion failed' },
    });

    const formData = new FormData();
    formData.set('roomName', MOCK_ROOM_NAME);

    const result = await createRoomAction(mockState, formData);

    expect(result).toMatchObject({
      status: 'error',
      data: null,
    });
    expect(result.message).toBeTruthy();
  });
});
