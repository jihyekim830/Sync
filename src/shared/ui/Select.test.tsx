import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { Select } from '@/shared/ui/Select';

const quizTypeOptions = [
  { value: 'single', label: '단일 선택' },
  { value: 'multiple', label: '다중 선택' },
  { value: 'short', label: '단답형' },
];

describe('Select component', () => {
  it.each(['default', 'error', 'disabled'] as const)('%s variant를 지원해야 한다', (variant) => {
    render(<Select aria-label={`${variant} select`} options={quizTypeOptions} variant={variant} />);

    expect(screen.getByRole('combobox', { name: `${variant} select` })).toBeInTheDocument();
  });

  it.each(['sm', 'md', 'lg'] as const)('%s size를 지원해야 한다', (size) => {
    render(<Select aria-label={`${size} select`} options={quizTypeOptions} size={size} />);

    expect(screen.getByRole('combobox', { name: `${size} select` })).toHaveAttribute(
      'data-size',
      size,
    );
  });

  it('disabled prop이 true이면 선택 입력이 비활성화되어야 한다', () => {
    render(<Select aria-label="비활성화" disabled options={quizTypeOptions} />);

    expect(screen.getByRole('combobox', { name: '비활성화' })).toBeDisabled();
  });

  it('disabled variant이면 선택 입력이 비활성화되어야 한다', () => {
    render(<Select aria-label="비활성화 variant" options={quizTypeOptions} variant="disabled" />);

    expect(screen.getByRole('combobox', { name: '비활성화 variant' })).toBeDisabled();
  });

  it('error variant이고 message가 있으면 에러 메시지를 하단에 노출해야 한다', () => {
    render(
      <Select
        aria-label="퀴즈 유형"
        message="퀴즈 유형을 선택해 주세요."
        options={quizTypeOptions}
        variant="error"
      />,
    );

    const trigger = screen.getByRole('combobox', { name: '퀴즈 유형' });
    const message = screen.getByText('퀴즈 유형을 선택해 주세요.');

    expect(trigger).toHaveAttribute('aria-invalid', 'true');
    expect(message).toBeInTheDocument();
    expect(message.id).toBe(trigger.getAttribute('aria-describedby'));
  });

  it('options props가 제공되면 제공된 값을 선택지로 렌더링해야 한다', () => {
    render(<Select aria-label="퀴즈 유형" options={quizTypeOptions} />);

    fireEvent.pointerDown(screen.getByRole('combobox', { name: '퀴즈 유형' }), {
      button: 0,
      ctrlKey: false,
      pointerType: 'mouse',
    });

    expect(screen.getByRole('option', { name: '단일 선택' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '다중 선택' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '단답형' })).toBeInTheDocument();
  });

  it('defaultValue props로 제공된 선택지를 최초 렌더링 시 트리거에 표시해야 한다', () => {
    render(
      <Select aria-label="퀴즈 유형" defaultValue="multiple" options={quizTypeOptions} />,
    );

    expect(screen.getByRole('combobox', { name: '퀴즈 유형' })).toHaveTextContent('다중 선택');
  });
});
