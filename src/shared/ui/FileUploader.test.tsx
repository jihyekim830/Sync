import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { FileUploader } from '@/shared/ui/FileUploader';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('FileUploader component', () => {
  it.each(['default', 'disabled', 'error'] as const)('%s variant를 지원해야 한다', (variant) => {
    render(<FileUploader aria-label={`${variant} file uploader`} variant={variant} />);

    expect(screen.getByLabelText(`${variant} file uploader`)).toBeInTheDocument();
  });

  it.each(['sm', 'md', 'lg'] as const)('%s size를 지원해야 한다', (size) => {
    render(<FileUploader aria-label={`${size} file uploader`} size={size} />);

    expect(screen.getByLabelText(`${size} file uploader`)).toBeInTheDocument();
  });

  it('disabled prop이 true이면 파일 입력이 비활성화되어야 한다', () => {
    render(<FileUploader aria-label="비활성화 파일 업로더" disabled />);

    expect(screen.getByLabelText('비활성화 파일 업로더')).toBeDisabled();
  });

  it('disabled variant이면 파일 입력이 비활성화되어야 한다', () => {
    render(<FileUploader aria-label="비활성화 variant 파일 업로더" variant="disabled" />);

    expect(screen.getByLabelText('비활성화 variant 파일 업로더')).toBeDisabled();
  });

  it('error variant이고 message가 있으면 에러 메시지를 하단에 노출해야 한다', () => {
    render(
      <FileUploader
        aria-label="퀴즈 파일"
        variant="error"
        message="CSV 파일만 업로드할 수 있습니다."
      />,
    );

    const input = screen.getByLabelText('퀴즈 파일');
    const message = screen.getByText('CSV 파일만 업로드할 수 있습니다.');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(message).toHaveAttribute('aria-live', 'polite');
    expect(message.id).toBe(input.getAttribute('aria-describedby'));
  });

  it('maxSize가 제공되면 업로더 우측 하단에 표시해야 한다', () => {
    render(<FileUploader aria-label="이미지 파일" maxSize={5 * 1024 * 1024} />);

    expect(screen.getByText(/5 MB/)).toBeInTheDocument();
    expect(screen.getByText(/5 MB/)).toHaveAttribute('data-slot', 'file-uploader-max-size');
  });

  it('파일을 드래그하는 동안 업로더 영역에 피드백 상태를 제공해야 한다', () => {
    render(<FileUploader aria-label="드래그 파일 업로더" />);

    const dropzone = screen.getByTestId('file-uploader-dropzone');

    fireEvent.dragEnter(dropzone);

    expect(dropzone).toHaveAttribute('data-dragging', 'true');

    fireEvent.dragLeave(dropzone);

    expect(dropzone).toHaveAttribute('data-dragging', 'false');
  });

  it('파일을 드롭하면 file input에 파일을 등록하고 change 이벤트를 발생시켜야 한다', () => {
    const handleChange = vi.fn();
    const file = new File(['type,title'], 'quiz.csv', { type: 'text/csv' });
    class MockDataTransfer {
      files: File[] = [];

      items = {
        add: (item: File) => {
          this.files.push(item);
        },
      };
    }
    vi.stubGlobal('DataTransfer', MockDataTransfer);

    render(<FileUploader aria-label="드롭 파일 업로더" onChange={handleChange} />);

    const input = screen.getByLabelText('드롭 파일 업로더') as HTMLInputElement;
    const dropzone = screen.getByTestId('file-uploader-dropzone');
    Object.defineProperty(input, 'files', {
      configurable: true,
      writable: true,
      value: [],
    });

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [file],
      },
    });

    expect(input.files?.[0]).toBe(file);
    expect(handleChange).toHaveBeenCalledTimes(1);
  });

  it('React 19 ref prop으로 file input 요소에 접근할 수 있어야 한다', () => {
    const ref = React.createRef<HTMLInputElement>();

    render(<FileUploader aria-label="ref file uploader" ref={ref} />);

    expect(ref.current).toBe(screen.getByLabelText('ref file uploader'));
  });
});
