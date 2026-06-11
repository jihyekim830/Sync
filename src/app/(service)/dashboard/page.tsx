import { LogIn, MessageSquarePlus } from 'lucide-react';

import { Button } from '@/shared/ui/Button';

export default function Dashboard() {
  return (
    <section
      aria-label="메인 소개 영역"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-10 px-5 py-8 md:gap-14 md:py-10"
    >
      {/* 인사말 */}
      <div className="mx-auto max-w-3xl space-y-5 text-center">
        <p className="text-sm font-medium text-muted-foreground">안녕하세요.</p>
        <h1 className="font-heading text-3xl font-bold tracking-normal text-foreground md:text-5xl">
          오늘의 대화를 시작해 볼까요?
        </h1>
        <p className="mx-auto max-w-2xl text-base leading-7 text-muted-foreground md:text-lg">
          새로운 채팅방을 만들거나 초대받은 방에 들어가서 함께 대화하고 퀴즈를 풀어보세요.
        </p>
      </div>

      <div className="grid w-full max-w-4xl gap-4 md:grid-cols-2 md:gap-5">
        {/* 채팅방 생성 카드 */}
        <div
          aria-label="채팅방 생성"
          className="flex min-h-64 flex-col justify-between rounded-lg border bg-card p-6 shadow-sm transition-colors hover:border-primary/60 md:p-8"
        >
          <div className="space-y-5">
            <div className="flex size-12 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <MessageSquarePlus className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h2 className="font-heading text-2xl font-semibold">채팅방 생성</h2>
              <p className="text-sm leading-6 text-muted-foreground">
                새 방을 열고 대화를 시작합니다.
              </p>
            </div>
          </div>

          <Button type="button" size="lg" className="mt-8 w-full">
            채팅방 생성
          </Button>
        </div>

        {/* 채팅방 입장 카드 */}
        <div
          aria-label="채팅방 입장"
          className="flex min-h-64 flex-col justify-between rounded-lg border bg-card p-6 shadow-sm transition-colors hover:border-primary/60 md:p-8"
        >
          <div className="space-y-5">
            <div className="flex size-12 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
              <LogIn className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h2 className="font-heading text-2xl font-semibold">채팅방 입장</h2>
              <p className="text-sm leading-6 text-muted-foreground">
                초대 코드를 받은 방으로 입장합니다.
              </p>
            </div>
          </div>

          <Button type="button" variant="outline" size="lg" className="mt-8 w-full">
            채팅방 입장
          </Button>
        </div>
      </div>
    </section>
  );
}
