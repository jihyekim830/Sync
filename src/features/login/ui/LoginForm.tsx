'use client';

import { LogIn } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useState } from 'react';

import { type User } from '@/entities/user/model/schema';
import { useUserStore } from '@/entities/user/model/store';
import loginAction from '@/features/login/api/loginAction';
import { resetClientState } from '@/shared/lib/client-state';
import { createInitialActionState } from '@/shared/model/action';
import { AUTH_REDIRECT_REASON, type AuthRedirectReason } from '@/shared/model/auth';
import { AUTH_SESSION_EXPIRED_ERROR } from '@/shared/model/error';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';
import { PasswordInput } from '@/shared/ui/PasswordInput';
import { toast } from '@/shared/ui/Toast';

interface LoginFormProps {
  reason?: AuthRedirectReason;
}

export default function LoginForm({ reason }: LoginFormProps) {
  const router = useRouter();
  const setUser = useUserStore((state) => state.setUser);
  const [state, formAction, isPending] = useActionState(
    loginAction,
    createInitialActionState<User>(),
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const isError = state.status === 'error';
  const isSubmitDisabled = isPending || !email.trim() || !password.trim();

  useEffect(() => {
    if (reason === AUTH_REDIRECT_REASON.SESSION_EXPIRED) {
      resetClientState();
      toast.info(AUTH_SESSION_EXPIRED_ERROR.message);
      window.history.replaceState(null, '', '/login');
    }
  }, [reason]);

  useEffect(() => {
    if (state.status === 'success') {
      setUser(state.data);
      router.replace('/dashboard');
    }
  }, [state.status, state.data, setUser, router]);

  return (
    <form action={formAction} className="grid gap-4">
      <label className="grid gap-2">
        <span className="text-sm font-medium text-foreground">이메일</span>
        <Input
          name="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          variant={isError ? 'error' : 'default'}
          placeholder="you@example.com"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          disabled={isPending}
        />
      </label>

      <div className="grid gap-2">
        <label htmlFor="password" className="text-sm font-medium text-foreground">
          비밀번호
        </label>
        <PasswordInput
          id="password"
          name="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          variant={isError ? 'error' : 'default'}
          placeholder="비밀번호를 입력하세요"
          autoComplete="current-password"
          disabled={isPending}
        />
      </div>

      {state.status === 'error' ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error.message}
        </p>
      ) : null}

      <div className="pt-6">
        <Button type="submit" className="w-full" disabled={isSubmitDisabled}>
          <LogIn className="size-4" aria-hidden="true" />
          {isPending ? '로그인 중' : '로그인'}
        </Button>
      </div>

      <div className="pt-4 text-center text-sm text-muted-foreground">
        <span>계정이 없으신가요?</span>
        <Link
          href="/signup"
          className="ml-1.5 font-medium text-primary underline-offset-4 hover:underline"
        >
          회원가입
        </Link>
      </div>
    </form>
  );
}
