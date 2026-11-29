import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import useLogin from '@/features/login/api/useLogin';
import { TESTER } from '@/features/login/model/types';
import LoginForm from '@/features/login/ui/LoginForm';
import { AUTH_REDIRECT_REASON } from '@/shared/model/auth';
import { AUTH_SESSION_EXPIRED_ERROR } from '@/shared/model/error';
import { toast } from '@/shared/ui/Toast';

const VALID_EMAIL = 'user@example.com';
const VALID_PASSWORD = 'password123!';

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

vi.mock('@/features/login/api/useLogin', () => ({
  default: vi.fn(),
}));

describe('LoginForm', () => {
  const formAction = vi.fn();
  const testLogin = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useLogin).mockReturnValue({
      errorMessage: null,
      isEmailLoginPending: false,
      isLoginPending: false,
      formAction,
      testLogin,
    });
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
    it('이메일 로그인이 진행 중이면 입력 필드와 모든 버튼을 비활성화하고 로딩 문구를 표시한다', () => {
      vi.mocked(useLogin).mockReturnValue({
        errorMessage: null,
        isEmailLoginPending: true,
        isLoginPending: true,
        formAction,
        testLogin,
      });

      render(<LoginForm />);

      expect(screen.getByLabelText('이메일')).toBeDisabled();
      expect(screen.getByLabelText('비밀번호')).toBeDisabled();
      expect(screen.getByRole('button', { name: '로그인 중' })).toBeDisabled();
      expect(screen.getByRole('button', { name: '테스트 1 계정으로 로그인' })).toBeDisabled();
      expect(screen.getByRole('button', { name: '테스트 2 계정으로 로그인' })).toBeDisabled();
    });

    it('로그인 진행 중이면 입력 필드와 모든 버튼을 비활성화한다', () => {
      vi.mocked(useLogin).mockReturnValue({
        errorMessage: null,
        isEmailLoginPending: false,
        isLoginPending: true,
        formAction,
        testLogin,
      });

      render(<LoginForm />);

      expect(screen.getByLabelText('이메일')).toBeDisabled();
      expect(screen.getByLabelText('비밀번호')).toBeDisabled();
      expect(screen.getByRole('button', { name: '로그인' })).toBeDisabled();
      expect(screen.getByRole('button', { name: '테스트 1 계정으로 로그인' })).toBeDisabled();
      expect(screen.getByRole('button', { name: '테스트 2 계정으로 로그인' })).toBeDisabled();
    });

    it('이메일 로그인 실패 시 에러 메시지를 표시하고 입력창에 에러 스타일을 적용한다', () => {
      vi.mocked(useLogin).mockReturnValue({
        errorMessage: '에러 발생',
        isEmailLoginPending: false,
        isLoginPending: false,
        formAction,
        testLogin,
      });

      render(<LoginForm />);

      expect(screen.getByRole('alert')).toHaveTextContent('에러 발생');
      expect(screen.getByLabelText('이메일')).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByLabelText('비밀번호')).toHaveAttribute('aria-invalid', 'true');
    });
  });

  describe('테스트 계정 로그인', () => {
    it.each([
      { buttonName: '테스트 1 계정으로 로그인', tester: TESTER.TESTER_1 },
      { buttonName: '테스트 2 계정으로 로그인', tester: TESTER.TESTER_2 },
    ])('$buttonName 클릭 시 $tester로 테스트 로그인을 요청한다', ({ buttonName, tester }) => {
      render(<LoginForm />);

      fireEvent.click(screen.getByRole('button', { name: buttonName }));

      expect(testLogin).toHaveBeenCalledWith(tester);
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
