import { useActionState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { createMockUser } from '@/entities/user/model/mock';
import { useUserStore } from '@/entities/user/model/store';
import LoginForm from '@/features/login/ui/LoginForm';
import { AUTH_REDIRECT_REASON } from '@/shared/model/auth';
import { AUTH_SESSION_EXPIRED_ERROR, ERROR_CODES } from '@/shared/model/error';
import { toast } from '@/shared/ui/Toast';

const VALID_EMAIL = 'user@example.com';
const VALID_PASSWORD = 'password123!';

const replace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace,
  }),
}));

const mockResetClientState = vi.fn();
vi.mock('@/shared/lib/client-state', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/lib/client-state')>();
  return {
    ...actual,
    resetClientState: () => mockResetClientState(),
  };
});

vi.mock('@/shared/ui/Toast', () => ({
  toast: {
    info: vi.fn(),
  },
}));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useActionState: vi.fn(),
  };
});

describe('LoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useUserStore.getState().clearUser();
    vi.mocked(useActionState).mockReturnValue([
      { status: 'idle', data: null, error: null },
      vi.fn(),
      false,
    ]);
  });

  describe('정보 입력 상태에 따른 버튼 활성화 여부', () => {
    it('이메일과 비밀번호를 모두 입력하면 로그인 버튼을 활성화한다', () => {
      render(<LoginForm />);

      fireEvent.input(screen.getByLabelText('이메일'), { target: { value: VALID_EMAIL } });
      fireEvent.input(screen.getByLabelText('비밀번호'), { target: { value: VALID_PASSWORD } });

      expect(screen.getByRole('button', { name: '로그인' })).toBeEnabled();
    });
  });

  describe('진행 상태 및 에러 피드백', () => {
    it('로그인이 진행 중이면 입력 필드와 버튼을 비활성화하고 로딩 문구를 표시한다', () => {
      const isPending = true;

      vi.mocked(useActionState).mockReturnValue([
        { status: 'idle', data: null, error: null },
        vi.fn(),
        isPending,
      ]);

      render(<LoginForm />);

      expect(screen.getByLabelText('이메일')).toBeDisabled();
      expect(screen.getByLabelText('비밀번호')).toBeDisabled();
      expect(screen.getByRole('button', { name: '로그인 중' })).toBeDisabled();
    });

    it('로그인 실패 시 에러 메시지를 표시하고 입력창에 에러 스타일을 적용한다', () => {
      vi.mocked(useActionState).mockReturnValue([
        {
          status: 'error',
          data: null,
          error: {
            code: ERROR_CODES.REQUEST.INPUT_INVALID,
            message: '에러 발생',
          },
        },
        vi.fn(),
        false,
      ]);

      render(<LoginForm />);

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByLabelText('이메일')).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByLabelText('비밀번호')).toHaveAttribute('aria-invalid', 'true');
    });

    it('로그인 성공 시 유저 정보를 스토어에 저장하고 대시보드로 리다이렉트한다', () => {
      const mockUser = createMockUser({ email: VALID_EMAIL });

      vi.mocked(useActionState).mockReturnValue([
        { status: 'success', data: mockUser, error: null },
        vi.fn(),
        false,
      ]);

      render(<LoginForm />);

      expect(useUserStore.getState().user).toEqual(mockUser);
      expect(replace).toHaveBeenCalledWith('/dashboard');
    });
  });

  describe('세션 만료로 진입 시 처리', () => {
    it('클라이언트 상태를 초기화해야 한다', () => {
      render(<LoginForm reason={AUTH_REDIRECT_REASON.SESSION_EXPIRED} />);

      expect(mockResetClientState).toHaveBeenCalledTimes(1);
    });

    it('안내 토스트를 표시해야 한다', () => {
      render(<LoginForm reason={AUTH_REDIRECT_REASON.SESSION_EXPIRED} />);

      expect(toast.info).toHaveBeenCalledWith(AUTH_SESSION_EXPIRED_ERROR.message);
    });

    it('URL에서 진입 사유 파라미터를 제거해야 한다', () => {
      const replaceStateSpy = vi.spyOn(window.history, 'replaceState');

      render(<LoginForm reason={AUTH_REDIRECT_REASON.SESSION_EXPIRED} />);

      expect(replaceStateSpy).toHaveBeenCalledWith(null, '', '/login');
    });
  });
});
