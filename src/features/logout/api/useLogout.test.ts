import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';

import logoutAction from '@/features/logout/api/logoutAction';
import useLogout from '@/features/logout/api/useLogout';
import { INTERNAL_SERVER_ERROR } from '@/shared/model/error';
import { toast } from '@/shared/ui/Toast';

const mockReplace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
  }),
}));

const mockClearClientState = vi.fn();
vi.mock('@/features/logout/model/clearClientState', () => ({
  default: () => mockClearClientState(),
}));

vi.mock('@/features/logout/api/logoutAction', () => ({
  default: vi.fn(),
}));

vi.mock('@/shared/ui/Toast', () => ({
  toast: {
    error: vi.fn(),
  },
}));

describe('useLogout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('로그아웃 성공', () => {
    beforeEach(() => {
      vi.mocked(logoutAction).mockResolvedValue({
        status: 'success',
        data: null,
        error: null,
      });
    });

    it('클라이언트 상태를 초기화해야 한다', async () => {
      const { result } = renderHook(() => useLogout());

      await act(async () => {
        result.current.logout();
      });

      expect(mockClearClientState).toHaveBeenCalledTimes(1);
    });

    it('로그인 페이지로 리다이렉트해야 한다', async () => {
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

    it('오류 토스트를 표시해야 한다', async () => {
      const { result } = renderHook(() => useLogout());

      await act(async () => {
        result.current.logout();
      });

      expect(toast.error).toHaveBeenCalledWith(INTERNAL_SERVER_ERROR.message);
    });

    it('클라이언트 상태를 초기화하지 않아야 한다', async () => {
      const { result } = renderHook(() => useLogout());

      await act(async () => {
        result.current.logout();
      });

      expect(mockClearClientState).not.toHaveBeenCalled();
    });
  });
});
