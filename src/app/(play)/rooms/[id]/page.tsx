import { Send } from 'lucide-react';
import {
  dehydrate,
  HydrationBoundary,
  type InfiniteData,
  infiniteQueryOptions,
  QueryClient,
} from '@tanstack/react-query';

import { messageKeys } from '@/entities/message/api/query-keys';
import { getMessages } from '@/entities/message/api/service.server';
import { type MessagesSelectByRoomIdResult } from '@/entities/message/model/schema';
import { RoomDashboard } from '@/features/view-room-dashboard';
import { RoomMessageList } from '@/features/view-room-message-list';
import { createServerClient } from '@/shared/lib/supabase/server';
import { AppError } from '@/shared/model/error';
import { Button } from '@/shared/ui/Button';
import { Textarea } from '@/shared/ui/Textarea';

export const runtime = 'edge';

interface RoomPageProps {
  params: Promise<{ id: string }>;
}

export default async function Room({ params }: RoomPageProps) {
  const { id: roomId } = await params;
  const queryClient = new QueryClient();
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    await queryClient.prefetchInfiniteQuery(getMessageQueryOptions(roomId, user.id));
  }

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      <section aria-label="중앙 채팅 영역" className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <HydrationBoundary state={dehydrate(queryClient)}>
          <RoomMessageList key={roomId} roomId={roomId} />
        </HydrationBoundary>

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

function getMessageQueryOptions(roomId: string, userId: string) {
  type PageParam = string | undefined;

  return infiniteQueryOptions<
    MessagesSelectByRoomIdResult,
    AppError,
    InfiniteData<MessagesSelectByRoomIdResult, PageParam>,
    ReturnType<typeof messageKeys.list>,
    PageParam
  >({
    queryKey: messageKeys.list(roomId),
    queryFn: () => getMessages(roomId, userId),
    initialPageParam: undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}
