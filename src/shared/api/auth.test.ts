import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthApiError, AuthSessionMissingError, type User } from '@supabase/supabase-js';

import { getAuthenticatedUser } from '@/shared/api/auth';
import { createServerClient } from '@/shared/lib/supabase/server';
import { AUTH_UNAUTHORIZED_ERROR, INTERNAL_SERVER_ERROR } from '@/shared/model/error';

vi.mock('@/shared/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}));

const MOCK_USER: User = {
  id: 'test-user-id',
  app_metadata: {},
  user_metadata: {},
  aud: 'authenticated',
  created_at: new Date().toISOString(),
};

describe('getAuthenticatedUser', () => {
  const getUserMock = vi.fn();
  const mockSupabase = {
    auth: {
      getUser: getUserMock,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createServerClient).mockResolvedValue(
      mockSupabase as unknown as Awaited<ReturnType<typeof createServerClient>>,
    );
  });

  it('유효한 세션이 존재하면 유저 정보를 반환한다', async () => {
    getUserMock.mockResolvedValue({
      data: { user: MOCK_USER },
      error: null,
    });

    const result = await getAuthenticatedUser();

    expect(result.user).toEqual(MOCK_USER);
    expect(result.error).toBeNull();
  });

  it('유효한 세션이 존재하지 않으면 인증 실패 에러를 반환한다', async () => {
    getUserMock.mockResolvedValue({
      data: { user: null },
      error: new AuthSessionMissingError(),
    });

    const result = await getAuthenticatedUser();

    expect(result.user).toBeNull();
    expect(result.error).toEqual(AUTH_UNAUTHORIZED_ERROR);
  });

  it('외부 서버 및 네트워크 오류가 발생하면 서버 에러를 반환한다', async () => {
    const serverError = new AuthApiError('Database connection failed', 500, 'unexpected_failure');
    getUserMock.mockResolvedValue({
      data: { user: null },
      error: serverError,
    });

    const result = await getAuthenticatedUser();

    expect(result.user).toBeNull();
    expect(result.error).toEqual(INTERNAL_SERVER_ERROR);
  });
});
