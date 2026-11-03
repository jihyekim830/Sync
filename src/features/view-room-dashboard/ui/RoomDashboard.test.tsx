import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { useRoomMembers } from '@/entities/room-member/api/useRoomMembers';
import { RoomDashboard } from '@/features/view-room-dashboard';

vi.mock('@/entities/room-member/api/useRoomMembers', () => ({
  useRoomMembers: vi.fn(),
}));

const mockRoomId = 'd3b07384-d113-4956-a5cc-9c6001d8985c';

const mockMembers = [
  {
    roomId: mockRoomId,
    userId: 'user-1',
    joinedAt: new Date('2026-07-22T00:00:00.000Z'),
    user: {
      id: 'user-1',
      nickname: '철수',
      profileImg: null,
    },
  },
  {
    roomId: mockRoomId,
    userId: 'user-2',
    joinedAt: new Date('2026-07-22T00:01:00.000Z'),
    user: {
      id: 'user-2',
      nickname: '영희',
      profileImg: null,
    },
  },
];

describe('RoomDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('참여자 목록', () => {
    it('참여자 목록을 불러오는 동안 스켈레톤을 렌더링해야 한다', () => {
      vi.mocked(useRoomMembers).mockImplementation(() => {
        throw new Promise(() => {});
      });

      render(<RoomDashboard roomId={mockRoomId} />);

      expect(screen.getByTestId('member-list-skeleton')).toBeInTheDocument();
    });

    it('참여자 목록 조회가 완료되면 참여자 목록을 렌더링해야 한다', () => {
      vi.mocked(useRoomMembers).mockReturnValue({
        data: mockMembers,
      } as unknown as ReturnType<typeof useRoomMembers>);

      render(<RoomDashboard roomId={mockRoomId} />);

      expect(screen.getByText(mockMembers[0].user.nickname)).toBeInTheDocument();
      expect(screen.getByText(mockMembers[1].user.nickname)).toBeInTheDocument();
    });

    it('참여자가 0명인 경우 빈 상태를 렌더링해야 한다', () => {
      vi.mocked(useRoomMembers).mockReturnValue({
        data: [],
      } as unknown as ReturnType<typeof useRoomMembers>);

      render(<RoomDashboard roomId={mockRoomId} />);

      expect(screen.queryAllByRole('listitem')).toHaveLength(0);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('참여자 목록 조회 실패 시 에러 안내와 다시 시도 버튼을 렌더링해야 한다', () => {
      vi.mocked(useRoomMembers).mockImplementation(() => {
        throw new Error('API 에러');
      });

      render(<RoomDashboard roomId={mockRoomId} />);

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('API 에러')).toBeInTheDocument();
      const retryButton = screen.getByRole('button', { name: '다시 시도' });
      expect(retryButton).toBeInTheDocument();

      vi.mocked(useRoomMembers).mockReturnValue({
        data: mockMembers,
      } as unknown as ReturnType<typeof useRoomMembers>);

      fireEvent.click(retryButton);

      expect(screen.getByText(mockMembers[0].user.nickname)).toBeInTheDocument();
    });
  });
});
