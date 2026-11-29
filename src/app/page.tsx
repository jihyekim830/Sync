import {
  ArrowRight,
  DoorOpen,
  Ellipsis,
  Image as ImageIcon,
  ImagePlus,
  Menu,
  MessageSquarePlus,
  MessagesSquare,
  Send,
} from 'lucide-react';
import Link from 'next/link';

import { getAuthenticatedUser } from '@/shared/api/auth';
import { cn } from '@/shared/lib/utils';
import { LinkButton } from '@/shared/ui/LinkButton';
import { Logo } from '@/shared/ui/Logo';

const PREVIEW_MESSAGES = [
  {
    id: 1,
    sender: '민수',
    text: '오늘 저녁에 다들 시간 괜찮으세요?',
    time: '오후 7:12',
    isMyMessage: false,
  },
  {
    id: 2,
    sender: '나',
    text: '네! 8시쯤 들어갈 수 있을 것 같아요.',
    time: '오후 7:13',
    isMyMessage: true,
  },
  {
    id: 3,
    sender: '지은',
    text: '좋아요, 초대 코드 공유해 둘게요!',
    time: '오후 7:14',
    isMyMessage: false,
  },
] as const;

const FEATURES = [
  {
    title: '우리만의 채팅 공간',
    description: '새 방을 만들고 초대 코드로 사람들을 초대합니다.',
    icon: MessageSquarePlus,
  },
  {
    title: '끊김 없는 대화',
    description: '사람들과 실시간으로 이야기를 나눕니다.',
    icon: MessagesSquare,
  },
  {
    title: '사진까지 한 번에',
    description: '사진을 공유하고 함께 봅니다.',
    icon: ImageIcon,
  },
] as const;

export default async function Landing() {
  const { user } = await getAuthenticatedUser();
  const isAuthenticated = user !== null;

  return (
    <>
      {/* 헤더 */}
      <header className="fixed top-0 z-40 w-full border-b bg-card">
        <nav className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5">
          <Link href="/" className="flex items-center" aria-label="랜딩 페이지로 이동">
            <Logo />
          </Link>

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <LinkButton href="/dashboard" size="sm">
                대시보드
              </LinkButton>
            ) : (
              <>
                <LinkButton href="/login" variant="ghost" size="sm">
                  로그인
                </LinkButton>
                <LinkButton href="/signup" size="sm">
                  회원가입
                </LinkButton>
              </>
            )}
          </div>
        </nav>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="flex w-full flex-1 flex-col pt-16">
        {/* 채팅방 미리보기 섹션 */}
        <section
          aria-labelledby="hero-title"
          className="mx-auto flex w-full max-w-6xl flex-col items-center gap-10 px-5 py-12 md:gap-14 md:py-20"
        >
          <h1
            id="hero-title"
            className="max-w-3xl text-center font-heading text-2xl font-bold tracking-normal text-balance break-keep text-foreground md:text-4xl"
          >
            함께 대화하며 연결되는 공간, Sync
          </h1>

          {/* 채팅방 미리보기 화면 */}
          <div
            aria-hidden="true"
            className="w-full max-w-4xl overflow-hidden rounded-xl border bg-background shadow-sm select-none"
          >
            {/* 모바일 헤더 */}
            <div className="flex items-center gap-2 border-b bg-card px-4 py-3">
              <Menu className="size-8 shrink-0 p-2 text-foreground" />
              <p className="min-w-0 flex-1 truncate px-1 text-center font-heading text-lg font-semibold">
                프로젝트 회의
              </p>
              <div className="flex shrink-0 items-center gap-1.5">
                <DoorOpen className="size-8 p-2 text-foreground" />
                <Ellipsis className="size-8 p-2 text-foreground" />
              </div>
            </div>

            {/* 메시지 목록 */}
            <ul className="space-y-3 p-4 sm:p-5">
              {PREVIEW_MESSAGES.map(({ id, sender, text, time, isMyMessage }, index) => (
                <li
                  key={id}
                  className={cn('flex w-full', {
                    'justify-end': isMyMessage,
                    'hidden sm:flex': index === 2,
                  })}
                >
                  <div className="flex max-w-[82%] gap-2 sm:max-w-[72%]">
                    {!isMyMessage && (
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                        {sender[0]}
                      </span>
                    )}
                    <div
                      className={cn('grid gap-1', {
                        'justify-items-end': isMyMessage,
                        'justify-items-start': !isMyMessage,
                      })}
                    >
                      {!isMyMessage && (
                        <span className="px-1 text-xs font-medium text-muted-foreground">
                          {sender}
                        </span>
                      )}
                      <p
                        className={cn('rounded-lg px-3 py-2 text-sm leading-6 shadow-sm', {
                          'rounded-br-sm bg-primary text-primary-foreground': isMyMessage,
                          'rounded-bl-sm bg-muted text-foreground': !isMyMessage,
                        })}
                      >
                        {text}
                      </p>
                      <span className="px-1 text-[11px] leading-4 text-muted-foreground">
                        {time}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {/* 메시지 입력창 */}
            <div className="flex items-end gap-2.5 border-t bg-card p-3 sm:p-4">
              <ImagePlus className="size-10 shrink-0 p-2.5 text-muted-foreground" />
              <span className="flex min-h-10 flex-1 items-center rounded-md border border-input bg-background px-3 py-2 text-sm text-muted-foreground">
                메시지를 입력하세요
              </span>
              <span className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
                <Send className="size-4" />
                전송
              </span>
            </div>
          </div>

          {/* CTA 버튼 */}
          <LinkButton
            href={isAuthenticated ? '/dashboard' : '/login'}
            size="lg"
            className="-mt-2 h-11 gap-2 px-8 sm:px-10 md:-mt-4"
          >
            지금 시작하기
            <ArrowRight className="size-4" aria-hidden="true" />
          </LinkButton>
        </section>

        {/* 기능 소개 섹션 */}
        <section
          aria-labelledby="features-title"
          className="w-full flex-1 border-t bg-sidebar py-16 md:py-24"
        >
          <div className="mx-auto w-full max-w-6xl px-5">
            <h2
              id="features-title"
              className="mb-8 text-center font-heading text-xl font-semibold text-balance break-keep text-foreground md:mb-12 md:text-2xl"
            >
              언제든 가볍게 대화를 시작해 보세요.
            </h2>
            {/* 기능 목록 */}
            <ul className="grid divide-y divide-border overflow-hidden rounded-xl border bg-card shadow-sm md:grid-cols-3 md:gap-6 md:divide-y-0 md:overflow-visible md:rounded-none md:border-0 md:bg-transparent md:shadow-none">
              {FEATURES.map(({ title, description, icon: Icon }) => (
                <li
                  key={title}
                  className="flex flex-row items-center gap-4 p-5 md:flex-col md:items-start md:gap-6 md:rounded-lg md:border md:bg-card md:p-8 md:shadow-sm md:transition-colors md:hover:border-primary/60"
                >
                  <Icon
                    className="size-10 shrink-0 rounded-md bg-primary p-2.5 text-primary-foreground md:size-11 md:p-3"
                    aria-hidden="true"
                  />
                  <div className="space-y-1 md:space-y-1.5">
                    <h3 className="font-heading text-base font-semibold text-foreground md:text-lg">
                      {title}
                    </h3>
                    <p className="text-sm leading-6 text-balance break-keep text-muted-foreground">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </>
  );
}
