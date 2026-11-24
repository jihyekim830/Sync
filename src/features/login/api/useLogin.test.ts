import { useActionState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

import { createMockUser } from '@/entities/user/model/mock';
import { useUserStore } from '@/entities/user/model/store';
import testLoginAction from '@/features/login/api/testLoginAction';
import useLogin from '@/features/login/api/useLogin';
import { TESTER } from '@/features/login/model/types';
import { AUTH_CREDENTIALS_INVALID_ERROR, INTERNAL_SERVER_ERROR } from '@/shared/model/error';
import { toast } from '@/shared/ui/Toast';

const MOCK_USER = createMockUser();
const replace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace,
  }),
}));

vi.mock('@/shared/ui/Toast', () => ({
  toast: {
    error: vi.fn(),
  },
}));

vi.mock('@/features/login/api/testLoginAction', () => ({
  default: vi.fn(),
}));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useActionState: vi.fn(),
  };
});

describe('useLogin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useUserStore.getState().clearUser();
    vi.mocked(useActionState).mockReturnValue([
      { status: 'idle', data: null, error: null },
      vi.fn(),
      false,
    ]);
  });

  describe('이메일 로그인', () => {
    it('로그인 성공 시 유저 정보를 스토어에 저장하고 대시보드로 리다이렉트한다', () => {
      vi.mocked(useActionState).mockReturnValue([
        { status: 'success', data: MOCK_USER, error: null },
        vi.fn(),
        false,
      ]);

      renderHook(() => useLogin());

      expect(useUserStore.getState().user).toEqual(MOCK_USER);
      expect(replace).toHaveBeenCalledWith('/dashboard');
    });

    it('로그인 실패 시 에러 메시지를 반환한다', () => {
      vi.mocked(useActionState).mockReturnValue([
        {
          status: 'error',
          data: null,
          error: AUTH_CREDENTIALS_INVALID_ERROR,
        },
        vi.fn(),
        false,
      ]);

      const { result } = renderHook(() => useLogin());

      expect(result.current.errorMessage).toBe(AUTH_CREDENTIALS_INVALID_ERROR.message);
    });

    it('로그인 진행 중이면 로그인 pending 상태를 활성화한다', () => {
      vi.mocked(useActionState).mockReturnValue([
        { status: 'idle', data: null, error: null },
        vi.fn(),
        true,
      ]);

      const { result } = renderHook(() => useLogin());

      expect(result.current.isLoginPending).toBe(true);
    });
  });

  describe('테스트 계정 로그인', () => {
    it('로그인 성공 시 유저 정보를 스토어에 저장하고 대시보드로 리다이렉트한다', async () => {
      vi.mocked(testLoginAction).mockResolvedValue({
        status: 'success',
        data: MOCK_USER,
        error: null,
      });

      const { result } = renderHook(() => useLogin());

      act(() => {
        result.current.testLogin(TESTER.TESTER_1);
      });

      await waitFor(() => {
        expect(testLoginAction).toHaveBeenCalledWith(TESTER.TESTER_1);
        expect(useUserStore.getState().user).toEqual(MOCK_USER);
        expect(replace).toHaveBeenCalledWith('/dashboard');
      });
    });

    it('로그인 실패 시 오류 토스트를 표시한다', async () => {
      vi.mocked(testLoginAction).mockResolvedValue({
        status: 'error',
        data: null,
        error: INTERNAL_SERVER_ERROR,
      });

      const { result } = renderHook(() => useLogin());

      act(() => {
        result.current.testLogin(TESTER.TESTER_2);
      });

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(INTERNAL_SERVER_ERROR.message);
        expect(result.current.errorMessage).toBeNull();
      });
    });

    it('로그인 진행 중이면 로그인 pending 상태를 활성화한다', async () => {
      vi.mocked(testLoginAction).mockImplementation(() => new Promise(() => {}));

      const { result } = renderHook(() => useLogin());

      act(() => {
        result.current.testLogin(TESTER.TESTER_1);
      });

      await waitFor(() => {
        expect(result.current.isLoginPending).toBe(true);
      });
    });
  });
});
