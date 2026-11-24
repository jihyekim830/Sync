'use client';

import { LogIn, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import useLogin from '@/features/login/api/useLogin';
import { TESTER } from '@/features/login/model/types';
import { resetClientState } from '@/shared/lib/client-state';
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
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const { errorMessage, isEmailLoginPending, isLoginPending, formAction, testLogin } = useLogin();

  const isSubmitDisabled = isLoginPending || !email.trim() || !password.trim();

  useEffect(() => {
    if (reason === AUTH_REDIRECT_REASON.SESSION_EXPIRED) {
      resetClientState();
      toast.info(AUTH_SESSION_EXPIRED_ERROR.message);
      window.history.replaceState(null, '', '/login');
    }
  }, [reason]);

  return (
    <div className="grid gap-4">
      <form action={formAction} className="grid gap-4">
        <label className="grid gap-2">
          <span className="text-sm font-medium text-foreground">이메일</span>
          <Input
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            variant={errorMessage ? 'error' : 'default'}
            placeholder="you@example.com"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            disabled={isLoginPending}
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
            variant={errorMessage ? 'error' : 'default'}
            placeholder="비밀번호를 입력하세요"
            autoComplete="current-password"
            disabled={isLoginPending}
          />
        </div>

        {errorMessage ? (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage}
          </p>
        ) : null}

        <Button type="submit" className="mt-6 w-full" disabled={isSubmitDisabled}>
          <LogIn className="size-4" aria-hidden="true" />
          {isEmailLoginPending ? '로그인 중' : '로그인'}
        </Button>
      </form>

      <div className="relative mt-4">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-card px-2 text-muted-foreground">또는</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2">
        <Button
          type="button"
          variant="ghost"
          className="border border-border"
          disabled={isLoginPending}
          onClick={() => testLogin(TESTER.TESTER_1)}
        >
          <UserRound className="size-4 text-muted-foreground" aria-hidden="true" />
          테스트 1 계정으로 로그인
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="border border-border"
          disabled={isLoginPending}
          onClick={() => testLogin(TESTER.TESTER_2)}
        >
          <UserRound className="size-4 text-muted-foreground" aria-hidden="true" />
          테스트 2 계정으로 로그인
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
    </div>
  );
}
