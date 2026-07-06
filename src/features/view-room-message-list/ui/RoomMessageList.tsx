'use client';

import { CircleArrowDown, ImageIcon } from 'lucide-react';
import { useRef } from 'react';

import { CURRENT_USER_ID, MOCK_MESSAGES } from '@/entities/message/model/mocks';
import { RoomMessage } from '@/entities/message/model/schema';
import MessageBubble from '@/entities/message/ui/MessageBubble';
import useMessageListScroll from '@/features/view-room-message-list/lib/useMessageListScroll';
import { Button } from '@/shared/ui/Button';

interface RoomMessageListProps {
  messages?: RoomMessage[];
  currentUserId?: string;
}

export default function RoomMessageList({
  messages = MOCK_MESSAGES,
  currentUserId = CURRENT_USER_ID,
}: RoomMessageListProps) {
  const feedRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { isAwayFromBottom, handleScroll, scrollToBottom } = useMessageListScroll({
    feedRef,
    bottomRef,
  });

  return (
    <div className="relative flex flex-1 min-h-0 overflow-hidden">
      {/* 메시지 피드 영역 */}
      <div
        ref={feedRef}
        role="log"
        aria-label="메시지 피드"
        aria-live="polite"
        className="flex-1 min-h-0 overflow-y-auto"
        onScroll={handleScroll}
      >
        {messages.length > 0 ? (
          <>
            <ol className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 md:p-6">
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  isMyMessage={message.senderId === currentUserId}
                />
              ))}
            </ol>
            <div ref={bottomRef} aria-hidden="true" />
          </>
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
