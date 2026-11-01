import { useActionState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { type User } from '@/entities/user/model/schema';
import { useUserStore } from '@/entities/user/model/store';
import { MAX_NICKNAME_LENGTH, MIN_PASSWORD_LENGTH } from '@/features/signup/model/schema';
import SignupForm from '@/features/signup/ui/SignupForm';
import { ERROR_CODES } from '@/shared/model/error';

const VALID_EMAIL = 'user@example.com';
const VALID_NICKNAME = 'testuser';
const OVER_LENGTH_NICKNAME = 'a'.repeat(MAX_NICKNAME_LENGTH + 1);
const VALID_PASSWORD = 'password123!';
const SHORT_PASSWORD = 'a'.repeat(MIN_PASSWORD_LENGTH - 1);
const VALID_PASSWORD_CONFIRM = 'password123!';
const INVALID_PASSWORD_CONFIRM = 'different123!';

const replace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace,
  }),
}));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useActionState: vi.fn(),
  };
});

describe('SignupForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useUserStore.getState().clearUser();
    vi.mocked(useActionState).mockReturnValue([
      { status: 'idle', data: null, error: null },
      vi.fn(),
      false,
    ]);
  });

  describe('회원가입 버튼 활성화', () => {
    it('필수 입력 항목 중 하나라도 누락되면 회원가입 버튼이 비활성화되어야 한다', () => {
      render(<SignupForm />);

      fireEvent.input(screen.getByLabelText('이메일'), { target: { value: VALID_EMAIL } });
      fireEvent.input(screen.getByLabelText('닉네임'), { target: { value: VALID_NICKNAME } });
      fireEvent.input(screen.getByLabelText('비밀번호'), { target: { value: VALID_PASSWORD } });
      // 비밀번호 확인 미입력

      expect(screen.getByRole('button', { name: '회원가입' })).toBeDisabled();
    });

    it('닉네임이 글자 수 제한을 초과하면 회원가입 버튼이 비활성화되어야 한다', () => {
      render(<SignupForm />);

      fireEvent.input(screen.getByLabelText('이메일'), { target: { value: VALID_EMAIL } });
      fireEvent.input(screen.getByLabelText('닉네임'), { target: { value: OVER_LENGTH_NICKNAME } });
      fireEvent.input(screen.getByLabelText('비밀번호'), { target: { value: VALID_PASSWORD } });
      fireEvent.input(screen.getByLabelText('비밀번호 확인'), {
        target: { value: VALID_PASSWORD_CONFIRM },
      });

      expect(screen.getByRole('button', { name: '회원가입' })).toBeDisabled();
    });

    it('비밀번호가 최소 글자 수 미만이면 회원가입 버튼이 비활성화되어야 한다', () => {
      render(<SignupForm />);

      fireEvent.input(screen.getByLabelText('이메일'), { target: { value: VALID_EMAIL } });
      fireEvent.input(screen.getByLabelText('닉네임'), { target: { value: VALID_NICKNAME } });
      fireEvent.input(screen.getByLabelText('비밀번호'), { target: { value: SHORT_PASSWORD } });
      fireEvent.input(screen.getByLabelText('비밀번호 확인'), {
        target: { value: SHORT_PASSWORD },
      });

      expect(screen.getByRole('button', { name: '회원가입' })).toBeDisabled();
    });

    it('비밀번호와 비밀번호 확인이 일치하지 않으면 회원가입 버튼이 비활성화되어야 한다', () => {
      render(<SignupForm />);

      fireEvent.input(screen.getByLabelText('이메일'), { target: { value: VALID_EMAIL } });
      fireEvent.input(screen.getByLabelText('닉네임'), { target: { value: VALID_NICKNAME } });
      fireEvent.input(screen.getByLabelText('비밀번호'), { target: { value: VALID_PASSWORD } });
      fireEvent.input(screen.getByLabelText('비밀번호 확인'), {
        target: { value: INVALID_PASSWORD_CONFIRM },
      });

      expect(screen.getByRole('button', { name: '회원가입' })).toBeDisabled();
    });

    it('모든 정보가 올바르게 입력되면 회원가입 버튼이 활성화되어야 한다', () => {
      render(<SignupForm />);

      fireEvent.input(screen.getByLabelText('이메일'), { target: { value: VALID_EMAIL } });
      fireEvent.input(screen.getByLabelText('닉네임'), { target: { value: VALID_NICKNAME } });
      fireEvent.input(screen.getByLabelText('비밀번호'), { target: { value: VALID_PASSWORD } });
      fireEvent.input(screen.getByLabelText('비밀번호 확인'), {
        target: { value: VALID_PASSWORD_CONFIRM },
      });

      expect(screen.getByRole('button', { name: '회원가입' })).toBeEnabled();
    });
  });

  describe('진행 상태 피드백', () => {
    it('회원가입 요청이 진행 중이면 모든 입력 필드와 회원가입 버튼을 비활성화해야 한다', () => {
      const isPending = true;

      vi.mocked(useActionState).mockReturnValue([
        { status: 'idle', data: null, error: null },
        vi.fn(),
        isPending,
      ]);

      render(<SignupForm />);

      expect(screen.getByLabelText('이메일')).toBeDisabled();
      expect(screen.getByLabelText('닉네임')).toBeDisabled();
      expect(screen.getByLabelText('비밀번호')).toBeDisabled();
      expect(screen.getByLabelText('비밀번호 확인')).toBeDisabled();
      expect(screen.getByRole('button', { name: '회원가입 중' })).toBeDisabled();
    });

    it('회원가입 요청이 진행 중이면 회원가입 버튼에 로딩 상태를 표시해야 한다', () => {
      const isPending = true;

      vi.mocked(useActionState).mockReturnValue([
        { status: 'idle', data: null, error: null },
        vi.fn(),
        isPending,
      ]);

      render(<SignupForm />);

      const submitButton = screen.getByRole('button', { name: '회원가입 중' });
      expect(submitButton).toBeInTheDocument();
    });
  });

  describe('에러 및 성공 피드백', () => {
    it('회원가입 실패 시 에러를 표시해야 한다', () => {
      vi.mocked(useActionState).mockReturnValue([
        {
          status: 'error',
          data: null,
          error: {
            code: ERROR_CODES.REQUEST.INPUT_INVALID,
            message: '이미 등록된 이메일입니다.',
          },
        },
        vi.fn(),
        false,
      ]);

      render(<SignupForm />);

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('이미 등록된 이메일입니다.')).toBeInTheDocument();
      expect(screen.getByLabelText('이메일')).toHaveAttribute('aria-invalid', 'true');
    });

    it('회원가입 성공 시 대시보드 페이지로 이동해야 한다', () => {
      const mockUser: User = {
        id: 'user-123',
        nickname: VALID_NICKNAME,
        email: VALID_EMAIL,
        profileImg: null,
        createdAt: new Date(),
      };

      vi.mocked(useActionState).mockReturnValue([
        { status: 'success', data: mockUser, error: null },
        vi.fn(),
        false,
      ]);

      render(<SignupForm />);

      expect(useUserStore.getState().user).toEqual(mockUser);
      expect(replace).toHaveBeenCalledWith('/dashboard');
    });
  });
});
