import { type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import Room, { generateMetadata } from '@/app/(play)/rooms/[id]/page';
import { getMessages } from '@/entities/message/api/service.server';
import { selectRoomById } from '@/entities/room/api/db-queries';
import { createMockRawRoom, MOCK_ROOM_NAME } from '@/entities/room/model/mock';
import { selectRoomMemberByRoomIdAndUserId } from '@/entities/room-member/api/db-queries';
import { getRoomMembers, verifyRoomMember } from '@/entities/room-member/api/service.server';
import {
  createMockRawRoomMember,
  MOCK_ROOM_ID,
  MOCK_ROOM_MEMBER_JOINED_AT,
  MOCK_ROOM_MEMBER_USER_ID,
} from '@/entities/room-member/model/mock';
import { createMockAuthUser } from '@/shared/lib/supabase/test-utils';
import { ROOM_ID_INVALID_ERROR } from '@/shared/model/error';

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT: ${url}`);
});

vi.mock('next/navigation', () => ({
  redirect: (url: string) => mockRedirect(url),
}));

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

vi.mock('@/entities/room/api/db-queries', () => ({
  selectRoomById: vi.fn(),
}));

vi.mock('@/entities/room-member/api/db-queries', () => ({
  selectRoomMemberByRoomIdAndUserId: vi.fn(),
}));

vi.mock('@/entities/room-member/api/service.server', () => ({
  getRoomMembers: vi.fn(),
  verifyRoomMember: vi.fn(),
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
    vi.mocked(verifyRoomMember).mockResolvedValue({
      verified: true,
      user: createMockAuthUser({ id: MOCK_ROOM_MEMBER_USER_ID }),
    });
    vi.mocked(selectRoomMemberByRoomIdAndUserId).mockResolvedValue({
      data: createMockRawRoomMember(),
      error: null,
    });
    vi.mocked(getMessages).mockResolvedValue({
      messages: [],
      nextCursor: null,
      hasMore: false,
    });
    vi.mocked(getRoomMembers).mockResolvedValue([]);
  });

  describe('접근 권한 검증 및 리다이렉트', () => {
    it('접근 권한이 없으면 다른 페이지로 리다이렉트한다', async () => {
      vi.mocked(verifyRoomMember).mockResolvedValue({
        verified: false,
        redirectUrl: '/dashboard',
        error: ROOM_ID_INVALID_ERROR,
      });

      await expect(Room({ params: Promise.resolve({ id: MOCK_ROOM_ID }) })).rejects.toThrow();

      expect(mockRedirect).toHaveBeenCalledWith('/dashboard');
    });
  });

  describe('데이터 prefetch', () => {
    it('메시지 목록을 prefetch한다', async () => {
      render(await Room({ params: Promise.resolve({ id: MOCK_ROOM_ID }) }));

      expect(getMessages).toHaveBeenCalledWith(MOCK_ROOM_ID, MOCK_ROOM_MEMBER_JOINED_AT);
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

  describe('메타데이터 생성', () => {
    it('채팅방 정보가 조회되면 방 이름을 title로 반환한다', async () => {
      vi.mocked(selectRoomById).mockResolvedValue({
        data: createMockRawRoom(),
        error: null,
      });

      const metadata = await generateMetadata({
        params: Promise.resolve({ id: MOCK_ROOM_ID }),
      });

      expect(metadata).toEqual({
        title: { absolute: MOCK_ROOM_NAME },
        description: '채팅방에서 대화를 나눠보세요.',
      });
    });

    it('채팅방 정보가 없으면 기본 메타데이터를 반환한다', async () => {
      vi.mocked(selectRoomById).mockResolvedValue({
        data: null,
        error: null,
      });

      const metadata = await generateMetadata({
        params: Promise.resolve({ id: MOCK_ROOM_ID }),
      });

      expect(metadata).toEqual({
        title: { absolute: '채팅방' },
        description: '채팅방에서 대화를 나눠보세요.',
      });
    });
  });
});
