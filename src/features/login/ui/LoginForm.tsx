'use client';

import { LogIn } from 'lucide-react';
import Link from 'next/link';
import { useActionState, useState } from 'react';

import { type ActionState, createInitialActionState } from '@/shared/model/action';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';

// TODO: 로그인 기능 구현 후 실제 action으로 변경
type LoginActionState = ActionState<null>;

async function loginUiAction(
  _previousState: LoginActionState,
  _formData: FormData,
): Promise<LoginActionState> {
  return createInitialActionState<null>();
}

export default function LoginForm() {
  const [state, formAction, isPending] = useActionState(
    loginUiAction,
    createInitialActionState<null>(),
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const isError = state.status === 'error';
  const isSubmitDisabled = isPending || !email.trim() || !password.trim();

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

      <label className="grid gap-2">
        <span className="text-sm font-medium text-foreground">비밀번호</span>
        <Input
          name="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          variant={isError ? 'error' : 'default'}
          placeholder="비밀번호를 입력하세요"
          autoComplete="current-password"
          disabled={isPending}
        />
      </label>

      {isError ? (
        <p role="alert" className="text-sm text-destructive">
          {state.message || '로그인에 실패했습니다.'}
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
