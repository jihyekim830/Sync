import type { Metadata } from 'next';

import { LoginForm } from '@/features/login';
import { type AuthRedirectReason } from '@/shared/model/auth';

export const metadata: Metadata = {
  title: '로그인',
  description: '로그인 후 채팅방에서 대화를 시작해 보세요.',
};

interface LoginPageProps {
  searchParams: Promise<{ reason?: AuthRedirectReason }>;
}

export default async function Login({ searchParams }: LoginPageProps) {
  const { reason } = await searchParams;

  return (
    <main className="flex flex-1 items-center justify-center px-5 py-10">
      <div className="w-full max-w-md rounded-lg border bg-card p-6 shadow-sm sm:p-8">
        <h1 className="mb-6 font-heading text-center text-3xl font-bold tracking-tight text-foreground">
          로그인
        </h1>

        <LoginForm reason={reason} />
      </div>
    </main>
  );
}
