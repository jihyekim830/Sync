import type { Metadata } from 'next';

import { SignupForm } from '@/features/signup';

export const metadata: Metadata = {
  title: '회원가입',
  description: '회원가입 후 채팅방에서 대화를 시작해 보세요.',
};

export default function Signup() {
  return (
    <main className="flex flex-1 items-center justify-center px-5 py-10">
      <div className="w-full max-w-md rounded-lg border bg-card p-6 shadow-sm sm:p-8">
        <h1 className="mb-6 font-heading text-center text-3xl font-bold tracking-tight text-foreground">
          회원가입
        </h1>

        <SignupForm />
      </div>
    </main>
  );
}
