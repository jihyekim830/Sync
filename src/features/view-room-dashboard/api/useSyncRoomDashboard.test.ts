import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type QueryClient } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';

import { roomKeys } from '@/entities/room/api/query-keys';
import { roomMemberKeys } from '@/entities/room-member/api/query-keys';
import {
  createMockRoomMemberPresencePayload,
  createMockRoomMemberWithUser,
  MOCK_ANOTHER_ROOM_MEMBER_NICKNAME,
  MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
  MOCK_ROOM_ID,
  MOCK_ROOM_MEMBER_NICKNAME,
  MOCK_ROOM_MEMBER_USER_ID,
} from '@/entities/room-member/model/mock';
import {
  type RoomMemberChannelStatus,
  type RoomMemberPresenceState,
  type RoomMemberPresenceUser,
} from '@/entities/room-member/model/types';
import useRoomMemberCacheActions from '@/entities/room-member/model/useRoomMemberCacheActions';
import useSyncRoomDashboard from '@/features/view-room-dashboard/api/useSyncRoomDashboard';
import { createQueryWrapper, createTestQueryClient } from '@/shared/lib/test-utils';
import { toast } from '@/shared/ui/Toast';

const { mockRemoveMember, mockSubscribe, mockUnsubscribe, testStore } = await vi.hoisted(
  async () => {
    const { create } = await import('zustand');
    const mockRemoveMember = vi.fn();
    const mockSubscribe = vi.fn();
    const mockUnsubscribe = vi.fn();

    const testStore = create<{
      channelStatus: RoomMemberChannelStatus;
      onlineMembers: RoomMemberPresenceState;
      isInitialSyncDone: boolean;
      subscribe: typeof mockSubscribe;
      unsubscribe: typeof mockUnsubscribe;
    }>()(() => ({
      channelStatus: 'IDLE',
      onlineMembers: {},
      isInitialSyncDone: false,
      subscribe: mockSubscribe,
      unsubscribe: mockUnsubscribe,
    }));

    return { mockRemoveMember, mockSubscribe, mockUnsubscribe, testStore };
  },
);

vi.mock('@/entities/room-member/model/store', () => ({
  useRoomMemberChannelStore: testStore,
}));

vi.mock('@/entities/room-member/model/useRoomMemberCacheActions', () => ({
  default: vi.fn(() => ({ removeMember: mockRemoveMember })),
}));

vi.mock('@/shared/ui/Toast', () => ({
  toast: {
    info: vi.fn(),
  },
}));

describe('useSyncRoomDashboard', () => {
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
      isInitialSyncDone: false,
    });
  });

  describe('채널 라이프사이클', () => {
    it('유저 정보가 있으면 채널을 구독한다', () => {
      renderHook(() => useSyncRoomDashboard({ roomId: MOCK_ROOM_ID, user: mockUser }), {
        wrapper: createQueryWrapper(queryClient),
      });

      expect(useRoomMemberCacheActions).toHaveBeenCalledWith({ roomId: MOCK_ROOM_ID });
      expect(mockSubscribe).toHaveBeenCalledWith(MOCK_ROOM_ID, mockUser, {
        onMemberLeft: expect.any(Function),
      });
    });

    it('언마운트 시 채널을 구독 해제한다', () => {
      const { unmount } = renderHook(
        () => useSyncRoomDashboard({ roomId: MOCK_ROOM_ID, user: mockUser }),
        { wrapper: createQueryWrapper(queryClient) },
      );

      unmount();

      expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
    });
  });

  describe('연결 상태 관리', () => {
    it('에러 발생 시 참여자 목록 및 방 정보 캐시를 무효화한다', () => {
      const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

      renderHook(() => useSyncRoomDashboard({ roomId: MOCK_ROOM_ID, user: mockUser }), {
        wrapper: createQueryWrapper(queryClient),
      });

      act(() => {
        testStore.setState({ channelStatus: 'ERROR' });
      });

      expect(invalidateQueriesSpy).toHaveBeenCalledWith({
        queryKey: roomMemberKeys.list(MOCK_ROOM_ID),
      });
      expect(invalidateQueriesSpy).toHaveBeenCalledWith({
        queryKey: roomKeys.detail(MOCK_ROOM_ID),
      });
    });
  });

  describe('접속 알림 관리', () => {
    it('온라인 멤버 목록에 새로운 참여자가 추가되면 접속 알림을 노출한다', () => {
      renderHook(() => useSyncRoomDashboard({ roomId: MOCK_ROOM_ID, user: mockUser }), {
        wrapper: createQueryWrapper(queryClient),
      });

      act(() => {
        testStore.setState({
          channelStatus: 'CONNECTED',
          isInitialSyncDone: true,
          onlineMembers: {
            [mockUser.id]: createMockRoomMemberPresencePayload(),
          },
        });
      });

      act(() => {
        testStore.setState({
          onlineMembers: {
            [mockUser.id]: createMockRoomMemberPresencePayload(),
            [MOCK_ANOTHER_ROOM_MEMBER_USER_ID]: createMockRoomMemberPresencePayload({
              userId: MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
              nickname: MOCK_ANOTHER_ROOM_MEMBER_NICKNAME,
            }),
          },
        });
      });

      expect(toast.info).toHaveBeenCalledTimes(1);
      expect(toast.info).toHaveBeenCalledWith(
        `${MOCK_ANOTHER_ROOM_MEMBER_NICKNAME}님이 접속했습니다.`,
      );
    });

    it('온라인 멤버 목록에 본인이 추가되면 접속 알림을 노출하지 않는다', () => {
      renderHook(() => useSyncRoomDashboard({ roomId: MOCK_ROOM_ID, user: mockUser }), {
        wrapper: createQueryWrapper(queryClient),
      });

      act(() => {
        testStore.setState({
          channelStatus: 'CONNECTED',
          isInitialSyncDone: true,
          onlineMembers: {
            [mockUser.id]: createMockRoomMemberPresencePayload(),
          },
        });
      });

      expect(toast.info).not.toHaveBeenCalled();
    });

    it('최초 접속 시 기존 온라인 멤버들에 대한 접속 알림은 노출하지 않는다', () => {
      renderHook(() => useSyncRoomDashboard({ roomId: MOCK_ROOM_ID, user: mockUser }), {
        wrapper: createQueryWrapper(queryClient),
      });

      act(() => {
        testStore.setState({
          channelStatus: 'CONNECTED',
          isInitialSyncDone: true,
          onlineMembers: {
            [mockUser.id]: createMockRoomMemberPresencePayload(),
            [MOCK_ANOTHER_ROOM_MEMBER_USER_ID]: createMockRoomMemberPresencePayload({
              userId: MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
              nickname: MOCK_ANOTHER_ROOM_MEMBER_NICKNAME,
            }),
          },
        });
      });

      expect(toast.info).not.toHaveBeenCalled();
    });
  });

  describe('참여자 목록 캐시 관리', () => {
    it('신규 참여자가 접속하면 참여자 목록 캐시를 무효화한다', () => {
      queryClient.setQueryData(roomMemberKeys.list(MOCK_ROOM_ID), [createMockRoomMemberWithUser()]);
      const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

      renderHook(() => useSyncRoomDashboard({ roomId: MOCK_ROOM_ID, user: mockUser }), {
        wrapper: createQueryWrapper(queryClient),
      });

      act(() => {
        testStore.setState({
          channelStatus: 'CONNECTED',
          isInitialSyncDone: true,
          onlineMembers: {
            [mockUser.id]: createMockRoomMemberPresencePayload(),
          },
        });
      });

      act(() => {
        testStore.setState({
          onlineMembers: {
            [mockUser.id]: createMockRoomMemberPresencePayload(),
            [MOCK_ANOTHER_ROOM_MEMBER_USER_ID]: createMockRoomMemberPresencePayload({
              userId: MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
              nickname: MOCK_ANOTHER_ROOM_MEMBER_NICKNAME,
            }),
          },
        });
      });

      expect(invalidateQueriesSpy).toHaveBeenCalledWith({
        queryKey: roomMemberKeys.list(MOCK_ROOM_ID),
      });
    });

    it('기존 참여자가 재접속하면 참여자 목록 캐시를 무효화하지 않는다', () => {
      queryClient.setQueryData(roomMemberKeys.list(MOCK_ROOM_ID), [
        createMockRoomMemberWithUser(),
        createMockRoomMemberWithUser({
          userId: MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
          user: {
            id: MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
            nickname: MOCK_ANOTHER_ROOM_MEMBER_NICKNAME,
            profileImg: null,
          },
        }),
      ]);
      const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

      renderHook(() => useSyncRoomDashboard({ roomId: MOCK_ROOM_ID, user: mockUser }), {
        wrapper: createQueryWrapper(queryClient),
      });

      act(() => {
        testStore.setState({
          channelStatus: 'CONNECTED',
          isInitialSyncDone: true,
          onlineMembers: {
            [mockUser.id]: createMockRoomMemberPresencePayload(),
          },
        });
      });

      act(() => {
        testStore.setState({
          onlineMembers: {
            [mockUser.id]: createMockRoomMemberPresencePayload(),
            [MOCK_ANOTHER_ROOM_MEMBER_USER_ID]: createMockRoomMemberPresencePayload({
              userId: MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
              nickname: MOCK_ANOTHER_ROOM_MEMBER_NICKNAME,
            }),
          },
        });
      });

      expect(invalidateQueriesSpy).not.toHaveBeenCalled();
    });

    it('멤버가 퇴장하면 참여자 목록 캐시에서 제거한다', () => {
      renderHook(() => useSyncRoomDashboard({ roomId: MOCK_ROOM_ID, user: mockUser }), {
        wrapper: createQueryWrapper(queryClient),
      });

      const subscribeOptions = mockSubscribe.mock.calls[0]?.[2];
      act(() => {
        subscribeOptions?.onMemberLeft?.(MOCK_ANOTHER_ROOM_MEMBER_USER_ID);
      });

      expect(mockRemoveMember).toHaveBeenCalledWith(MOCK_ANOTHER_ROOM_MEMBER_USER_ID);
    });
  });

  describe('방 정보 캐시 관리', () => {
    it('멤버가 퇴장하면 방 정보 캐시를 무효화한다', () => {
      const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

      renderHook(() => useSyncRoomDashboard({ roomId: MOCK_ROOM_ID, user: mockUser }), {
        wrapper: createQueryWrapper(queryClient),
      });

      const subscribeOptions = mockSubscribe.mock.calls[0]?.[2];
      act(() => {
        subscribeOptions?.onMemberLeft?.(MOCK_ANOTHER_ROOM_MEMBER_USER_ID);
      });

      expect(invalidateQueriesSpy).toHaveBeenCalledWith({
        queryKey: roomKeys.detail(MOCK_ROOM_ID),
      });
    });
  });
});
