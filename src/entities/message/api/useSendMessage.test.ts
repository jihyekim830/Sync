import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';

import { sendMessage, uploadMessageImage } from '@/entities/message/api/service.client';
import useSendMessage from '@/entities/message/api/useSendMessage';

vi.mock('@/entities/message/api/service.client', () => ({
  sendMessage: vi.fn(),
  uploadMessageImage: vi.fn(),
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

describe('useSendMessage', () => {
  const roomId = 'room-123';

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
  });

  it('TEXT 타입 전송 시 sendMessage API를 호출해야 한다', async () => {
    const { result } = renderHook(() => useSendMessage({ roomId }), { wrapper });

    result.current.mutate({ type: 'TEXT', content: 'hello' });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'TEXT', content: 'hello', roomId }),
    );
  });

  it('IMAGE 타입 전송 시 이미지를 업로드한 뒤 반환된 URL을 content로 메시지를 전송해야 한다', async () => {
    const mockFile = new File(['image-content'], 'test.png', { type: 'image/png' });
    const mockUploadResult = { imageUrl: 'https://example.com/test.png', storagePath: '' };

    vi.mocked(uploadMessageImage).mockResolvedValue(mockUploadResult);

    const { result } = renderHook(() => useSendMessage({ roomId }), { wrapper });

    result.current.mutate({ type: 'IMAGE', file: mockFile });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(uploadMessageImage).toHaveBeenCalledWith(roomId, mockFile);
    expect(sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'IMAGE', content: 'https://example.com/test.png', roomId }),
    );
  });
});
