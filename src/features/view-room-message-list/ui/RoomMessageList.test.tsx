import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { RoomMessageList } from '@/features/view-room-message-list';

beforeAll(() => {
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
});

const mockMessages = [
  {
    id: 'message-1',
    senderId: 'user-minseo',
    senderNickname: '민서',
    content: '테스트 메시지 1',
    type: 'TEXT' as const,
    sentAt: '2026-06-23T20:12:00+09:00',
  },
  {
    id: 'message-2',
    senderId: 'user-me',
    senderNickname: '나',
    content: '테스트 메시지 2',
    type: 'TEXT' as const,
    sentAt: '2026-06-23T20:13:00+09:00',
  },
];

describe('RoomMessageList', () => {
  it('메시지가 주어지면 화면에 렌더링해야 한다', () => {
    render(<RoomMessageList messages={mockMessages} />);
    const messages = screen.getAllByTestId('chat-message');
    expect(messages).toHaveLength(2);
    expect(messages[0]).toHaveAttribute('data-message-id', 'message-1');
  });

  it('메시지가 없으면 메시지를 렌더링하지 않아야 한다', () => {
    render(<RoomMessageList messages={[]} />);
    expect(screen.queryAllByTestId('chat-message')).toHaveLength(0);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('기본 상태(바닥)에서는 하단 이동 버튼을 렌더링하지 않아야 한다', () => {
    render(<RoomMessageList messages={mockMessages} />);
    expect(
      screen.queryByRole('button', { name: '메시지 리스트 최하단으로 이동' }),
    ).not.toBeInTheDocument();
  });

  it('스크롤이 바닥에서 벗어난 경우에만 하단 이동 버튼을 렌더링해야 한다', () => {
    render(<RoomMessageList messages={mockMessages} />);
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

    render(<RoomMessageList messages={mockMessages} />);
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
    render(<RoomMessageList messages={[]} />);
    expect(
      screen.queryByRole('button', { name: '메시지 리스트 최하단으로 이동' }),
    ).not.toBeInTheDocument();
  });
});
