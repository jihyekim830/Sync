import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';

import { useUserStore } from '@/entities/user/model/store';
import logoutAction from '@/features/logout/api/logoutAction';
import useLogout from '@/features/logout/lib/useLogout';
import { INTERNAL_SERVER_ERROR } from '@/shared/model/error';
import { toast } from '@/shared/ui/Toast';

const mockReplace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
  }),
}));

const mockQueryClientClear = vi.fn();
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({
    clear: mockQueryClientClear,
  }),
}));

vi.mock('@/features/logout/api/logoutAction', () => ({
  default: vi.fn(),
}));

vi.mock('@/shared/ui/Toast', () => ({
  toast: {
    error: vi.fn(),
  },
}));

const MOCK_USER = {
  id: 'user-123',
  nickname: 'testuser',
  email: 'test@example.com',
  profileImg: null,
  createdAt: new Date(),
};

describe('useLogout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useUserStore.setState({ user: MOCK_USER });
  });

  describe('로그아웃 성공', () => {
    beforeEach(() => {
      vi.mocked(logoutAction).mockResolvedValue({
        status: 'success',
        data: null,
        error: null,
      });
    });

    it('유저 상태 스토어를 초기화해야 한다', async () => {
      const { result } = renderHook(() => useLogout());

      await act(async () => {
        result.current.logout();
      });

      expect(useUserStore.getState().user).toBeNull();
    });

    it('TanStack Query 캐시를 초기화해야 한다', async () => {
      const { result } = renderHook(() => useLogout());

      await act(async () => {
        result.current.logout();
      });

      expect(mockQueryClientClear).toHaveBeenCalledTimes(1);
    });

    it('로그인 페이지(/login)로 리다이렉트해야 한다', async () => {
      const { result } = renderHook(() => useLogout());

      await act(async () => {
        result.current.logout();
      });

      expect(mockReplace).toHaveBeenCalledWith('/login');
    });
  });

  describe('로그아웃 실패', () => {
    beforeEach(() => {
      vi.mocked(logoutAction).mockResolvedValue({
        status: 'error',
        data: null,
        error: INTERNAL_SERVER_ERROR,
      });
    });

    it('로그아웃 액션 실패 시 오류 토스트 메시지를 표시해야 한다', async () => {
      const { result } = renderHook(() => useLogout());

      await act(async () => {
        result.current.logout();
      });

      expect(toast.error).toHaveBeenCalledWith(INTERNAL_SERVER_ERROR.message);
    });
  });
});
