import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';

import deleteAccountAction from '@/features/delete-account/api/deleteAccountAction';
import useDeleteAccount from '@/features/delete-account/api/useDeleteAccount';
import { INTERNAL_SERVER_ERROR } from '@/shared/model/error';
import { toast } from '@/shared/ui/Toast';

const mockReplace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
  }),
}));

const mockResetClientState = vi.fn();
vi.mock('@/shared/lib/client-state', () => ({
  resetClientState: () => mockResetClientState(),
}));

vi.mock('@/features/delete-account/api/deleteAccountAction', () => ({
  default: vi.fn(),
}));

vi.mock('@/shared/ui/Toast', () => ({
  toast: {
    error: vi.fn(),
  },
}));

describe('useDeleteAccount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('회원탈퇴 성공', () => {
    beforeEach(() => {
      vi.mocked(deleteAccountAction).mockResolvedValue({
        status: 'success',
        data: null,
        error: null,
      });
    });

    it('클라이언트 상태를 초기화해야 한다', async () => {
      const { result } = renderHook(() => useDeleteAccount());

      await act(async () => {
        result.current.deleteAccount();
      });

      expect(mockResetClientState).toHaveBeenCalledTimes(1);
    });

    it('로그인 페이지로 리다이렉트해야 한다', async () => {
      const { result } = renderHook(() => useDeleteAccount());

      await act(async () => {
        result.current.deleteAccount();
      });

      expect(mockReplace).toHaveBeenCalledWith('/login');
    });
  });

  describe('회원탈퇴 실패', () => {
    beforeEach(() => {
      vi.mocked(deleteAccountAction).mockResolvedValue({
        status: 'error',
        data: null,
        error: INTERNAL_SERVER_ERROR,
      });
    });

    it('오류 토스트를 표시해야 한다', async () => {
      const { result } = renderHook(() => useDeleteAccount());

      await act(async () => {
        result.current.deleteAccount();
      });

      expect(toast.error).toHaveBeenCalledWith(INTERNAL_SERVER_ERROR.message);
    });

    it('클라이언트 상태를 초기화하거나 리다이렉트하지 않아야 한다', async () => {
      const { result } = renderHook(() => useDeleteAccount());

      await act(async () => {
        result.current.deleteAccount();
      });

      expect(mockResetClientState).not.toHaveBeenCalled();
      expect(mockReplace).not.toHaveBeenCalled();
    });
  });
});
