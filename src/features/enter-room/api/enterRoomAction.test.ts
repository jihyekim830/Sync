import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthSessionMissingError } from '@supabase/supabase-js';

import { selectRoomByInviteCode } from '@/entities/room/api/db-queries';
import { createMockRawRoom, MOCK_ROOM_ID, MOCK_ROOM_INVITE_CODE } from '@/entities/room/model/mock';
import { type RoomEnterResult } from '@/entities/room/model/schema';
import { selectRoomMemberCount, upsertRoomMember } from '@/entities/room-member/api/db-queries';
import { MOCK_USER_ID } from '@/entities/user/model/mock';
import enterRoomAction from '@/features/enter-room/api/enterRoomAction';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';
import {
  AUTH_UNAUTHORIZED_ERROR,
  ERROR_CODES,
  INTERNAL_SERVER_ERROR,
  ROOM_COMPLETED_ERROR,
  ROOM_FULL_ERROR,
  ROOM_NOT_FOUND_ERROR,
} from '@/shared/model/error';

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

const { id, status, max_user } = createMockRawRoom();
const MOCK_ROOM = { id, status, max_user };

describe('enterRoomAction', () => {
  const mockState: ActionState<RoomEnterResult> = { status: 'idle', data: null, error: null };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createServerClient).mockResolvedValue({
      auth: {
        getUser: vi.fn(async () => ({
          data: { user: { id: MOCK_USER_ID } },
          error: null,
        })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
  });

  it('초대 코드가 비어 있으면 DB 작업 없이 에러를 반환해야 한다', async () => {
    const formData = new FormData();
    formData.set('inviteCode', '   ');

    const result = await enterRoomAction(mockState, formData);

    expect(result).toMatchObject({
      status: 'error',
      data: null,
      error: {
        code: ERROR_CODES.REQUEST.INPUT_INVALID,
      },
    });
    expect(selectRoomByInviteCode).not.toHaveBeenCalled();
  });

  it('로그인하지 않았으면 에러를 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValueOnce({
      auth: {
        getUser: vi.fn(async () => ({
          data: { user: null },
          error: new AuthSessionMissingError(),
        })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);

    const formData = new FormData();
    formData.set('inviteCode', MOCK_ROOM_INVITE_CODE);

    const result = await enterRoomAction(mockState, formData);

    expect(result).toEqual({
      status: 'error',
      data: null,
      error: AUTH_UNAUTHORIZED_ERROR,
    });
    expect(selectRoomByInviteCode).not.toHaveBeenCalled();
  });

  it('초대 코드로 방 조회에 실패하면 에러를 반환해야 한다', async () => {
    vi.mocked(selectRoomByInviteCode).mockResolvedValue({
      data: null,
      error: { message: 'DB connection error' },
    });

    const formData = new FormData();
    formData.set('inviteCode', 'SYNC-404');

    const result = await enterRoomAction(mockState, formData);

    expect(result).toEqual({
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    });
  });

  it('초대 코드에 해당하는 방이 없으면 에러를 반환해야 한다', async () => {
    vi.mocked(selectRoomByInviteCode).mockResolvedValue({
      data: null,
      error: null,
    });

    const formData = new FormData();
    formData.set('inviteCode', 'SYNC-404');

    const result = await enterRoomAction(mockState, formData);

    expect(selectRoomByInviteCode).toHaveBeenCalledWith('SYNC-404');
    expect(result).toEqual({
      status: 'error',
      data: null,
      error: ROOM_NOT_FOUND_ERROR,
    });
  });

  it('종료된 채팅방이면 입장을 차단해야 한다', async () => {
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

    expect(result).toEqual({
      status: 'error',
      data: null,
      error: ROOM_COMPLETED_ERROR,
    });
    expect(selectRoomMemberCount).not.toHaveBeenCalled();
  });

  it('채팅방 정원이 가득 차면 입장을 차단해야 한다', async () => {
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

    expect(result).toEqual({
      status: 'error',
      data: null,
      error: ROOM_FULL_ERROR,
    });
    expect(upsertRoomMember).not.toHaveBeenCalled();
  });

  it('방 인원수 조회에 실패하면 에러를 반환해야 한다', async () => {
    vi.mocked(selectRoomByInviteCode).mockResolvedValue({
      data: MOCK_ROOM,
      error: null,
    });
    vi.mocked(selectRoomMemberCount).mockResolvedValue({
      data: null,
      error: { message: 'DB query error' },
    });

    const formData = new FormData();
    formData.set('inviteCode', MOCK_ROOM_INVITE_CODE);

    const result = await enterRoomAction(mockState, formData);

    expect(result).toEqual({
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    });
    expect(upsertRoomMember).not.toHaveBeenCalled();
  });

  it('채팅방 입장에 성공하면 방 id를 반환해야 한다', async () => {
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
    formData.set('inviteCode', MOCK_ROOM_INVITE_CODE);

    const result = await enterRoomAction(mockState, formData);

    expect(upsertRoomMember).toHaveBeenCalledWith({
      room_id: MOCK_ROOM_ID,
      user_id: MOCK_USER_ID,
    });
    expect(result).toEqual({
      status: 'success',
      data: { id: MOCK_ROOM_ID },
      error: null,
    });
  });

  it('채팅방 입장에 실패하면 에러를 반환해야 한다', async () => {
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
    formData.set('inviteCode', MOCK_ROOM_INVITE_CODE);

    const result = await enterRoomAction(mockState, formData);

    expect(result).toEqual({
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    });
  });
});
