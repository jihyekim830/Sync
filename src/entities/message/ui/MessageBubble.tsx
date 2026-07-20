import Image from 'next/image';

import { formatSentTime } from '@/entities/message/lib/format';
import { type MessageWithUser } from '@/entities/message/model/schema';
import { cn } from '@/shared/lib/utils';
import { Avatar } from '@/shared/ui/Avatar';

interface MessageBubbleProps {
  message: MessageWithUser;
  isMyMessage: boolean;
}

const DEFAULT_NICKNAME = '알 수 없음';

export default function MessageBubble({ message, isMyMessage }: MessageBubbleProps) {
  const nickname = message.user?.nickname ?? DEFAULT_NICKNAME;
  const profileImg = message.user?.profileImg ?? undefined;
  const createdAt = message.createdAt.toISOString();

  return (
    <li
      data-testid="chat-message"
      data-message-id={message.id}
      data-is-my-message={isMyMessage}
      className={cn('flex w-full', {
        'justify-end': isMyMessage,
        'justify-start': !isMyMessage,
      })}
    >
      <div
        className={cn('flex max-w-[82%] gap-2 sm:max-w-[72%]', {
          'flex-row-reverse': isMyMessage,
        })}
      >
        {!isMyMessage && <Avatar src={profileImg} alt="" />}
        <div
          className={cn('grid gap-1.5', {
            'justify-items-end': isMyMessage,
            'justify-items-start': !isMyMessage,
          })}
        >
          {!isMyMessage && (
            <span className="px-1 text-xs font-medium text-muted-foreground">{nickname}</span>
          )}
          <div
            className={cn('rounded-lg px-3 py-2 text-sm leading-6 shadow-sm', {
              'rounded-br-sm bg-primary text-primary-foreground': isMyMessage,
              'rounded-bl-sm bg-muted text-foreground': !isMyMessage,
            })}
          >
            {message.type === 'IMAGE' ? (
              <Image
                src={message.content}
                alt={`${nickname}님이 전송한 이미지`}
                width={320}
                height={200}
                unoptimized
                className="max-h-64 w-full min-w-48 rounded-md object-cover"
              />
            ) : (
              <p className="whitespace-pre-wrap wrap-break-word">{message.content}</p>
            )}
          </div>
          <time
            dateTime={createdAt}
            className="px-1 text-[11px] leading-none text-muted-foreground"
            suppressHydrationWarning
          >
            {formatSentTime(createdAt)}
          </time>
        </div>
      </div>
    </li>
  );
}
