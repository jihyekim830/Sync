import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';

import { MOCK_ROOM_ID } from '@/entities/room-member/model/mock';
import { ROOM_MEMBER_BROADCAST_EVENT } from '@/entities/room-member/model/types';
import { createMockUser, MOCK_USER_ID } from '@/entities/user/model/mock';
import { useUserStore } from '@/entities/user/model/store';
import leaveRoomAction from '@/features/leave-room/api/leaveRoomAction';
import useLeaveRoom from '@/features/leave-room/api/useLeaveRoom';
import { INTERNAL_SERVER_ERROR } from '@/shared/model/error';
import { toast } from '@/shared/ui/Toast';

const mockReplace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
  }),
}));

const mockClearRoomClientState = vi.fn();
vi.mock('@/features/leave-room/model/clearRoomClientState', () => ({
  default: (roomId: string) => mockClearRoomClientState(roomId),
}));

vi.mock('@/features/leave-room/api/leaveRoomAction', () => ({
  default: vi.fn(),
}));

const mockSend = vi.fn();
vi.mock('@/entities/room-member/model/store', () => ({
  useRoomMemberChannelStore: {
    getState: vi.fn(() => ({
      channel: {
        send: mockSend,
      },
    })),
  },
}));

vi.mock('@/shared/ui/Toast', () => ({
  toast: {
    error: vi.fn(),
  },
}));

describe('useLeaveRoom', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useUserStore.setState({ user: createMockUser() });
  });

  describe('채팅방 퇴장 성공', () => {
    beforeEach(() => {
      vi.mocked(leaveRoomAction).mockResolvedValue({
        status: 'success',
        data: null,
        error: null,
      });
    });

    it('MEMBER_LEFT 이벤트를 브로드캐스트해야 한다', async () => {
      const { result } = renderHook(() => useLeaveRoom(MOCK_ROOM_ID));

      await act(async () => {
        result.current.leaveRoom();
      });

      expect(mockSend).toHaveBeenCalledWith({
        type: 'broadcast',
        event: ROOM_MEMBER_BROADCAST_EVENT.MEMBER_LEFT,
        payload: { userId: MOCK_USER_ID },
      });
    });

    it('클라이언트 상태를 초기화해야 한다', async () => {
      const { result } = renderHook(() => useLeaveRoom(MOCK_ROOM_ID));

      await act(async () => {
        result.current.leaveRoom();
      });

      expect(mockClearRoomClientState).toHaveBeenCalledWith(MOCK_ROOM_ID);
    });

    it('대시보드 페이지로 리다이렉트해야 한다', async () => {
      const { result } = renderHook(() => useLeaveRoom(MOCK_ROOM_ID));

      await act(async () => {
        result.current.leaveRoom();
      });

      expect(mockReplace).toHaveBeenCalledWith('/dashboard');
    });
  });

  describe('채팅방 퇴장 실패', () => {
    beforeEach(() => {
      vi.mocked(leaveRoomAction).mockResolvedValue({
        status: 'error',
        data: null,
        error: INTERNAL_SERVER_ERROR,
      });
    });

    it('오류 토스트를 표시해야 한다', async () => {
      const { result } = renderHook(() => useLeaveRoom(MOCK_ROOM_ID));

      await act(async () => {
        result.current.leaveRoom();
      });

      expect(toast.error).toHaveBeenCalledWith(INTERNAL_SERVER_ERROR.message);
    });
  });
});
