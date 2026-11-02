'use server';

import { isAuthApiError } from '@supabase/supabase-js';

import { selectUserById } from '@/entities/user/api/db-queries';
import { type User } from '@/entities/user/model/schema';
import {
  MAX_NICKNAME_LENGTH,
  MIN_PASSWORD_LENGTH,
  SignupSchema,
} from '@/features/signup/model/schema';
import { createServerClient } from '@/shared/lib/supabase/server';
import { type ActionState } from '@/shared/model/action';
import {
  AUTH_USER_ALREADY_EXISTS_ERROR,
  ERROR_CODES,
  INTERNAL_SERVER_ERROR,
} from '@/shared/model/error';

const ERROR_MESSAGES = {
  EMAIL_REQUIRED: '이메일을 입력해 주세요.',
  EMAIL_INVALID: '올바른 형식의 이메일을 입력해 주세요.',
  NICKNAME_REQUIRED: '닉네임을 입력해 주세요.',
  NICKNAME_MAX_LENGTH: `닉네임은 최대 ${MAX_NICKNAME_LENGTH}자까지 입력 가능합니다.`,
  PASSWORD_REQUIRED: '비밀번호를 입력해 주세요.',
  PASSWORD_MIN_LENGTH: `비밀번호는 최소 ${MIN_PASSWORD_LENGTH}자 이상이어야 합니다.`,
  PASSWORD_CONFIRM_REQUIRED: '비밀번호 확인을 입력해 주세요.',
  PASSWORD_MISMATCH: '비밀번호가 일치하지 않습니다.',
} as const;

export default async function signupAction(
  _previousState: ActionState<User>,
  formData: FormData,
): Promise<ActionState<User>> {
  const email = String(formData.get('email') || '').trim();
  const nickname = String(formData.get('nickname') || '').trim();
  const password = String(formData.get('password') || '').trim();
  const passwordConfirm = String(formData.get('passwordConfirm') || '').trim();

  const validation = SignupSchema.safeParse({
    email,
    nickname,
    password,
    passwordConfirm,
  });

  if (!validation.success) {
    const firstIssue = validation.error.issues[0];
    const field = firstIssue.path[0];
    let message: string = firstIssue.message;

    if (field === 'email') {
      message = !email ? ERROR_MESSAGES.EMAIL_REQUIRED : ERROR_MESSAGES.EMAIL_INVALID;
    } else if (field === 'nickname') {
      message = !nickname ? ERROR_MESSAGES.NICKNAME_REQUIRED : ERROR_MESSAGES.NICKNAME_MAX_LENGTH;
    } else if (field === 'password') {
      message = !password ? ERROR_MESSAGES.PASSWORD_REQUIRED : ERROR_MESSAGES.PASSWORD_MIN_LENGTH;
    } else if (field === 'passwordConfirm') {
      message = !passwordConfirm
        ? ERROR_MESSAGES.PASSWORD_CONFIRM_REQUIRED
        : ERROR_MESSAGES.PASSWORD_MISMATCH;
    }

    return {
      status: 'error',
      data: null,
      error: {
        code: ERROR_CODES.REQUEST.INPUT_INVALID,
        message,
      },
    };
  }

  const supabase = await createServerClient();
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: validation.data.email,
    password: validation.data.password,
    options: {
      data: {
        nickname: validation.data.nickname,
      },
    },
  });

  if (authError) {
    if (
      isAuthApiError(authError) &&
      (authError.code === 'user_already_exists' || authError.code === 'email_exists')
    ) {
      return {
        status: 'error',
        data: null,
        error: AUTH_USER_ALREADY_EXISTS_ERROR,
      };
    }

    console.error('[Supabase Auth Error]:', authError);
    return {
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    };
  }

  if (!authData.user) {
    console.error('[Supabase Auth Error]: user is null without error');

    return {
      status: 'error',
      data: null,
      error: INTERNAL_SERVER_ERROR,
    };
  }

  const { data: userData, error: userError } = await selectUserById({ id: authData.user.id });

  if (userError || !userData) {
    console.error('[DB Error in fetching user info after signup]:', {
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
