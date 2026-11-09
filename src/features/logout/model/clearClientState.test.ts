import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MOCK_ROOM_ID } from '@/entities/room-member/model/mock';
import { useRoomMemberChannelStore } from '@/entities/room-member/model/store';
import { createMockUser } from '@/entities/user/model/mock';
import { useUserStore } from '@/entities/user/model/store';
import clearClientState from '@/features/logout/model/clearClientState';

const mockQueryClientClear = vi.fn();
vi.mock('@/shared/lib/tanstack-query/client', () => ({
  getQueryClient: () => ({
    clear: mockQueryClientClear,
  }),
}));

const MOCK_USER = createMockUser();

describe('clearClientState', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useUserStore.setState({ user: MOCK_USER });
    useRoomMemberChannelStore.setState({
      roomId: MOCK_ROOM_ID,
      channelStatus: 'CONNECTED',
      refCount: 1,
    });
  });

  it('유저 스토어의 유저 정보를 초기화해야 한다', () => {
    expect(useUserStore.getState().user).toEqual(MOCK_USER);

    clearClientState();

    expect(useUserStore.getState().user).toBeNull();
  });

  it('클라이언트 데이터 캐시를 초기화해야 한다', () => {
    clearClientState();

    expect(mockQueryClientClear).toHaveBeenCalledTimes(1);
  });

  it('채팅방 멤버 채널 스토어를 초기화해야 한다', () => {
    expect(useRoomMemberChannelStore.getState().roomId).toBe(MOCK_ROOM_ID);

    clearClientState();

    const channelState = useRoomMemberChannelStore.getState();
    expect(channelState.roomId).toBeNull();
    expect(channelState.channelStatus).toBe('IDLE');
    expect(channelState.refCount).toBe(0);
  });
});
