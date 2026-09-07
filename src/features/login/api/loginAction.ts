'use server';

import { redirect } from 'next/navigation';

import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';

const ERROR_MESSAGE = {
  email: '이메일을 입력해 주세요.',
  password: '비밀번호를 입력해 주세요.',
  login_failure: '로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.',
};

export default async function loginAction(
  _previousState: ActionState<null>,
  formData: FormData,
): Promise<ActionState<null>> {
  const email = String(formData.get('email') || '').trim();
  if (!email) return { status: 'error', data: null, message: ERROR_MESSAGE.email };

  const password = String(formData.get('password') || '').trim();
  if (!password) return { status: 'error', data: null, message: ERROR_MESSAGE.password };

  const supabase = await createServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error)
    return {
      status: 'error',
      data: null,
      message: error.message || ERROR_MESSAGE.login_failure,
    };

  redirect('/dashboard');
}
