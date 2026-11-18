'use client';

import { CircleAlert, RotateCw, X } from 'lucide-react';
import { useState } from 'react';

import useResendFailedMessage from '@/entities/message/api/useResendFailedMessage';
import { formatSentTime } from '@/entities/message/lib/format';
import { type MessageWithUserAndStatus } from '@/entities/message/model/types';
import useMessageCacheActions from '@/entities/message/model/useMessageCacheActions';
import { cn } from '@/shared/lib/utils';
import { Avatar } from '@/shared/ui/Avatar';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';

interface MessageBubbleProps {
  message: MessageWithUserAndStatus;
  isMyMessage: boolean;
  onImageLoad?: () => void;
}

const DELETED_USER_NICKNAME = '탈퇴한 사용자';

export default function MessageBubble({ message, isMyMessage, onImageLoad }: MessageBubbleProps) {
  const { removeMessage: removeFailedMessage } = useMessageCacheActions({
    roomId: message.roomId,
  });
  const { mutate: resendFailedMessage } = useResendFailedMessage({
    roomId: message.roomId,
  });

  const nickname = message.user?.nickname ?? DELETED_USER_NICKNAME;
  const profileImg = message.user?.profileImg;
  const createdAt = message.createdAt.toISOString();

  const isImageMessage = message.type === 'IMAGE';
  const isTextMessage = message.type === 'TEXT';
  const isSending = message.status === 'SENDING';
  const isFailed = message.status === 'FAILED';

  const canOpenImageDetail = isImageMessage && !isSending && !isFailed;
  const imageAlt = `${nickname}님이 전송한 이미지`;

  return (
    <li
      data-testid="chat-message"
      data-message-id={message.id}
      data-is-my-message={isMyMessage}
      data-status={message.status}
      className={cn('group flex w-full', {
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
            className={cn('text-sm leading-6 transition-opacity', {
              'rounded-lg px-3 py-2 shadow-sm': isTextMessage,
              'p-0 bg-transparent shadow-none': isImageMessage,
              'rounded-br-sm bg-primary text-primary-foreground': isMyMessage && isTextMessage,
              'rounded-bl-sm bg-muted text-foreground': !isMyMessage && isTextMessage,
              'opacity-50': isSending,
            })}
          >
            {isImageMessage &&
              (canOpenImageDetail ? (
                <ImageDetailModal src={message.content} alt={imageAlt} onLoad={onImageLoad} />
              ) : (
                // Next.js 자체 이미지 최적화가 불필요하여 네이티브 img 태그를 사용합니다.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={message.content}
                  alt={imageAlt}
                  loading="lazy"
                  className="max-h-64 max-w-64 rounded-lg object-contain"
                  onLoad={onImageLoad}
                />
              ))}
            {isTextMessage && (
              <p className="whitespace-pre-wrap wrap-break-word">{message.content}</p>
            )}
          </div>
          <div className="flex h-5 items-center gap-1 px-1">
            {isFailed ? (
              <div className="flex items-center gap-1">
                <div
                  className={cn(
                    'flex items-center gap-1 text-[11px] font-medium text-destructive',
                    isMyMessage && 'group-hover:hidden',
                  )}
                >
                  <CircleAlert className="size-3 shrink-0" aria-hidden="true" />
                  <span>전송 실패</span>
                </div>
                {isMyMessage && (
                  <div className="hidden items-center gap-1 group-hover:flex">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="메시지 재전송"
                      className="h-5 gap-1 px-1.5 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
                      onClick={() =>
                        resendFailedMessage({
                          messageId: message.id,
                          type: message.type,
                          content: message.content,
                        })
                      }
                    >
                      <RotateCw className="size-3" aria-hidden="true" />
                      <span>재전송</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="메시지 전송 취소"
                      className="h-5 gap-1 px-1.5 text-[11px] text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      onClick={() =>
                        removeFailedMessage({
                          messageId: message.id,
                          type: message.type,
                          content: message.content,
                        })
                      }
                    >
                      <X className="size-3" aria-hidden="true" />
                      <span>취소</span>
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <time
                dateTime={createdAt}
                className="text-[11px] leading-none text-muted-foreground"
                suppressHydrationWarning
              >
                {formatSentTime(createdAt)}
              </time>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

interface ImageDetailModalProps {
  src: string;
  alt: string;
  onLoad?: () => void;
}

function ImageDetailModal({ src, alt, onLoad }: ImageDetailModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="block cursor-zoom-in rounded-lg focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
        onClick={() => setIsOpen(true)}
      >
        {/* Next.js 자체 이미지 최적화가 불필요하여 네이티브 img 태그를 사용합니다. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="max-h-64 max-w-64 rounded-lg object-contain"
          onLoad={onLoad}
        />
      </button>

      <Modal open={isOpen} onOpenChange={setIsOpen} size="lg" showCloseButton title={alt}>
        {/* Next.js 자체 이미지 최적화가 불필요하여 네이티브 img 태그를 사용합니다. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          className="mx-auto max-h-[75vh] max-w-full rounded-lg object-contain"
        />
      </Modal>
    </>
  );
}
