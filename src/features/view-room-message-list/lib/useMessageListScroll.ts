import { RefObject, useState } from 'react';

interface UseMessageListScrollParams {
  feedRef: RefObject<HTMLDivElement | null>;
  bottomRef: RefObject<HTMLDivElement | null>;
}

export default function useMessageListScroll({ feedRef, bottomRef }: UseMessageListScrollParams) {
  const [isAwayFromBottom, setIsAwayFromBottom] = useState(false);

  const handleScroll = () => {
    const feed = feedRef.current;
    if (!feed) return;

    const distanceFromBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight;
    setIsAwayFromBottom(distanceFromBottom > 80);
  };

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    const bottom = bottomRef.current;
    if (!bottom) return;

    bottom.scrollIntoView({ block: 'end', behavior });
    setIsAwayFromBottom(false);
  };

  return {
    isAwayFromBottom,
    handleScroll,
    scrollToBottom,
  };
}
