'use server';

import { selectUserById } from '@/entities/user/api/db-queries';
import { type User } from '@/entities/user/model/schema';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';
import {
  AUTH_CREDENTIALS_INVALID_ERROR,
  ERROR_CODES,
  INTERNAL_SERVER_ERROR,
} from '@/shared/model/error';

const ERROR_MESSAGE = {
  email: '이메일을 입력해 주세요.',
  password: '비밀번호를 입력해 주세요.',
};

export default async function loginAction(
  _previousState: ActionState<User>,
  formData: FormData,
): Promise<ActionState<User>> {
  const email = String(formData.get('email') || '').trim();
  if (!email) {
    return {
      status: 'error',
      data: null,
      error: {
        code: ERROR_CODES.REQUEST.INPUT_INVALID,
        message: ERROR_MESSAGE.email,
      },
    };
  }

  const password = String(formData.get('password') || '').trim();
  if (!password) {
    return {
      status: 'error',
      data: null,
      error: {
        code: ERROR_CODES.REQUEST.INPUT_INVALID,
        message: ERROR_MESSAGE.password,
      },
    };
  }

  const supabase = await createServerClient();
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (authError) {
    return {
      status: 'error',
      data: null,
      error: AUTH_CREDENTIALS_INVALID_ERROR,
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
