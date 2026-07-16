import { ReactEventHandler } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import MessageBubble from '@/entities/message/ui/MessageBubble';

vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    className,
    onError,
  }: {
    src: string;
    alt: string;
    className?: string;
    onError?: ReactEventHandler<HTMLImageElement>;
  }) => {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={className} onError={onError} />;
  },
}));

const mockMessage = {
  id: 'msg-1',
  roomId: 'room-1',
  userId: 'user-a',
  content: '안녕하세요.',
  type: 'TEXT' as const,
  createdAt: new Date('2026-06-28T09:00:00+09:00'),
  user: {
    id: 'user-a',
    nickname: '민서',
    profileImg: 'https://example.com/profile.png',
  },
};

describe('MessageBubble', () => {
  it('자신의 메시지(isMyMessage=true)인 경우 닉네임과 아바타를 렌더링하지 않아야 한다', () => {
    const { container } = render(<MessageBubble message={mockMessage} isMyMessage={true} />);

    expect(screen.queryByText('민서')).not.toBeInTheDocument();

    const avatarImg = container.querySelector('img');
    expect(avatarImg).not.toBeInTheDocument();
    expect(screen.getByRole('listitem')).toHaveAttribute('data-is-my-message', 'true');
  });

  it('상대방 메시지(isMyMessage=false)인 경우 닉네임과 아바타를 렌더링해야 한다', () => {
    const { container } = render(<MessageBubble message={mockMessage} isMyMessage={false} />);

    expect(screen.getByText('민서')).toBeInTheDocument();

    const avatarImg = container.querySelector('img');
    expect(avatarImg).toBeInTheDocument();
    expect(avatarImg).toHaveAttribute('src', 'https://example.com/profile.png');
    expect(screen.getByRole('listitem')).toHaveAttribute('data-is-my-message', 'false');
  });

  it('이미지 타입(type=IMAGE) 메시지인 경우 이미지를 렌더링해야 한다', () => {
    const mockImageMessage = {
      ...mockMessage,
      content: 'https://example.com/test.png',
      type: 'IMAGE' as const,
    };
    render(<MessageBubble message={mockImageMessage} isMyMessage={false} />);

    const img = screen.getByRole('img');
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('src', 'https://example.com/test.png');
  });
});
