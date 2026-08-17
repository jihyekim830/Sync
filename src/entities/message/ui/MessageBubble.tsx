import Image from 'next/image';

import { formatSentTime } from '@/entities/message/lib/format';
import { type MessageWithUser } from '@/entities/message/model/schema';
import { cn } from '@/shared/lib/utils';
import { Avatar } from '@/shared/ui/Avatar';

interface MessageBubbleProps {
  message: MessageWithUser;
  isMyMessage: boolean;
}

const DELETED_USER_NICKNAME = '탈퇴한 사용자';

export default function MessageBubble({ message, isMyMessage }: MessageBubbleProps) {
  const nickname = message.user?.nickname ?? DELETED_USER_NICKNAME;
  const profileImg = message.user?.profileImg;
  const createdAt = message.createdAt.toISOString();

  const isImageMessage = message.type === 'IMAGE';
  const isTextMessage = message.type === 'TEXT';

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
            className={cn('text-sm leading-6', {
              'rounded-lg px-3 py-2 shadow-sm': isTextMessage,
              'p-0 bg-transparent shadow-none': isImageMessage,
              'rounded-br-sm bg-primary text-primary-foreground': isMyMessage && isTextMessage,
              'rounded-bl-sm bg-muted text-foreground': !isMyMessage && isTextMessage,
            })}
          >
            {isImageMessage ? (
              <Image
                src={message.content}
                alt={`${nickname}님이 전송한 이미지`}
                width={800}
                height={600}
                unoptimized
                className="h-auto w-auto max-h-80 max-w-full rounded-lg object-contain"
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
