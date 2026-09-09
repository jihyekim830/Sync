'use client';

import { CircleArrowDown, ImageIcon } from 'lucide-react';
import { Suspense, useRef, useSyncExternalStore } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { QueryErrorResetBoundary } from '@tanstack/react-query';

import { useMessages } from '@/entities/message/api/useMessages';
import { useMessageSubscription } from '@/entities/message/api/useMessageSubscription';
import { type MessageWithUser } from '@/entities/message/model/schema';
import MessageBubble from '@/entities/message/ui/MessageBubble';
import { useUserStore } from '@/entities/user/model/store';
import useMessageListScroll from '@/features/view-room-message-list/lib/useMessageListScroll';
import RoomMessageListSkeleton from '@/features/view-room-message-list/ui/RoomMessageListSkeleton';
import { Button } from '@/shared/ui/Button';
import ErrorFallback from '@/shared/ui/ErrorFallback';

interface RoomMessageListProps {
  roomId: string;
}

const emptySubscribe = () => () => {};

export default function RoomMessageList({ roomId }: RoomMessageListProps) {
  // SSR 시 메시지 목록을 완성해서 내려주면 발생하는 스크롤 점프 현상을 방지하기 위해
  // SSR 시 스켈레톤을 내려주고, 클라이언트에서 Hydration 완료 후 메시지 목록을 렌더링합니다.
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (!isClient) {
    return <RoomMessageListSkeleton />;
  }

  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          fallbackRender={(props) => (
            <ErrorFallback {...props} title="메시지를 불러오는 중 오류가 발생했습니다." />
          )}
          onReset={reset}
        >
          <Suspense fallback={<RoomMessageListSkeleton />}>
            <RoomMessageListContent roomId={roomId} />
          </Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}

function RoomMessageListContent({ roomId }: RoomMessageListProps) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useMessages({ roomId });
  const messages = [...data.pages].reverse().flatMap((page) => page.messages);

  useMessageSubscription({ roomId });

  const user = useUserStore((state) => state.user);
  const currentUserId = user?.id;

  const feedRef = useRef<HTMLDivElement>(null);
  const { isAwayFromBottom, handleScroll, scrollToBottom } = useMessageListScroll({
    feedRef,
    messages,
    isLoading: isFetchingNextPage,
    currentUserId,
    onReachTop: () => {
      if (hasNextPage && !isFetchingNextPage) fetchNextPage();
    },
  });

  const handleImageLoad = (message: MessageWithUser) => {
    const isMyMessage = message.userId === currentUserId;
    const isLastMessage = message.id === messages[messages.length - 1]?.id;

    if (!isAwayFromBottom || (isMyMessage && isLastMessage)) {
      scrollToBottom('auto');
    }
  };

  return (
    <div className="relative flex flex-1 min-h-0 overflow-hidden">
      {/* 메시지 피드 영역 */}
      <div
        ref={feedRef}
        role="log"
        aria-label="메시지 피드"
        aria-live="polite"
        aria-busy={isFetchingNextPage}
        className="flex-1 min-h-0 overflow-y-auto"
        onScroll={handleScroll}
      >
        {messages.length > 0 ? (
          <ol className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 md:p-6">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                isMyMessage={message.userId === currentUserId}
                onImageLoad={() => handleImageLoad(message)}
              />
            ))}
          </ol>
        ) : (
          <div className="flex h-full min-h-80 items-center justify-center p-6">
            <div role="status" className="grid justify-items-center gap-3 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <ImageIcon className="size-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-muted-foreground">
                아직 메시지가 없습니다. 첫 메시지를 보내보세요.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 하단 버튼 영역 */}
      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4">
        <div className="pointer-events-auto flex items-center gap-2">
          {messages.length > 0 && isAwayFromBottom && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              aria-label="메시지 리스트 최하단으로 이동"
              className="size-9 rounded-full p-0 shadow-sm"
              onClick={() => scrollToBottom('smooth')}
            >
              <CircleArrowDown className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
