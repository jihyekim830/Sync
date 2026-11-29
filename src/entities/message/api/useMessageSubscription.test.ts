import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type QueryClient } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';

import { messageKeys } from '@/entities/message/api/query-keys';
import { useMessageSubscription } from '@/entities/message/api/useMessageSubscription';
import { createMockRawMessage, MOCK_MESSAGE_ROOM_ID } from '@/entities/message/model/mock';
import { MessageWithUserSchema } from '@/entities/message/model/schema';
import useMessageCacheActions from '@/entities/message/model/useMessageCacheActions';
import { createBrowserClient } from '@/shared/lib/supabase/client';
import { createQueryWrapper, createTestQueryClient } from '@/shared/lib/test-utils';

const { addMessage, channel, on, realtimeChannel, removeChannel, subscribe } = vi.hoisted(() => {
  const realtimeChannel = {
    on: vi.fn(),
    subscribe: vi.fn(),
  };
  realtimeChannel.on.mockImplementation(() => realtimeChannel);
  realtimeChannel.subscribe.mockImplementation(() => realtimeChannel);
  const channel = vi.fn(() => realtimeChannel);
  const { on, subscribe } = realtimeChannel;
  const removeChannel = vi.fn();
  const addMessage = vi.fn();

  return { addMessage, channel, on, realtimeChannel, removeChannel, subscribe };
});

vi.mock('@/shared/lib/supabase/client', () => ({
  createBrowserClient: vi.fn(() => ({ channel, removeChannel })),
}));

vi.mock('@/entities/message/model/useMessageCacheActions', () => ({
  default: vi.fn(() => ({ addMessage })),
}));

describe('useMessageSubscription', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = createTestQueryClient();
  });

  it('방 ID에 해당하는 채널을 구독한다', () => {
    renderHook(() => useMessageSubscription({ roomId: MOCK_MESSAGE_ROOM_ID }), {
      wrapper: createQueryWrapper(queryClient),
    });

    expect(createBrowserClient).toHaveBeenCalledOnce();
    expect(channel).toHaveBeenCalledWith(`room:${MOCK_MESSAGE_ROOM_ID}:messages`, {
      config: { private: true },
    });
    expect(subscribe).toHaveBeenCalledOnce();
  });

  it('언마운트 시 채널 구독을 해제한다', () => {
    const { unmount } = renderHook(() => useMessageSubscription({ roomId: MOCK_MESSAGE_ROOM_ID }), {
      wrapper: createQueryWrapper(queryClient),
    });

    unmount();

    expect(removeChannel).toHaveBeenCalledWith(realtimeChannel);
  });

  it('새 메시지를 수신하면 캐시에 메시지를 추가한다', () => {
    const rawMessage = createMockRawMessage();
    const parsedMessage = MessageWithUserSchema.parse(rawMessage);

    renderHook(() => useMessageSubscription({ roomId: MOCK_MESSAGE_ROOM_ID }), {
      wrapper: createQueryWrapper(queryClient),
    });

    expect(on).toHaveBeenCalledWith('broadcast', { event: 'INSERT' }, expect.any(Function));

    const broadcastCallback = on.mock.calls[0]?.[2];
    broadcastCallback?.({ payload: rawMessage });

    expect(useMessageCacheActions).toHaveBeenCalledWith({ roomId: MOCK_MESSAGE_ROOM_ID });
    expect(addMessage).toHaveBeenCalledWith(parsedMessage);
  });

  it('통신 오류가 발생하면 메시지 캐시를 무효화한다', () => {
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

    renderHook(() => useMessageSubscription({ roomId: MOCK_MESSAGE_ROOM_ID }), {
      wrapper: createQueryWrapper(queryClient),
    });

    const statusCallback = subscribe.mock.calls[0]?.[0];

    for (const status of ['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED']) {
      invalidateQueriesSpy.mockClear();

      statusCallback?.(status);

      expect(invalidateQueriesSpy).toHaveBeenCalledOnce();
      expect(invalidateQueriesSpy).toHaveBeenCalledWith({
        queryKey: messageKeys.list(MOCK_MESSAGE_ROOM_ID),
      });
    }
  });
});
