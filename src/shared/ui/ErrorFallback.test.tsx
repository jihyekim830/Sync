import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import ErrorFallback from '@/shared/ui/ErrorFallback';

describe('ErrorFallback component', () => {
  it('주입받은 커스텀 title과 에러 메시지를 화면에 올바르게 렌더링해야 한다', () => {
    const testTitle = 'MOCK_ERROR_TITLE';
    const testErrorMessage = 'MOCK_ERROR_MESSAGE';
    const mockError = new Error(testErrorMessage);

    render(
      <ErrorFallback
        error={mockError}
        resetErrorBoundary={vi.fn()}
        title={testTitle}
      />,
    );

    expect(screen.getByText(testTitle)).toBeInTheDocument();
    expect(screen.getByText(testErrorMessage)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '다시 시도' })).toBeInTheDocument();
  });

  it('다시 시도 버튼을 클릭하면 resetErrorBoundary 함수가 실행되어야 한다', () => {
    const resetSpy = vi.fn();
    render(<ErrorFallback error={new Error()} resetErrorBoundary={resetSpy} />);

    const button = screen.getByRole('button', { name: '다시 시도' });
    fireEvent.click(button);

    expect(resetSpy).toHaveBeenCalledTimes(1);
  });
});
