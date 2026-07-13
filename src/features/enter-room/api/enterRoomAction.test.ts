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

describe('enterRoomAction', () => {
  const mockState: ActionState<RoomEnterResult> = { status: 'idle', data: null };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('초대 코드가 비어 있으면 DB 작업 없이 검증 오류를 반환해야 한다', async () => {
    const formData = new FormData();
    formData.set('inviteCode', '   ');

    const result = await enterRoomAction(mockState, formData);

    expect(result).toEqual({
      status: 'error',
      data: null,
      message: '초대 코드를 입력해 주세요.',
    });
    expect(selectRoomByInviteCode).not.toHaveBeenCalled();
  });

  it('로그인 유저가 없으면 에러를 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: null }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    const formData = new FormData();
    formData.set('inviteCode', 'SYNC-1234');

    const result = await enterRoomAction(mockState, formData);

    expect(result).toEqual({
      status: 'error',
      data: null,
      message: '로그인 후 채팅방에 입장할 수 있습니다.',
    });
    expect(selectRoomByInviteCode).not.toHaveBeenCalled();
  });

  it('초대 코드에 해당하는 방이 없으면 유효하지 않은 초대 코드 오류를 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: {
        getUser: vi.fn(async () => ({
          data: { user: { id: '22345678-1234-4321-abcd-123456789abc' } },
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
    expect(result).toEqual({
      status: 'error',
      data: null,
      message: '유효하지 않은 초대 코드입니다.',
    });
  });

  it('종료된 채팅방이면 입장을 차단해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: {
        getUser: vi.fn(async () => ({
          data: { user: { id: '22345678-1234-4321-abcd-123456789abc' } },
          error: null,
        })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomByInviteCode).mockResolvedValue({
      data: {
        id: '12345678-1234-4321-abcd-123456789abc',
        status: 'COMPLETED',
        max_user: 15,
      },
      error: null,
    });
    const formData = new FormData();
    formData.set('inviteCode', 'SYNC-END');

    const result = await enterRoomAction(mockState, formData);

    expect(result).toEqual({
      status: 'error',
      data: null,
      message: '종료된 채팅방입니다.',
    });
    expect(selectRoomMemberCount).not.toHaveBeenCalled();
  });

  it('채팅방 정원이 가득 차면 입장을 차단해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: {
        getUser: vi.fn(async () => ({
          data: { user: { id: '22345678-1234-4321-abcd-123456789abc' } },
          error: null,
        })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomByInviteCode).mockResolvedValue({
      data: {
        id: '12345678-1234-4321-abcd-123456789abc',
        status: 'WAITING',
        max_user: 15,
      },
      error: null,
    });
    vi.mocked(selectRoomMemberCount).mockResolvedValue({ data: { count: 15 }, error: null });
    const formData = new FormData();
    formData.set('inviteCode', 'SYNC-FULL');

    const result = await enterRoomAction(mockState, formData);

    expect(result).toEqual({
      status: 'error',
      data: null,
      message: '채팅방 정원이 가득 찼습니다.',
    });
    expect(upsertRoomMember).not.toHaveBeenCalled();
  });

  it('인원수 집계 데이터가 스키마 규격과 맞지 않아 파싱에 실패하면 실패 에러를 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-id' } }, error: null })) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomByInviteCode).mockResolvedValue({
      data: { id: 'room-id', status: 'WAITING', max_user: 15 },
      error: null,
    });

    vi.mocked(selectRoomMemberCount).mockResolvedValue({
      data: { count: 'string-is-invalid' as unknown as number },
      error: null,
    });

    const formData = new FormData();
    formData.set('inviteCode', 'SYNC-BUG');

    const result = await enterRoomAction(mockState, formData);

    expect(result).toEqual({
      status: 'error',
      data: null,
      message: '채팅방 참여 인원 확인에 실패했습니다. 잠시 후 다시 시도해 주세요.',
    });
  });

  it('참여 정보 등록에 성공하면 id를 반환해야 한다', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: {
        getUser: vi.fn(async () => ({
          data: { user: { id: '22345678-1234-4321-abcd-123456789abc' } },
          error: null,
        })),
      },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
    vi.mocked(selectRoomByInviteCode).mockResolvedValue({
      data: {
        id: '12345678-1234-4321-abcd-123456789abc',
        status: 'WAITING',
        max_user: 15,
      },
      error: null,
    });
    vi.mocked(selectRoomMemberCount).mockResolvedValue({ data: { count: 3 }, error: null });
    vi.mocked(upsertRoomMember).mockResolvedValue({
      data: {
        room_id: '12345678-1234-4321-abcd-123456789abc',
        user_id: '22345678-1234-4321-abcd-123456789abc',
      },
      error: null,
    });
    const formData = new FormData();
    formData.set('inviteCode', ' SYNC-ROOM ');

    const result = await enterRoomAction(mockState, formData);

    expect(upsertRoomMember).toHaveBeenCalledWith({
      room_id: '12345678-1234-4321-abcd-123456789abc',
      user_id: '22345678-1234-4321-abcd-123456789abc',
    });
    expect(result).toEqual({
      status: 'success',
      data: { id: '12345678-1234-4321-abcd-123456789abc' },
    });
  });
});
