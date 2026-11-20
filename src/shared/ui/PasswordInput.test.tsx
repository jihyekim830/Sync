import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { PasswordInput } from '@/shared/ui/PasswordInput';

describe('PasswordInput component', () => {
  it('기본 상태에서는 비밀번호 타입으로 렌더링되어야 한다', () => {
    render(<PasswordInput aria-label="비밀번호" />);

    const input = screen.getByLabelText('비밀번호');
    const toggleButton = screen.getByRole('button', { name: '비밀번호 보기' });

    expect(input).toHaveAttribute('type', 'password');
    expect(toggleButton).toHaveAttribute('type', 'button');
    expect(toggleButton).toHaveAttribute('aria-pressed', 'false');
  });

  it('토글 버튼을 클릭하면 비밀번호 표시/숨김 상태가 전환되어야 한다', () => {
    render(<PasswordInput aria-label="비밀번호" />);

    const input = screen.getByLabelText('비밀번호');
    const showButton = screen.getByRole('button', { name: '비밀번호 보기' });

    fireEvent.click(showButton);

    expect(input).toHaveAttribute('type', 'text');
    const hideButton = screen.getByRole('button', { name: '비밀번호 숨기기' });
    expect(hideButton).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(hideButton);

    expect(input).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: '비밀번호 보기' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it.each(['default', 'error', 'disabled'] as const)('%s variant를 지원해야 한다', (variant) => {
    render(<PasswordInput aria-label={`${variant} password`} variant={variant} />);

    expect(screen.getByLabelText(`${variant} password`)).toBeInTheDocument();
  });

  it.each(['sm', 'md', 'lg'] as const)('%s size를 지원해야 한다', (size) => {
    render(<PasswordInput aria-label={`${size} password`} size={size} />);

    expect(screen.getByLabelText(`${size} password`)).toBeInTheDocument();
  });

  it('disabled prop이 true이면 입력 필드와 토글 버튼이 모두 비활성화되어야 한다', () => {
    render(<PasswordInput aria-label="비활성화 비밀번호" disabled />);

    const input = screen.getByLabelText('비활성화 비밀번호');
    const toggleButton = screen.getByRole('button', { name: '비밀번호 보기' });

    expect(input).toBeDisabled();
    expect(toggleButton).toBeDisabled();

    fireEvent.click(toggleButton);
    expect(input).toHaveAttribute('type', 'password');
  });

  it('disabled variant이면 입력 필드와 토글 버튼이 모두 비활성화되어야 한다', () => {
    render(<PasswordInput aria-label="비활성화 variant 비밀번호" variant="disabled" />);

    const input = screen.getByLabelText('비활성화 variant 비밀번호');
    const toggleButton = screen.getByRole('button', { name: '비밀번호 보기' });

    expect(input).toBeDisabled();
    expect(toggleButton).toBeDisabled();
  });

  it('error variant이고 message가 있으면 에러 메시지를 하단에 노출해야 한다', () => {
    render(
      <PasswordInput
        aria-label="비밀번호"
        variant="error"
        message="비밀번호는 최소 6자 이상이어야 합니다."
      />,
    );

    const input = screen.getByLabelText('비밀번호');
    const message = screen.getByText('비밀번호는 최소 6자 이상이어야 합니다.');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(message).toBeInTheDocument();
    expect(message.id).toBe(input.getAttribute('aria-describedby'));
  });

  it('ref prop으로 input 요소에 접근할 수 있어야 한다', () => {
    const ref = createRef<HTMLInputElement>();

    render(<PasswordInput aria-label="ref password" ref={ref} />);

    expect(ref.current).toBe(screen.getByLabelText('ref password'));
  });
});
