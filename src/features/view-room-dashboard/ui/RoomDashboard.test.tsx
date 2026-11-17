import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';

import useRoom from '@/entities/room/api/useRoom';
import { createMockRoom } from '@/entities/room/model/mock';
import { useRoomMembers } from '@/entities/room-member/api/useRoomMembers';
import useRoomMemberSubscription from '@/entities/room-member/api/useRoomMemberSubscription';
import {
  createMockRoomMemberPresencePayload,
  createMockRoomMemberWithUser,
  MOCK_ANOTHER_ROOM_MEMBER_NICKNAME,
  MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
  MOCK_ROOM_ID,
} from '@/entities/room-member/model/mock';
import { createMockUser } from '@/entities/user/model/mock';
import { useUserStore } from '@/entities/user/model/store';
import { RoomDashboard } from '@/features/view-room-dashboard';

vi.mock('@/entities/room/api/useRoom', () => ({
  default: vi.fn(),
}));

vi.mock('@/entities/room-member/api/useRoomMembers', () => ({
  useRoomMembers: vi.fn(),
}));

vi.mock('@/entities/room-member/api/useRoomMemberSubscription', () => ({
  default: vi.fn(),
}));

const mockCurrentUser = createMockUser();
const mockCurrentMember = createMockRoomMemberWithUser();
const mockOtherMember = createMockRoomMemberWithUser({
  userId: MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
  user: {
    id: MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
    nickname: MOCK_ANOTHER_ROOM_MEMBER_NICKNAME,
    profileImg: null,
  },
});
const mockMembers = [mockOtherMember, mockCurrentMember];

describe('RoomDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRoom).mockReturnValue({
      data: createMockRoom({ hostId: mockCurrentMember.userId }),
    } as unknown as ReturnType<typeof useRoom>);
    vi.mocked(useRoomMemberSubscription).mockReturnValue({
      onlineMembers: {},
      channelStatus: 'CONNECTED',
    });
    useUserStore.getState().setUser(mockCurrentUser);
  });

  describe('참여자 목록', () => {
    it('참여자 목록을 불러오는 동안 스켈레톤을 렌더링해야 한다', () => {
      vi.mocked(useRoomMembers).mockImplementation(() => {
        throw new Promise(() => {});
      });

      render(<RoomDashboard roomId={MOCK_ROOM_ID} />);

      expect(screen.getByTestId('member-list-skeleton')).toBeInTheDocument();
    });

    it('참여자 목록 조회가 완료되면 참여자 목록을 렌더링해야 한다', () => {
      vi.mocked(useRoomMembers).mockReturnValue({
        data: mockMembers,
      } as unknown as ReturnType<typeof useRoomMembers>);

      render(<RoomDashboard roomId={MOCK_ROOM_ID} />);

      expect(screen.getByText(mockMembers[0].user.nickname)).toBeInTheDocument();
      expect(screen.getByText(mockMembers[1].user.nickname)).toBeInTheDocument();
    });

    it('참여자가 0명인 경우 빈 상태를 렌더링해야 한다', () => {
      vi.mocked(useRoomMembers).mockReturnValue({
        data: [],
      } as unknown as ReturnType<typeof useRoomMembers>);

      render(<RoomDashboard roomId={MOCK_ROOM_ID} />);

      expect(screen.queryAllByRole('listitem')).toHaveLength(0);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('참여자 목록 조회 실패 시 에러 안내와 다시 시도 버튼을 렌더링해야 한다', () => {
      vi.mocked(useRoomMembers).mockImplementation(() => {
        throw new Error('API 에러');
      });

      render(<RoomDashboard roomId={MOCK_ROOM_ID} />);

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

    it('참여자의 접속 여부에 따라 online 또는 offline 상태를 표시해야 한다', () => {
      vi.mocked(useRoomMembers).mockReturnValue({
        // 0: 오프라인 멤버(mockOtherMember), 1: 온라인 멤버(mockCurrentMember)
        data: mockMembers,
      } as unknown as ReturnType<typeof useRoomMembers>);

      vi.mocked(useRoomMemberSubscription).mockReturnValue({
        onlineMembers: {
          [mockCurrentMember.user.id]: createMockRoomMemberPresencePayload(),
        },
        channelStatus: 'CONNECTED',
      });

      render(<RoomDashboard roomId={MOCK_ROOM_ID} />);

      expect(
        screen.getByRole('listitem', { name: mockCurrentMember.user.nickname }),
      ).toHaveAttribute('data-status', 'online');
      expect(screen.getByRole('listitem', { name: mockOtherMember.user.nickname })).toHaveAttribute(
        'data-status',
        'offline',
      );
    });

    it('본인을 식별할 수 있는 배지를 렌더링해야 한다', () => {
      vi.mocked(useRoomMembers).mockReturnValue({
        data: mockMembers,
      } as unknown as ReturnType<typeof useRoomMembers>);

      render(<RoomDashboard roomId={MOCK_ROOM_ID} />);

      const currentMember = screen.getByRole('listitem', {
        name: mockCurrentMember.user.nickname,
      });
      const otherMember = screen.getByRole('listitem', {
        name: mockOtherMember.user.nickname,
      });

      expect(currentMember).toHaveAttribute('aria-current', 'true');
      expect(otherMember).not.toHaveAttribute('aria-current');
    });

    it('호스트 유저를 식별할 수 있는 방장 배지를 렌더링해야 한다', () => {
      vi.mocked(useRoomMembers).mockReturnValue({
        data: mockMembers,
      } as unknown as ReturnType<typeof useRoomMembers>);
      vi.mocked(useRoom).mockReturnValue({
        data: createMockRoom({ hostId: mockOtherMember.userId }),
      } as unknown as ReturnType<typeof useRoom>);

      render(<RoomDashboard roomId={MOCK_ROOM_ID} />);

      const hostMember = screen.getByRole('listitem', {
        name: mockOtherMember.user.nickname,
      });
      const normalMember = screen.getByRole('listitem', {
        name: mockCurrentMember.user.nickname,
      });

      expect(within(hostMember).getByText('방장')).toBeInTheDocument();
      expect(within(normalMember).queryByText('방장')).not.toBeInTheDocument();
    });
  });
});
