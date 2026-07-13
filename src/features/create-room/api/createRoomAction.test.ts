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

describe('createRoomAction', () => {
  const mockState: ActionState<RoomInsertResult> = { status: 'idle', data: null };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('채팅방 이름이 비어 있으면 DB 작업 없이 검증 오류를 반환해야 한다', async () => {
    const formData = new FormData();
    formData.set('roomName', '   ');

    const result = await createRoomAction(mockState, formData);

    expect(result).toEqual({
      status: 'error',
      data: null,
      message: '채팅방 이름을 입력해 주세요.',
    });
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
    formData.set('roomName', '새 채팅방');

    const result = await createRoomAction(mockState, formData);

    expect(result).toEqual({
      status: 'error',
      data: null,
      message: '로그인 후 채팅방을 생성할 수 있습니다.',
    });
    expect(insertRoom).not.toHaveBeenCalled();
  });

  it('성공 시 status와 파싱된 방 데이터를 반환해야 한다', async () => {
    const mockSupabase = {
      auth: {
        getUser: vi.fn(async () => ({ data: { user: { id: 'real-user-id' } }, error: null })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>;
    vi.mocked(createServerClient).mockResolvedValue(mockSupabase);

    const mockCreatedRoom = {
      id: '12345678-1234-4321-abcd-123456789abc',
      invite_code: 'MOCK_NANOID_123',
    };
    vi.mocked(insertRoom).mockResolvedValue({ data: mockCreatedRoom, error: null });

    const formData = new FormData();
    formData.set('roomName', '새 채팅방');

    const result = await createRoomAction(mockState, formData);

    expect(insertRoom).toHaveBeenCalledWith({
      host_id: 'real-user-id',
      invite_code: 'MOCK_NANOID_123',
      name: '새 채팅방',
    });

    expect(result).toEqual({
      status: 'success',
      data: {
        id: '12345678-1234-4321-abcd-123456789abc',
        inviteCode: 'MOCK_NANOID_123',
      },
    });
  });
});
