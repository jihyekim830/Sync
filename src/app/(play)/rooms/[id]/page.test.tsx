import { type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import Room from '@/app/(play)/rooms/[id]/page';
import { getMessages } from '@/entities/message/api/service.server';
import { getRoomMembers } from '@/entities/room-member/api/service.server';
import { createServerClient } from '@/shared/lib/supabase/server';

const MOCK_ROOM_ID = 'room-1';
const MOCK_USER_ID = 'user-1';

vi.mock('@tanstack/react-query', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-query')>();
  return {
    ...actual,
    HydrationBoundary: ({ children }: { children: ReactNode }) => children,
  };
});

vi.mock('@/entities/message/api/service.server', () => ({
  getMessages: vi.fn(),
}));

vi.mock('@/entities/room-member/api/service.server', () => ({
  getRoomMembers: vi.fn(),
}));

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

vi.mock('@/features/view-room-message-list', () => ({
  RoomMessageList: () => <div data-testid="room-message-list" />,
}));

vi.mock('@/features/send-room-message', () => ({
  MessageComposer: () => <div data-testid="message-composer" />,
}));

vi.mock('@/features/view-room-dashboard', () => ({
  RoomDashboard: () => <div data-testid="room-dashboard" />,
}));

describe('Room', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createServerClient).mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: MOCK_USER_ID } } }),
      },
    } as never);
    vi.mocked(getMessages).mockResolvedValue({
      messages: [],
      nextCursor: null,
      hasMore: false,
    });
    vi.mocked(getRoomMembers).mockResolvedValue([]);
  });

  describe('데이터 prefetch', () => {
    it('메시지 목록을 prefetch한다', async () => {
      render(await Room({ params: Promise.resolve({ id: MOCK_ROOM_ID }) }));

      expect(getMessages).toHaveBeenCalledWith(MOCK_ROOM_ID, MOCK_USER_ID);
    });

    it('참여자 목록을 prefetch한다', async () => {
      render(await Room({ params: Promise.resolve({ id: MOCK_ROOM_ID }) }));

      expect(getRoomMembers).toHaveBeenCalledWith(MOCK_ROOM_ID);
    });
  });

  describe('UI 렌더링', () => {
    it('채팅 영역과 사이드바를 렌더링한다', async () => {
      render(await Room({ params: Promise.resolve({ id: MOCK_ROOM_ID }) }));

      expect(screen.getByRole('region', { name: '중앙 채팅 영역' })).toBeInTheDocument();
      expect(screen.getByRole('complementary', { name: '채팅방 사이드바' })).toBeInTheDocument();
      expect(screen.getByTestId('room-message-list')).toBeInTheDocument();
      expect(screen.getByTestId('message-composer')).toBeInTheDocument();
      expect(screen.getByTestId('room-dashboard')).toBeInTheDocument();
    });
  });
});
