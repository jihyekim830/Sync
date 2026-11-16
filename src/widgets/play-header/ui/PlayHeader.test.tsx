import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

import useRoom from '@/entities/room/api/useRoom';
import { createMockRoom } from '@/entities/room/model/mock';
import { useLeaveRoom } from '@/features/leave-room';
import useClipboard from '@/shared/lib/useClipboard';
import { toast } from '@/shared/ui/Toast';
import { PlayHeader } from '@/widgets/play-header';

vi.mock('@/entities/room/api/useRoom', () => ({
  default: vi.fn(),
}));

vi.mock('@/features/leave-room', () => ({
  useLeaveRoom: vi.fn(),
}));

vi.mock('@/features/view-room-dashboard', () => ({
  RoomDashboard: () => <div data-testid="room-dashboard" />,
}));

vi.mock('@/shared/lib/useClipboard', () => ({
  default: vi.fn(),
}));

vi.mock('@/shared/ui/Toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const DESKTOP_MEDIA_QUERY = '(min-width: 640px)';

function mockMatchMedia() {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const mediaQueryList = {
    matches: false,
    media: DESKTOP_MEDIA_QUERY,
    onchange: null,
    addEventListener: vi.fn((eventName: string, listener: (event: MediaQueryListEvent) => void) => {
      if (eventName === 'change') {
        listeners.add(listener);
      }
    }),
    removeEventListener: vi.fn(
      (eventName: string, listener: (event: MediaQueryListEvent) => void) => {
        if (eventName === 'change') {
          listeners.delete(listener);
        }
      },
    ),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList;

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockReturnValue(mediaQueryList),
  });

  return {
    dispatchChange(matches: boolean) {
      Object.defineProperty(mediaQueryList, 'matches', {
        configurable: true,
        value: matches,
      });

      listeners.forEach((listener) =>
        listener({
          matches,
          media: DESKTOP_MEDIA_QUERY,
        } as MediaQueryListEvent),
      );
    },
  };
}

const mockRoom = createMockRoom();

describe('PlayHeader', () => {
  const mockLeaveRoom = vi.fn();
  const mockCopy = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useClipboard).mockReturnValue({
      isCopied: false,
      copy: mockCopy,
    });
    vi.mocked(useRoom).mockReturnValue({
      data: mockRoom,
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useRoom>);
    vi.mocked(useLeaveRoom).mockReturnValue({
      leaveRoom: mockLeaveRoom,
      isPending: false,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('모바일 사이드바 및 메뉴', () => {
    it('모바일 사이드바 버튼으로 사이드바 Sheet를 열고 닫을 수 있어야 한다', () => {
      render(<PlayHeader />);

      const openButton = screen.getByRole('button', { name: '모바일 사이드바 열기' });

      expect(
        screen.queryByRole('dialog', { name: '모바일 채팅방 사이드바' }),
      ).not.toBeInTheDocument();
      expect(openButton).toHaveAttribute('aria-expanded', 'false');

      fireEvent.click(openButton);

      expect(openButton).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('dialog', { name: '모바일 채팅방 사이드바' })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: '시트 닫기' }));

      expect(
        screen.queryByRole('dialog', { name: '모바일 채팅방 사이드바' }),
      ).not.toBeInTheDocument();
      expect(openButton).toHaveAttribute('aria-expanded', 'false');
    });

    it('Escape 키로 모바일 사이드바 Sheet를 닫아야 한다', () => {
      render(<PlayHeader />);

      const openButton = screen.getByRole('button', { name: '모바일 사이드바 열기' });
      fireEvent.click(openButton);

      expect(screen.getByRole('dialog', { name: '모바일 채팅방 사이드바' })).toBeInTheDocument();

      fireEvent.keyDown(document, { key: 'Escape' });

      expect(
        screen.queryByRole('dialog', { name: '모바일 채팅방 사이드바' }),
      ).not.toBeInTheDocument();
    });

    it('모바일 기타 기능 메뉴를 열면 action을 노출하고 action 클릭 후 닫아야 한다', () => {
      render(<PlayHeader />);

      const menuButton = screen.getByRole('button', { name: '기타 기능 메뉴 열기' });

      expect(menuButton).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByText('초대코드 복사')).not.toBeInTheDocument();

      fireEvent.click(menuButton);

      expect(menuButton).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByText('초대코드 복사')).toBeInTheDocument();

      fireEvent.click(screen.getByText('초대코드 복사'));

      expect(menuButton).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByText('초대코드 복사')).not.toBeInTheDocument();
    });

    it('데스크톱 뷰로 전환되면 열려 있는 모바일 사이드바와 메뉴를 닫아야 한다', () => {
      const mediaQuery = mockMatchMedia();

      render(<PlayHeader />);

      const sidebarButton = screen.getByRole('button', { name: '모바일 사이드바 열기' });
      const menuButton = screen.getByRole('button', { name: '기타 기능 메뉴 열기' });

      fireEvent.click(sidebarButton);
      fireEvent.click(menuButton);

      expect(screen.getByRole('dialog', { name: '모바일 채팅방 사이드바' })).toBeInTheDocument();
      expect(screen.getByText('초대코드 복사')).toBeInTheDocument();

      act(() => {
        mediaQuery.dispatchChange(true);
      });

      expect(
        screen.queryByRole('dialog', { name: '모바일 채팅방 사이드바' }),
      ).not.toBeInTheDocument();
      expect(screen.queryByText('초대코드 복사')).not.toBeInTheDocument();
      expect(sidebarButton).toHaveAttribute('aria-expanded', 'false');
      expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('채팅방 퇴장 기능', () => {
    it('퇴장 버튼을 클릭하면 leaveRoom 함수를 호출해야 한다', () => {
      render(<PlayHeader />);

      const leaveButton = screen.getByRole('button', { name: '채팅방 퇴장' });
      fireEvent.click(leaveButton);

      expect(mockLeaveRoom).toHaveBeenCalledTimes(1);
    });

    it('퇴장 처리 중에는 퇴장 버튼이 비활성화되어야 한다', () => {
      vi.mocked(useLeaveRoom).mockReturnValue({
        leaveRoom: mockLeaveRoom,
        isPending: true,
      });

      render(<PlayHeader />);

      const leaveButton = screen.getByRole('button', { name: '채팅방 퇴장' });
      expect(leaveButton).toBeDisabled();
    });
  });

  describe('채팅방 이름 표시', () => {
    it('채팅방 정보를 불러오는 동안 스켈레톤을 렌더링해야 한다', () => {
      vi.mocked(useRoom).mockReturnValue({
        data: undefined,
        isPending: true,
        isError: false,
      } as unknown as ReturnType<typeof useRoom>);

      render(<PlayHeader />);

      expect(screen.getByTestId('room-name-skeleton')).toBeInTheDocument();
      expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    });

    it('채팅방 정보 조회가 완료되면 채팅방 이름을 렌더링해야 한다', () => {
      render(<PlayHeader />);

      expect(screen.getByRole('heading', { level: 1, name: mockRoom.name })).toBeInTheDocument();
    });

    it('채팅방 정보 조회에 실패하면 기본 제목을 렌더링해야 한다', () => {
      vi.mocked(useRoom).mockReturnValue({
        data: undefined,
        isPending: false,
        isError: true,
      } as unknown as ReturnType<typeof useRoom>);

      render(<PlayHeader />);

      expect(screen.getByRole('heading', { level: 1, name: '채팅방' })).toBeInTheDocument();
    });
  });

  describe('초대 코드 복사 기능', () => {
    it('채팅방 정보가 없으면 초대 코드 복사 버튼이 비활성화되어야 한다', () => {
      vi.mocked(useRoom).mockReturnValue({
        data: undefined,
        isPending: true,
        isError: false,
      } as unknown as ReturnType<typeof useRoom>);

      render(<PlayHeader />);

      expect(screen.getByRole('button', { name: '초대코드 복사' })).toBeDisabled();
    });

    it('초대 코드 복사가 완료되면 버튼에 복사 완료 상태를 표시해야 한다', () => {
      vi.mocked(useClipboard).mockReturnValue({
        isCopied: true,
        copy: mockCopy,
      });

      render(<PlayHeader />);

      expect(screen.getByRole('button', { name: '초대 코드 복사 완료' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: '초대코드 복사' })).not.toBeInTheDocument();
    });

    it('초대 코드 복사 버튼을 클릭하면 copy 함수를 호출해야 한다', () => {
      render(<PlayHeader />);

      fireEvent.click(screen.getByRole('button', { name: '초대코드 복사' }));

      expect(mockCopy).toHaveBeenCalledWith(mockRoom.inviteCode);
    });

    it('모바일 메뉴에서도 초대 코드를 복사할 수 있어야 한다', () => {
      render(<PlayHeader />);

      fireEvent.click(screen.getByRole('button', { name: '기타 기능 메뉴 열기' }));
      fireEvent.click(screen.getByText('초대코드 복사'));

      expect(mockCopy).toHaveBeenCalledWith(mockRoom.inviteCode);
    });

    it('초대 코드 복사에 성공하면 성공 토스트를 노출해야 한다', () => {
      render(<PlayHeader />);

      const params = vi.mocked(useClipboard).mock.calls[0]?.[0];
      params?.onSuccess?.();

      expect(toast.success).toHaveBeenCalledTimes(1);
    });

    it('초대 코드 복사에 실패하면 실패 토스트를 노출해야 한다', () => {
      render(<PlayHeader />);

      const params = vi.mocked(useClipboard).mock.calls[0]?.[0];
      params?.onError?.(new Error('복사 실패'));

      expect(toast.error).toHaveBeenCalledTimes(1);
    });
  });
});
