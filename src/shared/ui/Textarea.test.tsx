import * as React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { Textarea } from '@/shared/ui/Textarea';

describe('Textarea component', () => {
  it.each(['default', 'disabled', 'readonly', 'error'] as const)(
    '%s variant를 지원해야 한다',
    (variant) => {
      render(<Textarea aria-label={`${variant} textarea`} variant={variant} />);

      expect(screen.getByLabelText(`${variant} textarea`)).toBeInTheDocument();
    },
  );

  it.each(['sm', 'md', 'lg'] as const)('%s size를 지원해야 한다', (size) => {
    render(<Textarea aria-label={`${size} textarea`} size={size} />);

    expect(screen.getByLabelText(`${size} textarea`)).toBeInTheDocument();
  });

  it('disabled prop이 true이면 입력이 비활성화되어야 한다', () => {
    render(<Textarea aria-label="비활성화" disabled />);

    expect(screen.getByLabelText('비활성화')).toBeDisabled();
  });

  it('disabled variant이면 입력이 비활성화되어야 한다', () => {
    render(<Textarea aria-label="비활성화 variant" variant="disabled" />);

    expect(screen.getByLabelText('비활성화 variant')).toBeDisabled();
  });

  it('readonly prop이 true이면 읽기 전용으로 설정되어야 한다', () => {
    render(<Textarea aria-label="읽기 전용" readOnly />);

    expect(screen.getByLabelText('읽기 전용')).toHaveAttribute('readonly');
  });

  it('readonly variant이면 읽기 전용으로 설정되어야 한다', () => {
    render(<Textarea aria-label="읽기 전용 variant" variant="readonly" />);

    expect(screen.getByLabelText('읽기 전용 variant')).toHaveAttribute('readonly');
  });

  it('error variant이고 message가 있으면 에러 메시지와 접근성 속성을 제공해야 한다', () => {
    render(<Textarea aria-label="답변" variant="error" message="답변을 입력해 주세요." />);

    const textarea = screen.getByLabelText('답변');
    const message = screen.getByText('답변을 입력해 주세요.');

    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(message).toHaveAttribute('aria-live', 'polite');
    expect(message.id).toBe(textarea.getAttribute('aria-describedby'));
  });

  it('React 19 ref prop으로 textarea 요소에 접근할 수 있어야 한다', () => {
    const ref = React.createRef<HTMLTextAreaElement>();

    render(<Textarea aria-label="ref textarea" ref={ref} />);

    expect(ref.current).toBe(screen.getByLabelText('ref textarea'));
  });
});
