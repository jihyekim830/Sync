'use server';

import { type User } from '@/entities/user/model/schema';
import { type ActionState } from '@/shared/model/action';

export default async function signupAction(
  _previousState: ActionState<User>,
  _formData: FormData,
): Promise<ActionState<User>> {
  void _previousState;
  void _formData;

  // UI 구현용 기본 Mock Action (이후 회원가입 기능 이슈에서 구현)
  return {
    status: 'idle',
    data: null,
    error: null,
  };
}
