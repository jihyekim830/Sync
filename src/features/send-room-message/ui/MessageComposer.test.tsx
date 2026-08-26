import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { sendMessage } from '@/entities/message/api/service.client';
import MessageComposer from '@/features/send-room-message/ui/MessageComposer';

vi.mock('@/entities/message/api/service.client', () => ({
  sendMessage: vi.fn(),
}));

const ROOM_ID = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
const MOCK_MESSAGE_ID = '11111111-1111-4111-8111-111111111111';

describe('MessageComposer', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(crypto, 'randomUUID').mockReturnValue(MOCK_MESSAGE_ID);
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  const renderComposer = () =>
    render(
      <QueryClientProvider client={queryClient}>
        <MessageComposer roomId={ROOM_ID} />
      </QueryClientProvider>,
    );

  it('콘텐츠가 없거나 공백인 경우 전송 버튼을 비활성화한다', () => {
    renderComposer();

    const sendButton = screen.getByRole('button', { name: '전송' });
    expect(sendButton).toBeDisabled();

    const textarea = screen.getByRole('textbox', { name: '메시지 내용' });
    fireEvent.change(textarea, { target: { value: '   ' } });
    expect(sendButton).toBeDisabled();
  });

  it('텍스트 입력 후 전송 시 sendMessage API를 호출하고 입력창을 비운다', async () => {
    vi.mocked(sendMessage).mockResolvedValue({} as never);

    renderComposer();
    const textarea = screen.getByRole('textbox', { name: '메시지 내용' });
    fireEvent.change(textarea, { target: { value: '안녕하세요' } });

    expect(screen.getByRole('button', { name: '전송' })).toBeEnabled();

    fireEvent.submit(screen.getByRole('form', { name: '메시지 입력' }));

    await waitFor(() => {
      expect(sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          id: MOCK_MESSAGE_ID,
          roomId: ROOM_ID,
          type: 'TEXT',
          content: '안녕하세요',
        }),
      );
    });

    expect(textarea).toHaveValue('');
  });

  it('이미지 첨부 버튼을 클릭하면 이미지 전송 모달이 열린다', () => {
    renderComposer();

    const imageButton = screen.getByRole('button', { name: '이미지 첨부' });
    fireEvent.click(imageButton);

    expect(screen.getByRole('dialog', { name: '이미지 전송' })).toBeInTheDocument();
  });
});
