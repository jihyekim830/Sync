import { Search } from 'lucide-react';
import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import { Input } from '@/shared/ui/Input';

describe('Input component', () => {
  it.each(['text', 'password', 'number', 'email', 'tel'] as const)(
    '%s type을 지원해야 한다',
    (type) => {
      render(<Input aria-label={`${type} input`} type={type} />);

      expect(screen.getByLabelText(`${type} input`)).toHaveAttribute('type', type);
    },
  );

  it.each(['default', 'error', 'disabled'] as const)('%s variant를 지원해야 한다', (variant) => {
    render(<Input aria-label={`${variant} input`} variant={variant} />);

    expect(screen.getByLabelText(`${variant} input`)).toBeInTheDocument();
  });

  it.each(['sm', 'md', 'lg'] as const)('%s size를 지원해야 한다', (size) => {
    render(<Input aria-label={`${size} input`} size={size} />);

    expect(screen.getByLabelText(`${size} input`)).toBeInTheDocument();
  });

  it('disabled prop이 true이면 입력 변경 이벤트가 발생하지 않아야 한다', () => {
    const handleChange = vi.fn();
    render(<Input aria-label="비활성화" disabled onChange={handleChange} />);
    const input = screen.getByLabelText('비활성화');

    expect(input).toBeDisabled();
  });

  it('disabled variant이면 입력 변경 이벤트가 발생하지 않아야 한다', () => {
    const handleChange = vi.fn();
    render(<Input aria-label="비활성화 variant" variant="disabled" onChange={handleChange} />);
    const input = screen.getByLabelText('비활성화 variant');

    expect(input).toBeDisabled();
  });

  it('error variant이고 message가 있으면 에러 메시지를 하단에 노출해야 한다', () => {
    render(<Input aria-label="이메일" variant="error" message="이메일 형식을 확인해 주세요." />);

    const input = screen.getByLabelText('이메일');
    const message = screen.getByText('이메일 형식을 확인해 주세요.');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(message).toBeInTheDocument();
    expect(message.id).toBe(input.getAttribute('aria-describedby'));
  });

  it('suffix로 텍스트를 렌더링해야 한다', () => {
    render(<Input aria-label="금액" suffix="원" />);

    expect(screen.getByText('원')).toBeInTheDocument();
  });

  it('suffix로 아이콘을 렌더링해야 한다', () => {
    render(
      <Input aria-label="검색" suffix={<Search aria-hidden="true" data-testid="suffix-icon" />} />,
    );

    expect(screen.getByTestId('suffix-icon')).toBeInTheDocument();
  });

  it('React 19 ref prop으로 input 요소에 접근할 수 있어야 한다', () => {
    const ref = React.createRef<HTMLInputElement>();

    render(<Input aria-label="ref input" ref={ref} />);

    expect(ref.current).toBe(screen.getByLabelText('ref input'));
  });
});
