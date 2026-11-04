import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthApiError } from '@supabase/supabase-js';

import { selectUserById } from '@/entities/user/api/db-queries';
import { createMockRawUser } from '@/entities/user/model/mock';
import { type User } from '@/entities/user/model/schema';
import signupAction from '@/features/signup/api/signupAction';
import { MAX_NICKNAME_LENGTH, MIN_PASSWORD_LENGTH } from '@/features/signup/model/schema';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';
import {
  AUTH_USER_ALREADY_EXISTS_ERROR,
  ERROR_CODES,
  INTERNAL_SERVER_ERROR,
} from '@/shared/model/error';

const VALID_EMAIL = 'user@example.com';
const VALID_NICKNAME = 'testuser';
const VALID_PASSWORD = 'password123!';
const VALID_PASSWORD_CONFIRM = 'password123!';

const MOCK_RAW_USER = createMockRawUser({
  nickname: VALID_NICKNAME,
  email: VALID_EMAIL,
  created_at: new Date('2026-01-01T00:00:00.000Z'),
});

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

vi.mock('@/entities/user/api/db-queries', () => ({
  selectUserById: vi.fn(),
}));

function createValidFormData(): FormData {
  const formData = new FormData();
  formData.set('email', VALID_EMAIL);
  formData.set('nickname', VALID_NICKNAME);
  formData.set('password', VALID_PASSWORD);
  formData.set('passwordConfirm', VALID_PASSWORD_CONFIRM);
  return formData;
}

describe('signupAction', () => {
  const previousState: ActionState<User> = { status: 'idle', data: null, error: null };
  const signUp = vi.fn();
  const signOut = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { signUp, signOut },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
  });

  describe('입력값 검증', () => {
    it('이메일이 누락되거나 유효하지 않은 형식이면 에러를 반환해야 한다', async () => {
      const invalidEmails = ['', '   ', 'invalid-email'];

      for (const email of invalidEmails) {
        const formData = createValidFormData();
        formData.set('email', email);

        const result = await signupAction(previousState, formData);

        expect(result).toMatchObject({
          status: 'error',
          data: null,
          error: {
            code: ERROR_CODES.REQUEST.INPUT_INVALID,
          },
        });
      }

      expect(signUp).not.toHaveBeenCalled();
    });

    it('닉네임이 누락되었거나 최대 글자 수를 초과하면 에러를 반환해야 한다', async () => {
      const invalidNicknames = ['', '   ', 'a'.repeat(MAX_NICKNAME_LENGTH + 1)];

      for (const nickname of invalidNicknames) {
        const formData = createValidFormData();
        formData.set('nickname', nickname);

        const result = await signupAction(previousState, formData);

        expect(result).toMatchObject({
          status: 'error',
          data: null,
          error: {
            code: ERROR_CODES.REQUEST.INPUT_INVALID,
          },
        });
      }

      expect(signUp).not.toHaveBeenCalled();
    });

    it('비밀번호가 누락되었거나 최소 글자 수 미만이면 에러를 반환해야 한다', async () => {
      const invalidPasswords = ['', '   ', 'a'.repeat(MIN_PASSWORD_LENGTH - 1)];

      for (const password of invalidPasswords) {
        const formData = createValidFormData();
        formData.set('password', password);
        formData.set('passwordConfirm', password);

        const result = await signupAction(previousState, formData);

        expect(result).toMatchObject({
          status: 'error',
          data: null,
          error: {
            code: ERROR_CODES.REQUEST.INPUT_INVALID,
          },
        });
      }

      expect(signUp).not.toHaveBeenCalled();
    });

    it('비밀번호 확인이 누락되었거나 비밀번호와 일치하지 않으면 에러를 반환해야 한다', async () => {
      const invalidConfirms = ['', '   ', 'different-password'];

      for (const passwordConfirm of invalidConfirms) {
        const formData = createValidFormData();
        formData.set('passwordConfirm', passwordConfirm);

        const result = await signupAction(previousState, formData);

        expect(result).toMatchObject({
          status: 'error',
          data: null,
          error: {
            code: ERROR_CODES.REQUEST.INPUT_INVALID,
          },
        });
      }

      expect(signUp).not.toHaveBeenCalled();
    });
  });

  describe('회원가입 성공', () => {
    it('회원가입에 성공하면 유저 정보를 반환해야 한다', async () => {
      signUp.mockResolvedValue({
        data: { user: { id: MOCK_RAW_USER.id } },
        error: null,
      });
      vi.mocked(selectUserById).mockResolvedValue({
        data: MOCK_RAW_USER,
        error: null,
      });

      const formData = createValidFormData();
      const result = await signupAction(previousState, formData);

      expect(signUp).toHaveBeenCalledWith({
        email: VALID_EMAIL,
        password: VALID_PASSWORD,
        options: {
          data: {
            nickname: VALID_NICKNAME,
          },
        },
      });
      expect(selectUserById).toHaveBeenCalledWith({ id: MOCK_RAW_USER.id });
      expect(result).toEqual({
        status: 'success',
        data: {
          id: MOCK_RAW_USER.id,
          nickname: MOCK_RAW_USER.nickname,
          email: MOCK_RAW_USER.email,
          profileImg: MOCK_RAW_USER.profile_img,
          createdAt: MOCK_RAW_USER.created_at,
        },
        error: null,
      });
    });
  });

  describe('회원가입 실패', () => {
    it('회원가입에 실패하면 에러를 반환해야 한다', async () => {
      signUp.mockResolvedValue({
        data: { user: null },
        error: new AuthApiError('User already registered', 422, 'user_already_exists'),
      });

      const formData = createValidFormData();
      const result = await signupAction(previousState, formData);

      expect(result).toMatchObject({
        status: 'error',
        data: null,
        error: AUTH_USER_ALREADY_EXISTS_ERROR,
      });
    });

    it('가입 후 유저 정보 조회에 실패하면 에러를 반환해야 한다', async () => {
      signUp.mockResolvedValue({
        data: { user: { id: MOCK_RAW_USER.id } },
        error: null,
      });
      vi.mocked(selectUserById).mockResolvedValue({
        data: null,
        error: { message: 'DB connection error' },
      });

      const formData = createValidFormData();
      const result = await signupAction(previousState, formData);

      expect(result).toEqual({
        status: 'error',
        data: null,
        error: INTERNAL_SERVER_ERROR,
      });
    });
  });
});
