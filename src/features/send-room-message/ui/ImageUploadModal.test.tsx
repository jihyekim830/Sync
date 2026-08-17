import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import useSendMessage from '@/entities/message/api/useSendMessage';
import { ImageUploadModal } from '@/features/send-room-message/ui/ImageUploadModal';
import { compressImage } from '@/shared/lib/image';

vi.mock('@/shared/lib/image', () => ({
  compressImage: vi.fn(),
}));

vi.mock('@/entities/message/api/useSendMessage', () => ({
  default: vi.fn(),
}));

const ROOM_ID = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';

describe('ImageUploadModal', () => {
  const onOpenChange = vi.fn();
  const mockMutate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(compressImage).mockImplementation(async (file) => file);
    vi.mocked(useSendMessage).mockReturnValue({
      mutate: mockMutate,
      isPending: false,
    } as never);
    URL.createObjectURL = vi.fn().mockReturnValue('https://example.com/test-preview.png');
    URL.revokeObjectURL = vi.fn();
  });

  const renderModal = (open = true) =>
    render(<ImageUploadModal roomId={ROOM_ID} open={open} onOpenChange={onOpenChange} />);

  describe('정상 동작', () => {
    it('파일을 선택하면 미리보기 이미지를 표시하고 전송 버튼을 활성화한다', async () => {
      renderModal();

      const file = new File(['dummy'], 'test.png', { type: 'image/png' });
      const input = screen
        .getByTestId('file-uploader-dropzone')
        .querySelector('input[type="file"]')!;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(screen.getByRole('img')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: '전송' })).toBeEnabled();
      });
    });

    it('이미지 전송 성공 시 모달을 닫는다', async () => {
      mockMutate.mockImplementation((_variables, options) => {
        options?.onSuccess?.();
      });

      renderModal();

      const file = new File(['dummy'], 'test.png', { type: 'image/png' });
      const input = screen
        .getByTestId('file-uploader-dropzone')
        .querySelector('input[type="file"]')!;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: '전송' })).toBeEnabled();
      });

      fireEvent.click(screen.getByRole('button', { name: '전송' }));

      await waitFor(() => {
        expect(onOpenChange).toHaveBeenCalledWith(false);
      });
    });

    it('닫기 버튼을 누르면 모달을 닫는다', () => {
      renderModal();

      fireEvent.click(screen.getByRole('button', { name: '모달 닫기' }));

      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  describe('에러 처리', () => {
    it('이미지 압축 실패 시 에러 메시지를 표시한다', async () => {
      const errorMessage = '이미지 파일만 처리할 수 있습니다.';
      vi.mocked(compressImage).mockRejectedValueOnce(new Error(errorMessage));

      renderModal();

      const file = new File(['dummy'], 'test.txt', { type: 'text/plain' });
      const input = screen
        .getByTestId('file-uploader-dropzone')
        .querySelector('input[type="file"]')!;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(errorMessage);
      });
    });

    it('전송 실패 시 에러 메시지를 표시한다', async () => {
      const errorMessage = '이미지 전송에 실패했습니다.';
      mockMutate.mockImplementation((_variables, options) => {
        options?.onError?.(new Error(errorMessage));
      });

      renderModal();

      const file = new File(['dummy'], 'test.png', { type: 'image/png' });
      const input = screen
        .getByTestId('file-uploader-dropzone')
        .querySelector('input[type="file"]')!;

      fireEvent.change(input, { target: { files: [file] } });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: '전송' })).toBeEnabled();
      });

      fireEvent.click(screen.getByRole('button', { name: '전송' }));

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(errorMessage);
      });
    });
  });
});
