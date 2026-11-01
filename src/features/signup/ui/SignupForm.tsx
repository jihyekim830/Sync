'use client';

import { UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useState } from 'react';

import { type User } from '@/entities/user/model/schema';
import { useUserStore } from '@/entities/user/model/store';
import signupAction from '@/features/signup/api/signupAction';
import { MAX_NICKNAME_LENGTH, MIN_PASSWORD_LENGTH } from '@/features/signup/model/schema';
import { createInitialActionState } from '@/shared/model/action';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';

export default function SignupForm() {
  const router = useRouter();
  const setUser = useUserStore((state) => state.setUser);
  const [state, formAction, isPending] = useActionState(
    signupAction,
    createInitialActionState<User>(),
  );

  const [email, setEmail] = useState('');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');

  const isError = state.status === 'error';
  const isNicknameValid = nickname.trim().length > 0 && nickname.length <= MAX_NICKNAME_LENGTH;
  const isPasswordValid = password.length >= MIN_PASSWORD_LENGTH;
  const isPasswordMatch = password.length > 0 && password === passwordConfirm;
  const isSubmitDisabled =
    isPending ||
    !email.trim() ||
    !nickname.trim() ||
    !password.trim() ||
    !passwordConfirm.trim() ||
    !isNicknameValid ||
    !isPasswordValid ||
    !isPasswordMatch;

  useEffect(() => {
    if (state.status === 'success' && state.data) {
      setUser(state.data);
      router.replace('/dashboard');
    }
  }, [state.status, state.data, setUser, router]);

  return (
    <form action={formAction} className="grid gap-4">
      <div className="grid gap-2">
        <label htmlFor="email" className="text-sm font-medium text-foreground">
          이메일
        </label>
        <Input
          id="email"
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
      </div>

      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <label htmlFor="nickname" className="text-sm font-medium text-foreground">
            닉네임
          </label>
          <span className="text-xs text-muted-foreground">
            {nickname.length}/{MAX_NICKNAME_LENGTH}
          </span>
        </div>
        <Input
          id="nickname"
          name="nickname"
          type="text"
          value={nickname}
          onChange={(event) => setNickname(event.target.value)}
          variant={isError || nickname.length > MAX_NICKNAME_LENGTH ? 'error' : 'default'}
          placeholder={`닉네임 (최대 ${MAX_NICKNAME_LENGTH}자)`}
          autoComplete="nickname"
          disabled={isPending}
          message={
            nickname.length > MAX_NICKNAME_LENGTH
              ? `닉네임은 최대 ${MAX_NICKNAME_LENGTH}자까지 입력 가능합니다.`
              : undefined
          }
        />
      </div>

      <div className="grid gap-2">
        <label htmlFor="password" className="text-sm font-medium text-foreground">
          비밀번호
        </label>
        <Input
          id="password"
          name="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          variant={isError || (password.length > 0 && !isPasswordValid) ? 'error' : 'default'}
          placeholder={`비밀번호 (${MIN_PASSWORD_LENGTH}자 이상)`}
          autoComplete="new-password"
          disabled={isPending}
          message={
            password.length > 0 && !isPasswordValid
              ? `비밀번호는 최소 ${MIN_PASSWORD_LENGTH}자 이상이어야 합니다.`
              : undefined
          }
        />
      </div>

      <div className="grid gap-2">
        <label htmlFor="passwordConfirm" className="text-sm font-medium text-foreground">
          비밀번호 확인
        </label>
        <Input
          id="passwordConfirm"
          name="passwordConfirm"
          type="password"
          value={passwordConfirm}
          onChange={(event) => setPasswordConfirm(event.target.value)}
          variant={
            isError || (passwordConfirm.length > 0 && !isPasswordMatch) ? 'error' : 'default'
          }
          placeholder="비밀번호 다시 입력"
          autoComplete="new-password"
          disabled={isPending}
          message={
            passwordConfirm.length > 0 && !isPasswordMatch
              ? '비밀번호가 일치하지 않습니다.'
              : undefined
          }
        />
      </div>

      <div className="grid gap-2 pt-2">
        {state.status === 'error' ? (
          <p role="alert" className="text-sm text-destructive">
            {state.error.message}
          </p>
        ) : null}

        <Button type="submit" className="w-full" disabled={isSubmitDisabled}>
          <UserPlus className="size-4" aria-hidden="true" />
          {isPending ? '회원가입 중' : '회원가입'}
        </Button>
      </div>

      <div className="relative my-2 flex items-center justify-center">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <span className="relative bg-card px-2 text-xs text-muted-foreground">또는</span>
      </div>

      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={isPending}
        onClick={() => {
          // TODO: OAuth 연동
        }}
      >
        소셜 계정으로 계속하기
      </Button>

      <div className="pt-4 text-center text-sm text-muted-foreground">
        <span>이미 계정이 있으신가요?</span>
        <Link
          href="/login"
          className="ml-1.5 font-medium text-primary underline-offset-4 hover:underline"
        >
          로그인
        </Link>
      </div>
    </form>
  );
}
