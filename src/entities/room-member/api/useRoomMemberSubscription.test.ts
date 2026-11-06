import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type QueryClient } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';

import { roomMemberKeys } from '@/entities/room-member/api/query-keys';
import useRoomMemberSubscription from '@/entities/room-member/api/useRoomMemberSubscription';
import {
  MOCK_ROOM_ID,
  MOCK_ROOM_MEMBER_NICKNAME,
  MOCK_ROOM_MEMBER_USER_ID,
} from '@/entities/room-member/model/mock';
import {
  type RoomMemberChannelStatus,
  type RoomMemberPresenceState,
  type RoomMemberPresenceUser,
} from '@/entities/room-member/model/types';
import { createQueryWrapper, createTestQueryClient } from '@/shared/lib/test-utils';

const { mockSubscribe, mockUnsubscribe, testStore } = await vi.hoisted(async () => {
  const { create } = await import('zustand');
  const mockSubscribe = vi.fn();
  const mockUnsubscribe = vi.fn();

  const testStore = create<{
    channelStatus: RoomMemberChannelStatus;
    onlineMembers: RoomMemberPresenceState;
    subscribe: typeof mockSubscribe;
    unsubscribe: typeof mockUnsubscribe;
  }>()(() => ({
    channelStatus: 'IDLE',
    onlineMembers: {},
    subscribe: mockSubscribe,
    unsubscribe: mockUnsubscribe,
  }));

  return { mockSubscribe, mockUnsubscribe, testStore };
});

vi.mock('@/entities/room-member/model/store', () => ({
  useRoomMemberChannelStore: testStore,
}));

describe('useRoomMemberSubscription', () => {
  let queryClient: QueryClient;

  const mockUser: RoomMemberPresenceUser = {
    id: MOCK_ROOM_MEMBER_USER_ID,
    nickname: MOCK_ROOM_MEMBER_NICKNAME,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = createTestQueryClient();
    testStore.setState({
      channelStatus: 'IDLE',
      onlineMembers: {},
    });
  });

  describe('채널 라이프사이클', () => {
    it('유저 정보가 있으면 채널을 구독한다', () => {
      renderHook(() => useRoomMemberSubscription({ roomId: MOCK_ROOM_ID, user: mockUser }), {
        wrapper: createQueryWrapper(queryClient),
      });

      expect(mockSubscribe).toHaveBeenCalledWith(MOCK_ROOM_ID, mockUser);
    });

    it('언마운트 시 채널을 구독 해제한다', () => {
      const { unmount } = renderHook(
        () => useRoomMemberSubscription({ roomId: MOCK_ROOM_ID, user: mockUser }),
        { wrapper: createQueryWrapper(queryClient) },
      );

      unmount();

      expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
    });
  });

  describe('연결 상태 관리', () => {
    it('에러 발생 시 참여자 목록 캐시를 무효화한다', () => {
      const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

      renderHook(() => useRoomMemberSubscription({ roomId: MOCK_ROOM_ID, user: mockUser }), {
        wrapper: createQueryWrapper(queryClient),
      });

      act(() => {
        testStore.setState({ channelStatus: 'ERROR' });
      });

      expect(invalidateQueriesSpy).toHaveBeenCalledWith({
        queryKey: roomMemberKeys.list(MOCK_ROOM_ID),
      });
    });
  });
});
