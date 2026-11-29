import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { Spinner } from '@/shared/ui/Spinner';

describe('Spinner component', () => {
  it('기본 md size의 로딩 상태를 접근 가능한 상태로 렌더링해야 한다', () => {
    render(<Spinner />);

    const spinner = screen.getByRole('status', { name: 'Loading' });

    expect(spinner).toBeInTheDocument();
    expect(spinner).toHaveAttribute('data-slot', 'spinner');
    expect(spinner).toHaveAttribute('data-size', 'md');
  });

  it.each(['sm', 'md', 'lg'] as const)('%s size를 지원해야 한다', (size) => {
    render(<Spinner size={size} />);

    expect(screen.getByRole('status', { name: 'Loading' })).toHaveAttribute('data-size', size);
  });

  it('className을 병합해야 한다', () => {
    render(<Spinner className="text-muted-foreground" />);

    expect(screen.getByRole('status', { name: 'Loading' })).toHaveClass('text-muted-foreground');
  });

  it('aria-label을 재정의할 수 있어야 한다', () => {
    render(<Spinner aria-label="퀴즈를 불러오는 중" />);

    expect(screen.getByRole('status', { name: '퀴즈를 불러오는 중' })).toBeInTheDocument();
  });
});
