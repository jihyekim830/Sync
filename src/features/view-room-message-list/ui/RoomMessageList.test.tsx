import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { useMessages } from '@/entities/message/api/useMessages';
import { RoomMessageList } from '@/features/view-room-message-list';

vi.mock('@/entities/message/api/useMessages', () => ({
  useMessages: vi.fn(),
}));

vi.mock('@/entities/message/api/useMessageSubscription', () => ({
  useMessageSubscription: vi.fn(),
}));

vi.mock('@/entities/message/ui/MessageBubble', () => ({
  default: ({ message }: { message: { id: string; content: string } }) => (
    <li data-testid="chat-message" data-message-id={message.id}>
      {message.content}
    </li>
  ),
}));

beforeAll(() => {
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
});

const renderRoomMessageList = (roomId: string) => {
  return render(<RoomMessageList roomId={roomId} />);
};

const mockMessages = [
  {
    id: 'message-1',
    roomId: 'room-1',
    userId: 'user-minseo',
    content: '테스트 메시지 1',
    type: 'TEXT' as const,
    createdAt: new Date('2026-06-23T20:12:00+09:00'),
    user: {
      id: 'user-minseo',
      nickname: '민서',
      profileImg: null,
    },
  },
  {
    id: 'message-2',
    roomId: 'room-1',
    userId: 'user-me',
    content: '테스트 메시지 2',
    type: 'TEXT' as const,
    createdAt: new Date('2026-06-23T20:13:00+09:00'),
    user: {
      id: 'user-me',
      nickname: '나',
      profileImg: null,
    },
  },
];

describe('RoomMessageList', () => {
  beforeEach(() => {
    vi.mocked(useMessages).mockReturnValue({
      data: {
        pages: [{ messages: mockMessages, nextCursor: null, hasMore: false }],
        pageParams: [undefined],
      },
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as unknown as ReturnType<typeof useMessages>);
  });

  it('메시지가 주어지면 화면에 렌더링해야 한다', () => {
    renderRoomMessageList('room-1');
    const messages = screen.getAllByTestId('chat-message');
    expect(messages).toHaveLength(2);
    expect(messages[0]).toHaveAttribute('data-message-id', 'message-1');
  });

  it('메시지가 없으면 메시지를 렌더링하지 않아야 한다', () => {
    vi.mocked(useMessages).mockReturnValue({
      data: {
        pages: [{ messages: [], nextCursor: null, hasMore: false }],
        pageParams: [undefined],
      },
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as unknown as ReturnType<typeof useMessages>);

    renderRoomMessageList('room-1');
    expect(screen.queryAllByTestId('chat-message')).toHaveLength(0);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('기본 상태(바닥)에서는 하단 이동 버튼을 렌더링하지 않아야 한다', () => {
    renderRoomMessageList('room-1');
    expect(
      screen.queryByRole('button', { name: '메시지 리스트 최하단으로 이동' }),
    ).not.toBeInTheDocument();
  });

  it('스크롤이 바닥에서 벗어난 경우에만 하단 이동 버튼을 렌더링해야 한다', () => {
    renderRoomMessageList('room-1');
    const feed = screen.getByRole('log', { name: '메시지 피드' });

    // 바닥에서 위로 80px 이상 스크롤된 상태
    Object.defineProperties(feed, {
      clientHeight: { configurable: true, value: 300 },
      scrollHeight: { configurable: true, value: 900 },
      scrollTop: { configurable: true, value: 100 },
    });

    fireEvent.scroll(feed);

    expect(
      screen.getByRole('button', { name: '메시지 리스트 최하단으로 이동' }),
    ).toBeInTheDocument();
  });

  it('하단 이동 버튼을 클릭하면 최하단으로 스크롤이 이동해야 한다', () => {
    const scrollIntoViewSpy = vi.fn();
    window.HTMLElement.prototype.scrollIntoView = scrollIntoViewSpy;

    renderRoomMessageList('room-1');
    const feed = screen.getByRole('log', { name: '메시지 피드' });

    // 바닥에서 벗어난 상태
    Object.defineProperties(feed, {
      clientHeight: { configurable: true, value: 300 },
      scrollHeight: { configurable: true, value: 900 },
      scrollTop: { configurable: true, value: 100 },
    });

    fireEvent.scroll(feed);

    const button = screen.getByRole('button', { name: '메시지 리스트 최하단으로 이동' });
    fireEvent.click(button);

    expect(scrollIntoViewSpy).toHaveBeenCalled();
  });

  it('메시지가 없으면 하단 이동 버튼을 렌더링하지 않아야 한다', () => {
    vi.mocked(useMessages).mockReturnValue({
      data: {
        pages: [{ messages: [], nextCursor: null, hasMore: false }],
        pageParams: [undefined],
      },
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as unknown as ReturnType<typeof useMessages>);

    renderRoomMessageList('room-1');
    expect(
      screen.queryByRole('button', { name: '메시지 리스트 최하단으로 이동' }),
    ).not.toBeInTheDocument();
  });

  it('상단에 도달하면 과거 메시지를 조회해야 한다', () => {
    const fetchNextPageMock = vi.fn();

    vi.mocked(useMessages).mockReturnValue({
      data: {
        pages: [{ messages: mockMessages, nextCursor: '2026-06-23T20:12:00+09:00', hasMore: true }],
        pageParams: [undefined],
      },
      fetchNextPage: fetchNextPageMock,
      hasNextPage: true,
      isFetchingNextPage: false,
    } as unknown as ReturnType<typeof useMessages>);

    renderRoomMessageList('room-1');

    const feed = screen.getByRole('log', { name: '메시지 피드' });
    Object.defineProperties(feed, {
      clientHeight: { configurable: true, value: 300 },
      scrollHeight: { configurable: true, value: 900, writable: true },
      scrollTop: { configurable: true, value: 0, writable: true },
    });

    fireEvent.scroll(feed);

    expect(fetchNextPageMock).toHaveBeenCalled();
  });

  it('로딩 중일 때는 상단에 도달해도 과거 메시지를 추가 조회하지 않아야 한다', () => {
    const fetchNextPageMock = vi.fn();

    vi.mocked(useMessages).mockReturnValue({
      data: {
        pages: [{ messages: mockMessages, nextCursor: '2026-06-23T20:12:00+09:00', hasMore: true }],
        pageParams: [undefined],
      },
      fetchNextPage: fetchNextPageMock,
      hasNextPage: true,
      isFetchingNextPage: true,
    } as unknown as ReturnType<typeof useMessages>);

    renderRoomMessageList('room-1');

    const feed = screen.getByRole('log', { name: '메시지 피드' });
    Object.defineProperties(feed, {
      clientHeight: { configurable: true, value: 300 },
      scrollHeight: { configurable: true, value: 900, writable: true },
      scrollTop: { configurable: true, value: 0, writable: true },
    });

    fireEvent.scroll(feed);

    expect(fetchNextPageMock).not.toHaveBeenCalled();
  });

  it('더 가져올 과거 메시지가 없을 때는 상단에 도달해도 과거 메시지를 추가 조회하지 않아야 한다', () => {
    const fetchNextPageMock = vi.fn();

    vi.mocked(useMessages).mockReturnValue({
      data: {
        pages: [{ messages: mockMessages, nextCursor: null, hasMore: false }],
        pageParams: [undefined],
      },
      fetchNextPage: fetchNextPageMock,
      hasNextPage: false,
      isFetchingNextPage: false,
    } as unknown as ReturnType<typeof useMessages>);

    renderRoomMessageList('room-1');

    const feed = screen.getByRole('log', { name: '메시지 피드' });
    Object.defineProperties(feed, {
      clientHeight: { configurable: true, value: 300 },
      scrollHeight: { configurable: true, value: 900, writable: true },
      scrollTop: { configurable: true, value: 0, writable: true },
    });

    fireEvent.scroll(feed);

    expect(fetchNextPageMock).not.toHaveBeenCalled();
  });

  it('데이터 fetching 중일 때는 스켈레톤 UI를 렌더링해야 한다', () => {
    vi.mocked(useMessages).mockImplementation(() => {
      throw new Promise(() => {});
    });

    renderRoomMessageList('room-1');

    const skeletons = screen.getAllByRole('listitem', { hidden: true });
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('에러가 발생하면 에러 폴백 UI를 렌더링해야 한다', () => {
    vi.mocked(useMessages).mockImplementation(() => {
      throw new Error('API 로드 에러');
    });

    renderRoomMessageList('room-1');

    expect(screen.getByText('API 로드 에러')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '다시 시도' })).toBeInTheDocument();
  });
});
