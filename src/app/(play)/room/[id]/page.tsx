import { MessageSquare, Send } from 'lucide-react';

import { RoomDashboard } from '@/features/view-room-dashboard';
import { Button } from '@/shared/ui/Button';
import { Textarea } from '@/shared/ui/Textarea';

export const runtime = 'edge';

export default function Room() {
  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <section aria-label="중앙 채팅 영역" className="flex flex-col flex-1">
        <section
          role="log"
          aria-label="메시지 피드"
          aria-live="polite"
          className="min-h-0 flex-1 overflow-y-auto"
        >
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 md:p-6">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <MessageSquare className="size-4" aria-hidden="true" />
              메시지 피드 영역
            </div>
            <div className="w-4/5 rounded-lg bg-muted p-4">
              <div className="mb-3 h-4 w-24 rounded bg-background" />
              <div className="h-5 w-full rounded bg-background" />
            </div>
            <div className="ml-auto w-3/5 rounded-lg bg-primary/20 p-4">
              <div className="mb-3 h-4 w-20 rounded bg-background" />
              <div className="h-5 w-full rounded bg-background" />
            </div>
          </div>
        </section>

        <form aria-label="메시지 입력" className="shrink-0 border-t bg-card p-4 md:px-6">
          <div className="mx-auto flex w-full max-w-3xl items-end gap-3">
            <Textarea
              aria-label="메시지 내용"
              placeholder="메시지 입력창 영역"
              size="sm"
              className="min-h-12 max-h-28 overflow-y-auto py-3 sm:max-h-36 lg:max-h-44 no-scrollbar"
            />
            <Button type="submit" size="lg" className="h-12">
              <Send className="size-4" aria-hidden="true" />
              전송
            </Button>
          </div>
        </form>
      </section>

      <aside
        aria-label="채팅방 사이드바"
        className="hidden min-w-90 w-90 shrink-0 overflow-x-hidden overflow-y-auto border-l bg-sidebar p-4 text-sidebar-foreground sm:block"
      >
        <RoomDashboard />
      </aside>
    </div>
  );
}
