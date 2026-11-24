'use server';

import { selectUserById } from '@/entities/user/api/db-queries';
import { type User } from '@/entities/user/model/schema';
import { TESTER, type Tester } from '@/features/login/model/types';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';
import { INTERNAL_SERVER_ERROR } from '@/shared/model/error';

export default async function testLoginAction(tester: Tester): Promise<ActionState<User>> {
  const { email, password } = getTesterCredentials(tester);

  const supabase = await createServerClient();
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (authError) {
    console.error('[Auth Error in test login]:', {
      tester,
      error: authError,
    });
    return {
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    };
  }

  const { data: userData, error: userError } = await selectUserById({ id: authData.user.id });
  if (userError) {
    console.error('[DB Error in fetching user info]:', {
      userId: authData.user.id,
      error: userError,
    });
    await supabase.auth.signOut();
    return {
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    };
  }

  if (!userData) {
    console.error('[Data Integrity Error: User profile missing in public.users]:', {
      userId: authData.user.id,
      email: authData.user.email,
    });
    await supabase.auth.signOut();
    return {
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    };
  }

  return {
    status: 'success',
    data: {
      id: userData.id,
      nickname: userData.nickname,
      email: userData.email,
      profileImg: userData.profile_img,
      createdAt: userData.created_at,
    },
    error: null,
  };
}

function getTesterCredentials(tester: Tester) {
  switch (tester) {
    case TESTER.TESTER_1:
      return {
        email: process.env.TEST_USER_1_EMAIL!,
        password: process.env.TEST_USER_1_PASSWORD!,
      };
    case TESTER.TESTER_2:
      return {
        email: process.env.TEST_USER_2_EMAIL!,
        password: process.env.TEST_USER_2_PASSWORD!,
      };
  }
}
