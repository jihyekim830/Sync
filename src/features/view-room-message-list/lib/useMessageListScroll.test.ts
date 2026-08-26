import { describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';

import { type MessageWithUserAndStatus } from '@/entities/message/model/types';
import useMessageListScroll from '@/features/view-room-message-list/lib/useMessageListScroll';

const createMockMessage = (
  overrides: Partial<MessageWithUserAndStatus> = {},
): MessageWithUserAndStatus => ({
  id: 'msg-1',
  roomId: 'room-1',
  userId: 'user-a',
  content: '안녕하세요',
  type: 'TEXT',
  createdAt: new Date('2026-06-28T09:00:00+09:00'),
  user: {
    id: 'user-a',
    nickname: '민서',
    profileImg: null,
  },
  ...overrides,
});

describe('useMessageListScroll', () => {
  const createMockFeed = () => {
    const feed = document.createElement('div');
    Object.defineProperties(feed, {
      clientHeight: { configurable: true, value: 500 },
      scrollHeight: { configurable: true, value: 1000 },
    });
    return feed;
  };

  const createMockBottom = () => {
    const bottom = document.createElement('div');
    bottom.scrollIntoView = vi.fn();
    return bottom;
  };

  interface RenderOptions {
    messages?: MessageWithUserAndStatus[];
    isLoading?: boolean;
    currentUserId?: string;
    onReachTop?: () => void;
  }

  const renderMessageListScroll = ({
    messages = [],
    isLoading = false,
    currentUserId = 'user-me',
    onReachTop = vi.fn(),
  }: RenderOptions = {}) => {
    const feed = createMockFeed();
    const bottom = createMockBottom();

    const hook = renderHook<ReturnType<typeof useMessageListScroll>, RenderOptions>(
      (props: RenderOptions = {}) =>
        useMessageListScroll({
          feedRef: { current: feed },
          bottomRef: { current: bottom },
          messages: props.messages ?? messages,
          isLoading: props.isLoading ?? isLoading,
          currentUserId: props.currentUserId ?? currentUserId,
          onReachTop: props.onReachTop ?? onReachTop,
        }),
      {
        initialProps: { messages, isLoading, currentUserId, onReachTop },
      },
    );

    return { ...hook, feed, bottom, onReachTop };
  };

  describe('초기 로드 및 새 메시지 추가 스크롤', () => {
    it('메시지가 없으면 최초 렌더링 시 최하단으로 스크롤하지 않아야 한다', () => {
      const { bottom } = renderMessageListScroll({ messages: [] });

      expect(bottom.scrollIntoView).not.toHaveBeenCalled();
    });

    it('메시지가 있으면 최초 렌더링 시 최하단으로 즉시 스크롤(instant)해야 한다', () => {
      const initialMessage = createMockMessage({ id: 'msg-1' });
      const { bottom } = renderMessageListScroll({ messages: [initialMessage] });

      expect(bottom.scrollIntoView).toHaveBeenCalledWith({
        block: 'end',
        behavior: 'instant',
      });
    });

    it('내가 보낸 새 메시지가 추가되면 최하단으로 즉시 스크롤(instant)해야 한다', () => {
      const initialMessage = createMockMessage({ id: 'msg-1' });
      const { bottom, rerender } = renderMessageListScroll({ messages: [initialMessage] });
      expect(bottom.scrollIntoView).toHaveBeenCalledTimes(1);

      vi.mocked(bottom.scrollIntoView).mockClear();
      rerender({
        messages: [
          initialMessage,
          createMockMessage({ id: 'msg-2', userId: 'user-me', content: '내 메시지' }),
        ],
      });

      expect(bottom.scrollIntoView).toHaveBeenCalledWith({
        block: 'end',
        behavior: 'instant',
      });
    });

    it('전송 중인 임시 메시지가 추가되면 최하단으로 즉시 스크롤해야 한다', () => {
      const initialMessage = createMockMessage({ id: 'msg-1' });
      const { bottom, rerender } = renderMessageListScroll({ messages: [initialMessage] });
      expect(bottom.scrollIntoView).toHaveBeenCalledTimes(1);

      vi.mocked(bottom.scrollIntoView).mockClear();
      rerender({
        messages: [
          initialMessage,
          createMockMessage({
            id: 'msg-optimistic',
            userId: 'user-me',
            status: 'SENDING',
          }),
        ],
      });

      expect(bottom.scrollIntoView).toHaveBeenCalledWith({
        block: 'end',
        behavior: 'instant',
      });
    });

    it('상대방 메시지가 추가되었을 때 사용자가 바닥에 머물러 있었다면 최하단으로 스크롤해야 한다', () => {
      const initialMessage = createMockMessage({ id: 'msg-1' });
      const { bottom, rerender } = renderMessageListScroll({ messages: [initialMessage] });
      expect(bottom.scrollIntoView).toHaveBeenCalledTimes(1);

      vi.mocked(bottom.scrollIntoView).mockClear();
      rerender({
        messages: [initialMessage, createMockMessage({ id: 'msg-other', userId: 'user-other' })],
      });

      expect(bottom.scrollIntoView).toHaveBeenCalledWith({
        block: 'end',
        behavior: 'instant',
      });
    });

    it('상대방 메시지가 추가되었을 때 사용자가 위쪽으로 스크롤한 상태(isAwayFromBottom)라면 자동 스크롤하지 않아야 한다', () => {
      const initialMessage = createMockMessage({ id: 'msg-1' });
      const { result, feed, bottom, rerender } = renderMessageListScroll({
        messages: [initialMessage],
      });

      feed.scrollTop = 100;
      act(() => {
        result.current.handleScroll();
      });
      expect(result.current.isAwayFromBottom).toBe(true);

      vi.mocked(bottom.scrollIntoView).mockClear();
      rerender({
        messages: [initialMessage, createMockMessage({ id: 'msg-other', userId: 'user-other' })],
      });

      expect(bottom.scrollIntoView).not.toHaveBeenCalled();
    });
  });

  describe('상단 스크롤 및 과거 메시지 복원', () => {
    it('스크롤이 상단 임계값에 도달하면 onReachTop 콜백을 호출해야 한다', () => {
      const { result, feed, onReachTop } = renderMessageListScroll();

      feed.scrollTop = 30;
      act(() => {
        result.current.handleScroll();
      });

      expect(onReachTop).toHaveBeenCalledTimes(1);
    });

    it('로딩 중일 때는 상단에 도달해도 onReachTop 콜백을 호출하지 않아야 한다', () => {
      const { result, feed, onReachTop } = renderMessageListScroll({ isLoading: true });

      feed.scrollTop = 10;
      act(() => {
        result.current.handleScroll();
      });

      expect(onReachTop).not.toHaveBeenCalled();
    });

    it('과거 메시지가 상단에 추가되면 이전 스크롤 위치를 유지하도록 복원해야 한다', () => {
      const initialMessage = createMockMessage({ id: 'msg-1' });
      const { result, feed, rerender } = renderMessageListScroll({
        messages: [initialMessage],
      });

      feed.scrollTop = 20;
      act(() => {
        result.current.handleScroll();
      });

      Object.defineProperty(feed, 'scrollHeight', { configurable: true, value: 1500 });
      rerender({
        messages: [createMockMessage({ id: 'msg-0', content: '과거 메시지' }), initialMessage],
      });

      expect(feed.scrollTop).toBe(520);
    });
  });
});
