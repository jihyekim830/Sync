import { beforeEach, describe, expect, it, vi } from 'vitest';

import { selectUserById } from '@/entities/user/api/db-queries';
import { createMockRawUser } from '@/entities/user/model/mock';
import { type User } from '@/entities/user/model/schema';
import loginAction from '@/features/login/api/loginAction';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';
import {
  AUTH_CREDENTIALS_INVALID_ERROR,
  ERROR_CODES,
  INTERNAL_SERVER_ERROR,
} from '@/shared/model/error';

const VALID_EMAIL = 'user@example.com';
const VALID_PASSWORD = 'valid-password';

const MOCK_RAW_USER = createMockRawUser({
  email: VALID_EMAIL,
  profile_img: 'https://example.com/avatar.png',
  created_at: new Date('2026-01-01T00:00:00.000Z'),
});

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

vi.mock('@/entities/user/api/db-queries', () => ({
  selectUserById: vi.fn(),
}));

describe('loginAction', () => {
  const previousState: ActionState<User> = { status: 'idle', data: null, error: null };
  const signInWithPassword = vi.fn();
  const signOut = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { signInWithPassword, signOut },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>);
  });

  describe('입력값 검증', () => {
    it.each([null, '', '   '])(
      '이메일이 %p이면 인증 요청 없이 에러를 반환해야 한다',
      async (email) => {
        const formData = new FormData();
        formData.set('password', VALID_PASSWORD);
        if (email !== null) formData.set('email', email);

        const result = await loginAction(previousState, formData);

        expect(result).toMatchObject({
          status: 'error',
          data: null,
          error: {
            code: ERROR_CODES.REQUEST.INPUT_INVALID,
          },
        });
        expect(signInWithPassword).not.toHaveBeenCalled();
      },
    );

    it.each([null, '', '   '])(
      '비밀번호가 %p이면 인증 요청 없이 에러를 반환해야 한다',
      async (password) => {
        const formData = new FormData();
        formData.set('email', VALID_EMAIL);
        if (password !== null) formData.set('password', password);

        const result = await loginAction(previousState, formData);

        expect(result).toMatchObject({
          status: 'error',
          data: null,
          error: {
            code: ERROR_CODES.REQUEST.INPUT_INVALID,
          },
        });
        expect(signInWithPassword).not.toHaveBeenCalled();
      },
    );
  });

  describe('로그인 성공', () => {
    it('인증에 성공하면 유저 정보를 반환해야 한다', async () => {
      signInWithPassword.mockResolvedValue({
        data: { user: { id: MOCK_RAW_USER.id } },
        error: null,
      });
      vi.mocked(selectUserById).mockResolvedValue({
        data: MOCK_RAW_USER,
        error: null,
      });

      const formData = new FormData();
      formData.set('email', VALID_EMAIL);
      formData.set('password', VALID_PASSWORD);

      const result = await loginAction(previousState, formData);

      expect(signInWithPassword).toHaveBeenCalledWith({
        email: VALID_EMAIL,
        password: VALID_PASSWORD,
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

  describe('로그인 실패', () => {
    it('인증에 실패하면 에러를 반환해야 한다', async () => {
      signInWithPassword.mockResolvedValue({
        data: { user: null },
        error: { message: 'Invalid login credentials' },
      });

      const formData = new FormData();
      formData.set('email', VALID_EMAIL);
      formData.set('password', VALID_PASSWORD);

      const result = await loginAction(previousState, formData);

      expect(result).toEqual({
        status: 'error',
        data: null,
        error: AUTH_CREDENTIALS_INVALID_ERROR,
      });
    });

    it('유저 정보 조회에 실패하면 에러를 반환하고 로그아웃해야 한다', async () => {
      signInWithPassword.mockResolvedValue({
        data: { user: { id: MOCK_RAW_USER.id } },
        error: null,
      });
      vi.mocked(selectUserById).mockResolvedValue({
        data: null,
        error: { message: 'DB connection error' },
      });

      const formData = new FormData();
      formData.set('email', VALID_EMAIL);
      formData.set('password', VALID_PASSWORD);

      const result = await loginAction(previousState, formData);

      expect(result).toEqual({
        status: 'error',
        data: null,
        error: INTERNAL_SERVER_ERROR,
      });
      expect(signOut).toHaveBeenCalledTimes(1);
    });

    it('유저 정보가 존재하지 않으면 에러를 반환하고 로그아웃해야 한다', async () => {
      signInWithPassword.mockResolvedValue({
        data: { user: { id: MOCK_RAW_USER.id } },
        error: null,
      });
      vi.mocked(selectUserById).mockResolvedValue({
        data: null,
        error: null,
      });

      const formData = new FormData();
      formData.set('email', VALID_EMAIL);
      formData.set('password', VALID_PASSWORD);

      const result = await loginAction(previousState, formData);

      expect(result).toEqual({
        status: 'error',
        data: null,
        error: INTERNAL_SERVER_ERROR,
      });
      expect(signOut).toHaveBeenCalledTimes(1);
    });
  });
});
