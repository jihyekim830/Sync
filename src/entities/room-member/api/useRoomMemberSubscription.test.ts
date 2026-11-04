import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type QueryClient } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';

import { roomMemberKeys } from '@/entities/room-member/api/query-keys';
import useRoomMemberSubscription from '@/entities/room-member/api/useRoomMemberSubscription';
import {
  createMockRoomMemberPresencePayload,
  MOCK_ANOTHER_ROOM_MEMBER_NICKNAME,
  MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
  MOCK_ROOM_ID,
  MOCK_ROOM_MEMBER_NICKNAME,
  MOCK_ROOM_MEMBER_USER_ID,
} from '@/entities/room-member/model/mock';
import {
  type RoomMemberPresenceState,
  type RoomMemberPresenceUser,
} from '@/entities/room-member/model/types';
import { createQueryWrapper, createTestQueryClient } from '@/shared/lib/test-utils';

const mockUser: RoomMemberPresenceUser = {
  id: MOCK_ROOM_MEMBER_USER_ID,
  nickname: MOCK_ROOM_MEMBER_NICKNAME,
};

const MOCK_PRESENCE_1 = createMockRoomMemberPresencePayload({
  userId: MOCK_ROOM_MEMBER_USER_ID,
  nickname: MOCK_ROOM_MEMBER_NICKNAME,
});

const MOCK_PRESENCE_2 = createMockRoomMemberPresencePayload({
  userId: MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
  nickname: MOCK_ANOTHER_ROOM_MEMBER_NICKNAME,
});

const { channel, on, presenceState, realtimeChannel, removeChannel, subscribe, track } = vi.hoisted(
  () => {
    const realtimeChannel = {
      on: vi.fn(),
      subscribe: vi.fn(),
      track: vi.fn(),
      presenceState: vi.fn(),
    };
    realtimeChannel.on.mockImplementation(() => realtimeChannel);
    realtimeChannel.subscribe.mockImplementation(() => realtimeChannel);
    realtimeChannel.track.mockImplementation(() => Promise.resolve('ok'));
    realtimeChannel.presenceState.mockImplementation(() => ({}));

    const channel = vi.fn(() => realtimeChannel);
    const { on, presenceState, subscribe, track } = realtimeChannel;
    const removeChannel = vi.fn();

    return {
      channel,
      on,
      presenceState,
      realtimeChannel,
      removeChannel,
      subscribe,
      track,
    };
  },
);

vi.mock('@/shared/lib/supabase/client', () => ({
  createBrowserClient: vi.fn(() => ({ channel, removeChannel })),
}));

describe('useRoomMemberSubscription', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    presenceState.mockReturnValue({});
    queryClient = createTestQueryClient();
  });

  describe('채널 구독 및 해제', () => {
    it('방 ID와 사용자 정보로 채널을 구독하고 온라인 상태를 전송한다', () => {
      renderHook(
        () =>
          useRoomMemberSubscription({
            roomId: MOCK_ROOM_ID,
            user: mockUser,
          }),
        { wrapper: createQueryWrapper(queryClient) },
      );

      expect(channel).toHaveBeenCalledWith(`room:${MOCK_ROOM_ID}:members`, {
        config: {
          private: true,
          presence: {
            key: MOCK_ROOM_MEMBER_USER_ID,
            enabled: true,
          },
        },
      });
      expect(subscribe).toHaveBeenCalledOnce();

      const subscribeCallback = subscribe.mock.calls[0]?.[0];
      subscribeCallback?.('SUBSCRIBED');

      expect(track).toHaveBeenCalledWith({
        userId: MOCK_ROOM_MEMBER_USER_ID,
        nickname: MOCK_ROOM_MEMBER_NICKNAME,
        onlineAt: expect.any(String),
      });
    });

    it('사용자 정보가 없으면 채널을 구독하지 않아야 한다', () => {
      const { result } = renderHook(
        () =>
          useRoomMemberSubscription({
            roomId: MOCK_ROOM_ID,
            user: null,
          }),
        { wrapper: createQueryWrapper(queryClient) },
      );

      expect(channel).not.toHaveBeenCalled();
      expect(subscribe).not.toHaveBeenCalled();
      expect(result.current.onlineMembers).toEqual({});
    });

    it('언마운트 시 채널 구독을 해제한다', () => {
      const { unmount } = renderHook(
        () =>
          useRoomMemberSubscription({
            roomId: MOCK_ROOM_ID,
            user: mockUser,
          }),
        { wrapper: createQueryWrapper(queryClient) },
      );

      unmount();

      expect(removeChannel).toHaveBeenCalledWith(realtimeChannel);
    });

    it('통신 오류가 발생하면 참여자 목록 캐시를 무효화한다', () => {
      const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

      renderHook(
        () =>
          useRoomMemberSubscription({
            roomId: MOCK_ROOM_ID,
            user: mockUser,
          }),
        { wrapper: createQueryWrapper(queryClient) },
      );

      const subscribeCallback = subscribe.mock.calls[0]?.[0];

      for (const status of ['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED']) {
        invalidateQueriesSpy.mockClear();

        subscribeCallback?.(status);

        expect(invalidateQueriesSpy).toHaveBeenCalledOnce();
        expect(invalidateQueriesSpy).toHaveBeenCalledWith({
          queryKey: roomMemberKeys.list(MOCK_ROOM_ID),
        });
      }
    });
  });

  describe('Presence 이벤트 처리', () => {
    it('sync 이벤트 발생 시 온라인 참여자 목록을 갱신한다', () => {
      presenceState.mockReturnValue({
        [MOCK_ROOM_MEMBER_USER_ID]: [{ presence_ref: 'ref-1', ...MOCK_PRESENCE_1 }],
        [MOCK_ANOTHER_ROOM_MEMBER_USER_ID]: [{ presence_ref: 'ref-2', ...MOCK_PRESENCE_2 }],
      });

      const { result } = renderHook(
        () =>
          useRoomMemberSubscription({
            roomId: MOCK_ROOM_ID,
            user: mockUser,
          }),
        { wrapper: createQueryWrapper(queryClient) },
      );

      expect(on).toHaveBeenCalledWith('presence', { event: 'sync' }, expect.any(Function));

      const syncCallback = on.mock.calls.find(
        (call) => call[0] === 'presence' && call[1]?.event === 'sync',
      )?.[2];

      act(() => {
        syncCallback?.();
      });

      const expectedOnlineMembers: RoomMemberPresenceState = {
        [MOCK_ROOM_MEMBER_USER_ID]: MOCK_PRESENCE_1,
        [MOCK_ANOTHER_ROOM_MEMBER_USER_ID]: MOCK_PRESENCE_2,
      };

      expect(result.current.onlineMembers).toEqual(expectedOnlineMembers);
    });
  });
});
