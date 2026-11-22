import type { Metadata } from 'next';
import Link from 'next/link';

import { LinkButton } from '@/shared/ui/LinkButton';
import { Logo } from '@/shared/ui/Logo';

export const metadata: Metadata = {
  title: '404',
  description: '요청하신 페이지의 주소가 잘못되었거나 삭제되었습니다.',
};

export default function NotFound() {
  return (
    <>
      <header className="fixed top-0 z-40 w-full border-b bg-card">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-5">
          <Link href="/dashboard" aria-label="대시보드로 이동">
            <Logo />
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-6 px-5 pt-16 pb-20 text-center md:pb-28">
        <div className="space-y-3">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            404 ERROR
          </h1>
          <p className="max-w-md text-sm leading-6 text-balance break-keep text-muted-foreground sm:text-base">
            주소가 잘못되었거나 삭제된 페이지입니다.
            <br />
            입력하신 주소를 다시 확인해 주세요.
          </p>
        </div>

        <LinkButton href="/dashboard" size="lg">
          대시보드로 돌아가기
        </LinkButton>
      </main>
    </>
  );
}
