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

const MOCK_CLIENT_HEIGHT = 500;
const MOCK_SCROLL_HEIGHT = 1000;
const SCROLL_POSITION_AWAY_FROM_BOTTOM = 200;
const SCROLL_POSITION_NEAR_BOTTOM = 450;
const SCROLL_POSITION_REACH_TOP = 30;

describe('useMessageListScroll', () => {
  const createMockFeed = () => {
    const feed = document.createElement('div');
    feed.scrollTop = 0;
    Object.defineProperties(feed, {
      clientHeight: { configurable: true, value: MOCK_CLIENT_HEIGHT },
      scrollHeight: { configurable: true, value: MOCK_SCROLL_HEIGHT },
    });
    feed.scrollTo = vi.fn();
    return feed;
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

    const hook = renderHook<ReturnType<typeof useMessageListScroll>, RenderOptions>(
      (props: RenderOptions = {}) =>
        useMessageListScroll({
          feedRef: { current: feed },
          messages: props.messages ?? messages,
          isLoading: props.isLoading ?? isLoading,
          currentUserId: props.currentUserId ?? currentUserId,
          onReachTop: props.onReachTop ?? onReachTop,
        }),
      {
        initialProps: { messages, isLoading, currentUserId, onReachTop },
      },
    );

    return { ...hook, feed, onReachTop };
  };

  describe('초기 로드 및 새 메시지 추가 스크롤', () => {
    it('메시지가 없으면 최초 렌더링 시 최하단으로 스크롤하지 않아야 한다', () => {
      const { feed } = renderMessageListScroll({ messages: [] });

      expect(feed.scrollTop).toBe(0);
    });

    it('메시지가 있으면 최초 렌더링 시 최하단으로 즉시 스크롤해야 한다', () => {
      const initialMessage = createMockMessage({ id: 'msg-1' });
      const { feed } = renderMessageListScroll({ messages: [initialMessage] });

      expect(feed.scrollTop).toBe(MOCK_SCROLL_HEIGHT);
    });

    it('사용자가 위쪽으로 스크롤한 상태여도 내가 보낸 새 메시지가 추가되면 최하단으로 즉시 스크롤해야 한다', () => {
      const initialMessage = createMockMessage({ id: 'msg-1' });
      const { result, feed, rerender } = renderMessageListScroll({ messages: [initialMessage] });
      expect(feed.scrollTop).toBe(MOCK_SCROLL_HEIGHT);

      feed.scrollTop = SCROLL_POSITION_AWAY_FROM_BOTTOM;
      act(() => {
        result.current.handleScroll();
      });
      expect(result.current.isAwayFromBottom).toBe(true);

      rerender({
        messages: [
          initialMessage,
          createMockMessage({ id: 'msg-2', userId: 'user-me', content: '내 메시지' }),
        ],
      });

      expect(feed.scrollTop).toBe(MOCK_SCROLL_HEIGHT);
      expect(result.current.isAwayFromBottom).toBe(false);
    });

    it('상대방 메시지가 추가되었을 때 사용자가 바닥에 머물러 있었다면 최하단으로 스크롤해야 한다', () => {
      const initialMessage = createMockMessage({ id: 'msg-1' });
      const { result, feed, rerender } = renderMessageListScroll({ messages: [initialMessage] });
      expect(feed.scrollTop).toBe(MOCK_SCROLL_HEIGHT);
      expect(result.current.isAwayFromBottom).toBe(false);

      rerender({
        messages: [initialMessage, createMockMessage({ id: 'msg-other', userId: 'user-other' })],
      });

      expect(feed.scrollTop).toBe(MOCK_SCROLL_HEIGHT);
      expect(result.current.isAwayFromBottom).toBe(false);
    });

    it('상대방 메시지가 추가되었을 때 사용자가 위쪽으로 스크롤한 상태라면 자동 스크롤하지 않아야 한다', () => {
      const initialMessage = createMockMessage({ id: 'msg-1' });
      const { result, feed, rerender } = renderMessageListScroll({
        messages: [initialMessage],
      });

      feed.scrollTop = SCROLL_POSITION_AWAY_FROM_BOTTOM;
      act(() => {
        result.current.handleScroll();
      });
      expect(result.current.isAwayFromBottom).toBe(true);

      rerender({
        messages: [initialMessage, createMockMessage({ id: 'msg-other', userId: 'user-other' })],
      });

      expect(feed.scrollTop).toBe(SCROLL_POSITION_AWAY_FROM_BOTTOM);
      expect(result.current.isAwayFromBottom).toBe(true);
    });
  });

  describe('상단 스크롤 및 과거 메시지 복원', () => {
    it('스크롤이 상단 임계값에 도달하면 onReachTop 콜백을 호출해야 한다', () => {
      const { result, feed, onReachTop } = renderMessageListScroll();

      feed.scrollTop = SCROLL_POSITION_REACH_TOP;
      act(() => {
        result.current.handleScroll();
      });

      expect(onReachTop).toHaveBeenCalledTimes(1);
    });

    it('로딩 중일 때는 상단에 도달해도 onReachTop 콜백을 호출하지 않아야 한다', () => {
      const { result, feed, onReachTop } = renderMessageListScroll({ isLoading: true });

      feed.scrollTop = SCROLL_POSITION_REACH_TOP;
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

      feed.scrollTop = SCROLL_POSITION_REACH_TOP;
      act(() => {
        result.current.handleScroll();
      });

      const addedScrollHeight = 500;
      const newScrollHeight = MOCK_SCROLL_HEIGHT + addedScrollHeight;
      Object.defineProperty(feed, 'scrollHeight', { configurable: true, value: newScrollHeight });

      rerender({
        messages: [createMockMessage({ id: 'msg-0', content: '과거 메시지' }), initialMessage],
      });

      expect(feed.scrollTop).toBe(SCROLL_POSITION_REACH_TOP + addedScrollHeight);
    });
  });

  describe('수동 스크롤 및 상태 제어', () => {
    it('scrollToBottom 호출 시 최하단으로 이동하고 isAwayFromBottom이 false로 리셋되어야 한다', () => {
      const { result, feed } = renderMessageListScroll({
        messages: [createMockMessage({ id: 'msg-1' })],
      });

      feed.scrollTop = SCROLL_POSITION_AWAY_FROM_BOTTOM;
      act(() => {
        result.current.handleScroll();
      });
      expect(result.current.isAwayFromBottom).toBe(true);

      act(() => {
        result.current.scrollToBottom();
      });
      expect(feed.scrollTop).toBe(MOCK_SCROLL_HEIGHT);
      expect(result.current.isAwayFromBottom).toBe(false);
    });

    it('사용자가 스크롤을 다시 바닥 근처로 내리면 isAwayFromBottom이 false로 변경되어야 한다', () => {
      const { result, feed } = renderMessageListScroll({
        messages: [createMockMessage({ id: 'msg-1' })],
      });

      feed.scrollTop = SCROLL_POSITION_AWAY_FROM_BOTTOM;
      act(() => {
        result.current.handleScroll();
      });
      expect(result.current.isAwayFromBottom).toBe(true);

      feed.scrollTop = SCROLL_POSITION_NEAR_BOTTOM;
      act(() => {
        result.current.handleScroll();
      });
      expect(result.current.isAwayFromBottom).toBe(false);
    });
  });
});
