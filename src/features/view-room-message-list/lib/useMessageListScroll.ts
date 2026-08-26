import { RefObject, useCallback, useLayoutEffect, useRef, useState } from 'react';

import { type MessageWithUserAndStatus } from '@/entities/message/model/types';

interface UseMessageListScrollParams {
  feedRef: RefObject<HTMLDivElement | null>;
  bottomRef: RefObject<HTMLDivElement | null>;
  messages: MessageWithUserAndStatus[];
  isLoading: boolean;
  currentUserId?: string;
  onReachTop: () => void;
}

const SCROLL_TOP_THRESHOLD = 48;
const SCROLL_BOTTOM_THRESHOLD = 80;

export default function useMessageListScroll({
  feedRef,
  bottomRef,
  messages,
  isLoading = false,
  currentUserId,
  onReachTop,
}: UseMessageListScrollParams) {
  const [isAwayFromBottom, setIsAwayFromBottom] = useState(false);
  const prevScrollHeightRef = useRef(0);
  const prevScrollTopRef = useRef(0);
  const shouldRestoreScrollRef = useRef(false);
  const isInitialLoadRef = useRef(true);
  const lastMessageIdRef = useRef<string | null>(null);

  const handleScroll = () => {
    const feed = feedRef.current;
    if (!feed) return;

    if (feed.scrollTop <= SCROLL_TOP_THRESHOLD && !isLoading) {
      prevScrollHeightRef.current = feed.scrollHeight;
      prevScrollTopRef.current = feed.scrollTop;
      shouldRestoreScrollRef.current = true;
      onReachTop();
    }

    const distanceFromBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight;
    setIsAwayFromBottom(distanceFromBottom > SCROLL_BOTTOM_THRESHOLD);
  };

  const scrollToBottom = useCallback(
    (behavior: ScrollBehavior = 'smooth') => {
      const bottom = bottomRef.current;
      if (!bottom) return;

      bottom.scrollIntoView({ block: 'end', behavior });
      setIsAwayFromBottom(false);
    },
    [bottomRef],
  );

  useLayoutEffect(() => {
    const feed = feedRef.current;
    if (!feed || messages.length === 0) return;

    const currentLastMessage = messages[messages.length - 1];
    const prevLastMessageId = lastMessageIdRef.current;
    lastMessageIdRef.current = currentLastMessage.id;

    if (isInitialLoadRef.current) {
      scrollToBottom('instant');
      isInitialLoadRef.current = false;
      return;
    }

    if (shouldRestoreScrollRef.current) {
      const scrollHeightDiff = feed.scrollHeight - prevScrollHeightRef.current;

      if (scrollHeightDiff > 0) {
        feed.scrollTop = prevScrollTopRef.current + scrollHeightDiff;
        shouldRestoreScrollRef.current = false;
      }
      return;
    }

    const isNewMessageAdded = prevLastMessageId !== currentLastMessage.id;
    const isMyMessage = currentLastMessage.userId === currentUserId;
    if (isNewMessageAdded) {
      if (isMyMessage || !isAwayFromBottom) {
        scrollToBottom('instant');
      }
    }
  }, [messages, currentUserId, isAwayFromBottom, scrollToBottom, feedRef]);

  return {
    isAwayFromBottom,
    handleScroll,
    scrollToBottom,
  };
}
