import { beforeEach, describe, expect, it, vi } from 'vitest';

import { selectRoomByInviteCode } from '@/entities/room/api/db-queries';
import { type RoomEnterResult } from '@/entities/room/model/schema';
import { selectRoomMemberCount, upsertRoomMember } from '@/entities/room-member/api/db-queries';
import enterRoomAction from '@/features/enter-room/api/enterRoomAction';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

vi.mock('@/entities/room/api/db-queries', () => ({
  selectRoomByInviteCode: vi.fn(),
}));

vi.mock('@/entities/room-member/api/db-queries', () => ({
  selectRoomMemberCount: vi.fn(),
  upsertRoomMember: vi.fn(),
}));

const MOCK_USER_ID = '22345678-1234-4321-abcd-123456789abc';
const MOCK_ROOM_ID = '12345678-1234-4321-abcd-123456789abc';
const VALID_INVITE_CODE = 'SYNC-ROOM';

const MOCK_ROOM = {
  id: MOCK_ROOM_ID,
  status: 'WAITING' as const,
  max_user: 15,
};

describe('enterRoomAction', () => {
  const mockState: ActionState<RoomEnterResult> = { status: 'idle', data: null };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('초대 코드가 비어 있으면 DB 작업 없이 에러를 반환해야 한다', async () => {
    const formData = new FormData();
    formData.set('inviteCode', '   ');

    const result = await enterRoomAction(mockState, formData);

    expect(result).toMatchObject({
      status: 'error',
      data: null,
    });
    expect(result.message).toBeTruthy();
    expect(selectRoomByInviteCode).not.toHaveBeenCalled();
  });

  it('로그인 유저가 없으면 에러를 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: null }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    const formData = new FormData();
    formData.set('inviteCode', VALID_INVITE_CODE);

    const result = await enterRoomAction(mockState, formData);

    expect(result).toMatchObject({
      status: 'error',
      data: null,
    });
    expect(result.message).toBeTruthy();
    expect(selectRoomByInviteCode).not.toHaveBeenCalled();
  });

  it('초대 코드에 해당하는 방이 없으면 유효하지 않은 초대 코드 오류를 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: {
        getUser: vi.fn(async () => ({
          data: { user: { id: MOCK_USER_ID } },
          error: null,
        })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomByInviteCode).mockResolvedValue({
      data: null,
      error: { code: 'PGRST116', message: 'No rows returned' },
    });
    const formData = new FormData();
    formData.set('inviteCode', 'SYNC-404');

    const result = await enterRoomAction(mockState, formData);

    expect(selectRoomByInviteCode).toHaveBeenCalledWith('SYNC-404');
    expect(result).toMatchObject({
      status: 'error',
      data: null,
    });
    expect(result.message).toBeTruthy();
  });

  it('종료된 채팅방이면 입장을 차단해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: {
        getUser: vi.fn(async () => ({
          data: { user: { id: MOCK_USER_ID } },
          error: null,
        })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomByInviteCode).mockResolvedValue({
      data: {
        ...MOCK_ROOM,
        status: 'COMPLETED',
      },
      error: null,
    });
    const formData = new FormData();
    formData.set('inviteCode', 'SYNC-END');

    const result = await enterRoomAction(mockState, formData);

    expect(result).toMatchObject({
      status: 'error',
      data: null,
    });
    expect(result.message).toBeTruthy();
    expect(selectRoomMemberCount).not.toHaveBeenCalled();
  });

  it('채팅방 정원이 가득 차면 입장을 차단해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: {
        getUser: vi.fn(async () => ({
          data: { user: { id: MOCK_USER_ID } },
          error: null,
        })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomByInviteCode).mockResolvedValue({
      data: MOCK_ROOM,
      error: null,
    });
    vi.mocked(selectRoomMemberCount).mockResolvedValue({
      data: { count: MOCK_ROOM.max_user },
      error: null,
    });
    const formData = new FormData();
    formData.set('inviteCode', 'SYNC-FULL');

    const result = await enterRoomAction(mockState, formData);

    expect(result).toMatchObject({
      status: 'error',
      data: null,
    });
    expect(result.message).toBeTruthy();
    expect(upsertRoomMember).not.toHaveBeenCalled();
  });

  it('방 인원수 조회에 실패하면 에러를 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: MOCK_USER_ID } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomByInviteCode).mockResolvedValue({
      data: MOCK_ROOM,
      error: null,
    });
    vi.mocked(selectRoomMemberCount).mockResolvedValue({
      data: null,
      error: { message: 'DB query error' },
    });

    const formData = new FormData();
    formData.set('inviteCode', VALID_INVITE_CODE);

    const result = await enterRoomAction(mockState, formData);

    expect(result).toMatchObject({
      status: 'error',
      data: null,
    });
    expect(result.message).toBeTruthy();
    expect(upsertRoomMember).not.toHaveBeenCalled();
  });

  it('채팅방 입장에 성공하면 방 id를 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: {
        getUser: vi.fn(async () => ({
          data: { user: { id: MOCK_USER_ID } },
          error: null,
        })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomByInviteCode).mockResolvedValue({
      data: MOCK_ROOM,
      error: null,
    });
    vi.mocked(selectRoomMemberCount).mockResolvedValue({ data: { count: 3 }, error: null });
    vi.mocked(upsertRoomMember).mockResolvedValue({
      data: {
        room_id: MOCK_ROOM_ID,
        user_id: MOCK_USER_ID,
      },
      error: null,
    });
    const formData = new FormData();
    formData.set('inviteCode', VALID_INVITE_CODE);

    const result = await enterRoomAction(mockState, formData);

    expect(upsertRoomMember).toHaveBeenCalledWith({
      room_id: MOCK_ROOM_ID,
      user_id: MOCK_USER_ID,
    });
    expect(result).toEqual({
      status: 'success',
      data: { id: MOCK_ROOM_ID },
    });
  });

  it('채팅방 입장에 실패하면 에러를 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: {
        getUser: vi.fn(async () => ({
          data: { user: { id: MOCK_USER_ID } },
          error: null,
        })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomByInviteCode).mockResolvedValue({
      data: MOCK_ROOM,
      error: null,
    });
    vi.mocked(selectRoomMemberCount).mockResolvedValue({ data: { count: 3 }, error: null });

    vi.mocked(upsertRoomMember).mockResolvedValue({
      data: null,
      error: { message: 'DB join failed' },
    });

    const formData = new FormData();
    formData.set('inviteCode', VALID_INVITE_CODE);

    const result = await enterRoomAction(mockState, formData);

    expect(result).toMatchObject({
      status: 'error',
      data: null,
    });
    expect(result.message).toBeTruthy();
  });
});
