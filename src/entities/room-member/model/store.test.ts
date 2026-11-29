import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createMockRoomMemberPresencePayload,
  MOCK_ANOTHER_ROOM_MEMBER_NICKNAME,
  MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
  MOCK_ROOM_ID,
  MOCK_ROOM_MEMBER_NICKNAME,
  MOCK_ROOM_MEMBER_USER_ID,
} from '@/entities/room-member/model/mock';
import {
  createInitialRoomMemberChannelState,
  useRoomMemberChannelStore,
} from '@/entities/room-member/model/store';
import {
  ROOM_MEMBER_BROADCAST_EVENT,
  type RoomMemberChannelStatus,
  type RoomMemberPresenceUser,
} from '@/entities/room-member/model/types';

const { getRoomMemberChannel, realtimeChannel, removeChannel } = vi.hoisted(() => {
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

  const getRoomMemberChannel = vi.fn(() => realtimeChannel);
  const removeChannel = vi.fn();

  return { getRoomMemberChannel, realtimeChannel, removeChannel };
});

vi.mock('@/entities/room-member/api/channel', () => ({
  getRoomMemberChannel,
}));

vi.mock('@/shared/lib/supabase/client', () => ({
  createBrowserClient: vi.fn(() => ({ removeChannel })),
}));

describe('useRoomMemberChannelStore', () => {
  const mockUser: RoomMemberPresenceUser = {
    id: MOCK_ROOM_MEMBER_USER_ID,
    nickname: MOCK_ROOM_MEMBER_NICKNAME,
  };

  beforeEach(() => {
    useRoomMemberChannelStore.getState().reset();
    vi.clearAllMocks();
    realtimeChannel.presenceState.mockReturnValue({});
  });

  describe('채널 구독 및 해제', () => {
    it('방 ID와 유저 정보로 채널을 구독하고 본인의 접속 상태를 전송한다', () => {
      useRoomMemberChannelStore.getState().subscribe(MOCK_ROOM_ID, mockUser);

      expect(getRoomMemberChannel).toHaveBeenCalledWith(MOCK_ROOM_ID, mockUser.id);
      expect(realtimeChannel.subscribe).toHaveBeenCalledTimes(1);

      const subscribeCallback = realtimeChannel.subscribe.mock.calls[0]?.[0];
      subscribeCallback?.('SUBSCRIBED');

      expect(realtimeChannel.track).toHaveBeenCalledWith(
        createMockRoomMemberPresencePayload({ onlineAt: expect.any(String) }),
      );
      expect(useRoomMemberChannelStore.getState().refCount).toBe(1);
    });

    it('동일한 채널 중복 구독 시 새 채널을 생성하지 않고 구독자 수를 증가시킨다', () => {
      useRoomMemberChannelStore.getState().subscribe(MOCK_ROOM_ID, mockUser);
      expect(useRoomMemberChannelStore.getState().refCount).toBe(1);

      vi.clearAllMocks();

      useRoomMemberChannelStore.getState().subscribe(MOCK_ROOM_ID, mockUser);

      expect(getRoomMemberChannel).not.toHaveBeenCalled();
      expect(realtimeChannel.subscribe).not.toHaveBeenCalled();
      expect(useRoomMemberChannelStore.getState().refCount).toBe(2);
    });

    it('구독 해제 시 남은 구독자가 있으면 채널을 유지한다', () => {
      useRoomMemberChannelStore.getState().subscribe(MOCK_ROOM_ID, mockUser);
      useRoomMemberChannelStore.getState().subscribe(MOCK_ROOM_ID, mockUser);
      expect(useRoomMemberChannelStore.getState().refCount).toBe(2);

      useRoomMemberChannelStore.getState().unsubscribe();

      expect(useRoomMemberChannelStore.getState().refCount).toBe(1);
      expect(removeChannel).not.toHaveBeenCalled();
    });

    it('구독 해제 시 남은 구독자가 없으면 채널을 제거하고 스토어를 초기화한다', () => {
      useRoomMemberChannelStore.getState().subscribe(MOCK_ROOM_ID, mockUser);
      expect(useRoomMemberChannelStore.getState().refCount).toBe(1);

      useRoomMemberChannelStore.getState().unsubscribe();

      expect(removeChannel).toHaveBeenCalledWith(realtimeChannel);
      expect(useRoomMemberChannelStore.getState()).toMatchObject(
        createInitialRoomMemberChannelState(),
      );
    });
  });

  describe('채널 연결 상태 관리', () => {
    it('에러 발생 시 채널 연결 상태를 에러 상태로 변경한다', () => {
      useRoomMemberChannelStore.getState().subscribe(MOCK_ROOM_ID, mockUser);

      const subscribeCallback = realtimeChannel.subscribe.mock.calls[0]?.[0];
      expect(subscribeCallback).toBeDefined();

      subscribeCallback?.('CHANNEL_ERROR');

      const storeState = useRoomMemberChannelStore.getState() as unknown as {
        channelStatus: RoomMemberChannelStatus;
      };
      expect(storeState.channelStatus).toBe('ERROR');
    });
  });

  describe('Presence 이벤트 처리', () => {
    it('sync 이벤트 발생 시 온라인 참여자 목록을 갱신한다', () => {
      const myPresence = createMockRoomMemberPresencePayload();
      const anotherPresence = createMockRoomMemberPresencePayload({
        userId: MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
        nickname: MOCK_ANOTHER_ROOM_MEMBER_NICKNAME,
      });

      realtimeChannel.presenceState.mockReturnValue({
        [mockUser.id]: [myPresence],
        [MOCK_ANOTHER_ROOM_MEMBER_USER_ID]: [anotherPresence],
      });

      useRoomMemberChannelStore.getState().subscribe(MOCK_ROOM_ID, mockUser);

      const syncCallback = realtimeChannel.on.mock.calls.find(
        ([event, opts]) => event === 'presence' && opts?.event === 'sync',
      )?.[2];
      expect(syncCallback).toBeDefined();

      syncCallback?.();

      expect(useRoomMemberChannelStore.getState().onlineMembers).toEqual({
        [mockUser.id]: myPresence,
        [MOCK_ANOTHER_ROOM_MEMBER_USER_ID]: anotherPresence,
      });
    });

    it('sync 이벤트 최초 발생 시 초기 동기화 완료 상태를 true로 변경한다', () => {
      useRoomMemberChannelStore.getState().subscribe(MOCK_ROOM_ID, mockUser);

      expect(useRoomMemberChannelStore.getState().isInitialSyncDone).toBe(false);

      const syncCallback = realtimeChannel.on.mock.calls.find(
        ([event, opts]) => event === 'presence' && opts?.event === 'sync',
      )?.[2];
      expect(syncCallback).toBeDefined();

      syncCallback?.();

      expect(useRoomMemberChannelStore.getState().isInitialSyncDone).toBe(true);
    });
  });

  describe('Broadcast 이벤트 처리', () => {
    it('MEMBER_LEFT 이벤트의 페이로드가 유효하면 이벤트 핸들러를 호출해야 한다', () => {
      const mockOnMemberLeft = vi.fn();
      useRoomMemberChannelStore.getState().subscribe(MOCK_ROOM_ID, mockUser, {
        onMemberLeft: mockOnMemberLeft,
      });

      const memberLeftCallback = realtimeChannel.on.mock.calls.find(
        ([event, opts]) =>
          event === 'broadcast' && opts?.event === ROOM_MEMBER_BROADCAST_EVENT.MEMBER_LEFT,
      )?.[2];
      expect(memberLeftCallback).toBeDefined();

      memberLeftCallback?.({
        payload: { userId: MOCK_ROOM_MEMBER_USER_ID },
      });

      expect(mockOnMemberLeft).toHaveBeenCalledWith(MOCK_ROOM_MEMBER_USER_ID);
    });
  });
});
