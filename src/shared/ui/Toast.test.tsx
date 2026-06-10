import { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import { Toast, toast } from '@/shared/ui/Toast';

vi.mock('sonner', async () => {
  type ToastIcons = {
    error?: ReactNode;
    info?: ReactNode;
    loading?: ReactNode;
    success?: ReactNode;
    warning?: ReactNode;
  };

  return {
    Toaster: ({
      icons,
      position,
      toastOptions,
    }: {
      icons?: ToastIcons;
      position?: string;
      toastOptions?: { classNames?: { toast?: string } };
    }) => (
      <section
        aria-label="toast-region"
        data-position={position}
        data-toast-class={toastOptions?.classNames?.toast}
      >
        <div data-testid="success-icon">{icons?.success}</div>
        <div data-testid="error-icon">{icons?.error}</div>
        <div data-testid="warning-icon">{icons?.warning}</div>
        <div data-testid="info-icon">{icons?.info}</div>
        <div data-testid="loading-icon">{icons?.loading}</div>
      </section>
    ),
    toast: {
      message: vi.fn(),
      success: vi.fn(),
      error: vi.fn(),
      warning: vi.fn(),
      info: vi.fn(),
      promise: vi.fn(),
    },
  };
});

describe('Toast component', () => {
  it('화면 우측 상단에 토스트 영역을 렌더링해야 한다', () => {
    render(<Toast />);

    expect(screen.getByLabelText('toast-region')).toHaveAttribute('data-position', 'top-right');
  });

  it('공통 디자인 토큰을 사용하는 toast class를 전달해야 한다', () => {
    render(<Toast />);

    expect(screen.getByLabelText('toast-region')).toHaveAttribute(
      'data-toast-class',
      expect.stringContaining('bg-card'),
    );
    expect(screen.getByLabelText('toast-region')).toHaveAttribute(
      'data-toast-class',
      expect.stringContaining('text-card-foreground'),
    );
  });

  it('toast helper가 default, success, error, warning, info, promise API를 제공해야 한다', () => {
    expect(toast.default).toEqual(expect.any(Function));
    expect(toast.success).toEqual(expect.any(Function));
    expect(toast.error).toEqual(expect.any(Function));
    expect(toast.warning).toEqual(expect.any(Function));
    expect(toast.info).toEqual(expect.any(Function));
    expect(toast.promise).toEqual(expect.any(Function));
  });
});
