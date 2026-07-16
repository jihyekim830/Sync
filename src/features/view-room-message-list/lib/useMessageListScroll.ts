import { RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { type MessageWithUser } from '@/entities/message/model/schema';

interface UseMessageListScrollParams {
  feedRef: RefObject<HTMLDivElement | null>;
  bottomRef: RefObject<HTMLDivElement | null>;
  messages: MessageWithUser[];
  isLoading: boolean;
  onReachTop: () => void;
}

const SCROLL_TOP_THRESHOLD = 48;
const SCROLL_BOTTOM_THRESHOLD = 80;

export default function useMessageListScroll({
  feedRef,
  bottomRef,
  messages,
  isLoading = false,
  onReachTop,
}: UseMessageListScrollParams) {
  const [isAwayFromBottom, setIsAwayFromBottom] = useState(false);
  const prevScrollHeightRef = useRef(0);
  const prevScrollTopRef = useRef(0);
  const shouldRestoreScrollRef = useRef(false);
  const isInitialLoadRef = useRef(true);

  const handleScroll = () => {
    const feed = feedRef.current;
    if (!feed) return;

    if (feed.scrollTop <= SCROLL_TOP_THRESHOLD && !isLoading) {
      prevScrollHeightRef.current = feed.scrollHeight;
      prevScrollTopRef.current = feed.scrollTop;
      shouldRestoreScrollRef.current = true;
      onReachTop();
    }

    if (isLoading && shouldRestoreScrollRef.current) {
      prevScrollHeightRef.current = feed.scrollHeight;
      prevScrollTopRef.current = feed.scrollTop;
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

  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;

    if (isInitialLoadRef.current && messages.length > 0) {
      scrollToBottom('auto');
      isInitialLoadRef.current = false;
    }
  }, [messages.length, scrollToBottom, feedRef]);

  useLayoutEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;

    if (shouldRestoreScrollRef.current) {
      const scrollHeightDiff = feed.scrollHeight - prevScrollHeightRef.current;

      if (scrollHeightDiff > 0) {
        feed.scrollTop = prevScrollTopRef.current + scrollHeightDiff;
        shouldRestoreScrollRef.current = false;
      }
    }
  }, [messages, feedRef]);

  return {
    isAwayFromBottom,
    handleScroll,
    scrollToBottom,
  };
}
