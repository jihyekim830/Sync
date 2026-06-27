import { ReactEventHandler } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { Avatar } from '@/shared/ui/Avatar';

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

describe('Avatar component', () => {
  it('src가 제공되면 이미지를 정상적으로 렌더링해야 한다', () => {
    render(<Avatar src="https://example.com/avatar.png" alt="Test Avatar" />);

    const img = screen.getByRole('img', { name: 'Test Avatar' });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('src', 'https://example.com/avatar.png');
  });

  it('src가 없을 때 fallback 아이콘과 함께 role="img" div를 렌더링해야 한다', () => {
    render(<Avatar alt="Fallback Avatar" />);

    const fallback = screen.getByRole('img', { name: 'Fallback Avatar' });
    expect(fallback).toBeInTheDocument();
    expect(fallback.tagName.toLowerCase()).toBe('div');
  });

  it('이미지 로드 실패 시 fallback으로 전환되어야 한다', () => {
    render(<Avatar src="https://example.com/broken.png" alt="Broken Avatar" />);

    const img = screen.getByRole('img', { name: 'Broken Avatar' });
    expect(img.tagName.toLowerCase()).toBe('img');

    fireEvent.error(img);

    const fallback = screen.getByRole('img', { name: 'Broken Avatar' });
    expect(fallback).toBeInTheDocument();
    expect(fallback.tagName.toLowerCase()).toBe('div');
  });

});

