import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

import { useMessageSubscription } from '@/entities/message/api/useMessageSubscription';
import { createBrowserClient } from '@/shared/lib/supabase/client';

const { channel, realtimeChannel, removeChannel, subscribe } = vi.hoisted(() => {
  const realtimeChannel = { subscribe: vi.fn() };
  realtimeChannel.subscribe.mockImplementation(() => realtimeChannel);
  const channel = vi.fn(() => realtimeChannel);
  const { subscribe } = realtimeChannel;
  const removeChannel = vi.fn();

  return { channel, realtimeChannel, removeChannel, subscribe };
});

vi.mock('@/shared/lib/supabase/client', () => ({
  createBrowserClient: vi.fn(() => ({ channel, removeChannel })),
}));

describe('useMessageSubscription', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('방 ID에 해당하는 채널을 구독하고 unmount 시 해제한다', () => {
    const { unmount } = renderHook(() => useMessageSubscription({ roomId: 'room-1' }));

    expect(createBrowserClient).toHaveBeenCalledOnce();
    expect(channel).toHaveBeenCalledWith('room:room-1:messages', { config: { private: true } });
    expect(subscribe).toHaveBeenCalledOnce();

    unmount();

    expect(removeChannel).toHaveBeenCalledWith(realtimeChannel);
  });

  it('방 ID가 변경되면 기존 채널을 해제하고 새 채널을 구독한다', () => {
    const { rerender } = renderHook(({ roomId }) => useMessageSubscription({ roomId }), {
      initialProps: { roomId: 'room-1' },
    });

    rerender({ roomId: 'room-2' });

    expect(removeChannel).toHaveBeenCalledWith(realtimeChannel);
    expect(channel).toHaveBeenLastCalledWith('room:room-2:messages', { config: { private: true } });
    expect(subscribe).toHaveBeenCalledTimes(2);
  });
});
