import { Plus } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { Button } from '@/shared/ui/Button';

describe('Button component', () => {
  it('children으로 텍스트와 아이콘을 함께 렌더링해야 한다', () => {
    render(
      <Button>
        <Plus aria-hidden="true" data-testid="button-icon" />새 퀴즈
      </Button>,
    );

    expect(screen.getByRole('button', { name: '새 퀴즈' })).toBeInTheDocument();
    expect(screen.getByTestId('button-icon')).toBeInTheDocument();
  });

  it.each(['primary', 'secondary', 'ghost', 'outline', 'disabled', 'destructive'] as const)(
    '%s variant를 지원해야 한다',
    (variant) => {
      render(<Button variant={variant}>{variant}</Button>);

      expect(screen.getByRole('button', { name: variant })).toBeInTheDocument();
    },
  );

  it.each(['sm', 'md', 'lg'] as const)('%s size를 지원해야 한다', (size) => {
    render(<Button size={size}>{size}</Button>);

    expect(screen.getByRole('button', { name: size })).toBeInTheDocument();
  });

  it('disabled prop이 true이면 클릭 이벤트가 발생하지 않아야 한다', () => {
    const handleClick = vi.fn();

    render(
      <Button disabled onClick={handleClick}>
        비활성화
      </Button>,
    );

    const button = screen.getByRole('button', { name: '비활성화' });

    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('disabled variant이면 클릭 이벤트가 발생하지 않아야 한다', () => {
    const handleClick = vi.fn();

    render(
      <Button variant="disabled" onClick={handleClick}>
        비활성화 variant
      </Button>,
    );

    const button = screen.getByRole('button', { name: '비활성화 variant' });

    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });
});
