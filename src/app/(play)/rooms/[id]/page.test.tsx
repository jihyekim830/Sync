import { type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';

import Room from '@/app/(play)/rooms/[id]/page';
import { messageKeys } from '@/entities/message/api/query-keys';
import { getMessages } from '@/entities/message/api/service.server';
import { createServerClient } from '@/shared/lib/supabase/server';

const { captureHydrationState } = vi.hoisted(() => ({
  captureHydrationState: vi.fn(),
}));

vi.mock('@/entities/message/api/service.server', () => ({
  getMessages: vi.fn(),
}));

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

vi.mock('@/features/view-room-message-list', () => ({
  RoomMessageList: () => null,
}));

vi.mock('@/features/send-room-message', () => ({
  MessageComposer: () => null,
}));

vi.mock('@/features/view-room-dashboard', () => ({
  RoomDashboard: () => null,
}));

vi.mock('@tanstack/react-query', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-query')>();

  return {
    ...actual,
    HydrationBoundary: ({ children, state }: { children: ReactNode; state: unknown }) => {
      captureHydrationState(state);
      return children;
    },
  };
});

describe('Room', () => {
  beforeEach(() => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-1' } } }),
      },
    } as never);
    vi.mocked(getMessages).mockResolvedValue({
      messages: [],
      nextCursor: null,
      hasMore: false,
    });
    captureHydrationState.mockClear();
  });

  it('사용자 정보와 방 ID로 메시지를 prefetch하여 클라이언트와 일치하는 queryKey를 포함한 hydration state를 전달한다', async () => {
    render(await Room({ params: Promise.resolve({ id: 'room-1' }) }));

    expect(getMessages).toHaveBeenCalledWith('room-1', 'user-1');
    expect(captureHydrationState).toHaveBeenCalledWith(
      expect.objectContaining({
        queries: [expect.objectContaining({ queryKey: messageKeys.list('room-1') })],
      }),
    );
  });
});
