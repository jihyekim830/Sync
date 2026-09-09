'use server';

import { selectUserById } from '@/entities/user/api/db-queries';
import { type User } from '@/entities/user/model/schema';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';

const ERROR_MESSAGE = {
  email: '이메일을 입력해 주세요.',
  password: '비밀번호를 입력해 주세요.',
  invalid_credentials: '이메일 또는 비밀번호가 일치하지 않습니다.',
  login_failure: '로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.',
};

export default async function loginAction(
  _previousState: ActionState<User | null>,
  formData: FormData,
): Promise<ActionState<User | null>> {
  const email = String(formData.get('email') || '').trim();
  if (!email) return { status: 'error', data: null, message: ERROR_MESSAGE.email };

  const password = String(formData.get('password') || '').trim();
  if (!password) return { status: 'error', data: null, message: ERROR_MESSAGE.password };

  const supabase = await createServerClient();
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (authError || !authData.user) {
    return {
      status: 'error',
      data: null,
      message: ERROR_MESSAGE.invalid_credentials,
    };
  }

  const { data: userData, error: userError } = await selectUserById({ id: authData.user.id });
  if (!userData || userError) {
    console.error('[DB Error in fetching user info]:', {
      userId: authData.user.id,
      error: userError,
    });
    await supabase.auth.signOut();
    return {
      status: 'error',
      data: null,
      message: ERROR_MESSAGE.login_failure,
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
  };
}
