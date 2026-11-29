import { vi } from 'vitest';
import { AuthSessionMissingError, type User } from '@supabase/supabase-js';

import { createServerClient } from '@/shared/lib/supabase/server';

export const MOCK_SUPABASE_URL = 'https://project-ref.supabase.co';

export function createMockAuthUser(overrides: Partial<User> = {}): User {
  return {
    id: 'test-user-id',
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

export function mockUserSession(userId: string | null) {
  vi.mocked(createServerClient).mockResolvedValue({
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: userId ? { id: userId } : null },
        error: userId ? null : new AuthSessionMissingError(),
      })),
    },
  } as unknown as Awaited<ReturnType<typeof createServerClient>>);
}
