import { useRouter } from 'next/navigation';
import { useActionState, useCallback, useEffect, useTransition } from 'react';

import { type User } from '@/entities/user/model/schema';
import { useUserStore } from '@/entities/user/model/store';
import loginAction from '@/features/login/api/loginAction';
import testLoginAction from '@/features/login/api/testLoginAction';
import { type Tester } from '@/features/login/model/types';
import { executeAction } from '@/shared/lib/action';
import { type ActionState, createInitialActionState } from '@/shared/model/action';
import { toast } from '@/shared/ui/Toast';

export default function useLogin() {
  const router = useRouter();
  const setUser = useUserStore((state) => state.setUser);

  const [emailLoginState, formAction, isEmailLoginPending] = useActionState(
    (prevState: ActionState<User>, formData: FormData) =>
      executeAction(() => loginAction(prevState, formData)),
    createInitialActionState<User>(),
  );
  const [isTestLoginPending, startTestLoginTransition] = useTransition();

  const errorMessage = emailLoginState.status === 'error' ? emailLoginState.error.message : null;
  const isLoginPending = isEmailLoginPending || isTestLoginPending;

  const handleLoginSuccess = useCallback(
    (user: User) => {
      setUser(user);
      router.replace('/dashboard');
    },
    [setUser, router],
  );

  const testLogin = (tester: Tester) => {
    startTestLoginTransition(async () => {
      const result = await executeAction(() => testLoginAction(tester));

      if (result.status === 'success') {
        handleLoginSuccess(result.data);
      }

      if (result.status === 'error') {
        toast.error(result.error.message);
      }
    });
  };

  useEffect(() => {
    if (emailLoginState.status === 'success') {
      handleLoginSuccess(emailLoginState.data);
    }
  }, [emailLoginState.status, emailLoginState.data, handleLoginSuccess]);

  return {
    errorMessage,
    isEmailLoginPending,
    isLoginPending,
    formAction,
    testLogin,
  };
}
