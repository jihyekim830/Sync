import { type RawUser, type User } from '@/entities/user/model/schema';

export const MOCK_USER_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
export const MOCK_USER_EMAIL = 'test@example.com';
export const MOCK_USER_NICKNAME = '철수';

export const MOCK_ANOTHER_USER_ID = 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22';
export const MOCK_ANOTHER_USER_EMAIL = 'another@example.com';
export const MOCK_ANOTHER_USER_NICKNAME = '영희';

export function createMockRawUser(overrides: Partial<RawUser> = {}): RawUser {
  return {
    id: MOCK_USER_ID,
    nickname: MOCK_USER_NICKNAME,
    email: MOCK_USER_EMAIL,
    profile_img: null,
    created_at: new Date('2026-07-22T00:00:00.000Z'),
    ...overrides,
  };
}

export function createMockUser(overrides: Partial<User> = {}): User {
  return {
    id: MOCK_USER_ID,
    nickname: MOCK_USER_NICKNAME,
    email: MOCK_USER_EMAIL,
    profileImg: null,
    createdAt: new Date('2026-07-22T00:00:00.000Z'),
    ...overrides,
  };
}
