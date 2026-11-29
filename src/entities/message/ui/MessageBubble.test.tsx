import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import MessageBubble from '@/entities/message/ui/MessageBubble';

const mockTextMessage = {
  id: 'msg-1',
  roomId: 'room-1',
  userId: 'user-a',
  content: '안녕하세요.',
  type: 'TEXT' as const,
  createdAt: new Date('2026-06-28T09:00:00+09:00'),
  user: {
    id: 'user-a',
    nickname: '민서',
    profileImg: 'https://example.com/profile.png',
  },
};

const mockRemoveFailedMessage = vi.fn();
vi.mock('@/entities/message/model/useMessageCacheActions', () => ({
  default: () => ({ removeMessage: mockRemoveFailedMessage }),
}));

const mockResendFailedMessage = vi.fn();
vi.mock('@/entities/message/api/useResendFailedMessage', () => ({
  default: () => ({ mutate: mockResendFailedMessage }),
}));

describe('MessageBubble', () => {
  describe('발신자별 닉네임 노출 여부', () => {
    it('자신의 메시지(isMyMessage=true)인 경우 닉네임을 노출하지 않아야 한다', () => {
      render(<MessageBubble message={mockTextMessage} isMyMessage={true} />);

      expect(screen.queryByText(mockTextMessage.user.nickname)).not.toBeInTheDocument();
    });

    it('상대방 메시지(isMyMessage=false)인 경우 닉네임을 노출해야 한다', () => {
      render(<MessageBubble message={mockTextMessage} isMyMessage={false} />);

      expect(screen.getByText(mockTextMessage.user.nickname)).toBeInTheDocument();
    });

    it('탈퇴한 사용자의 메시지(user=null)인 경우 "탈퇴한 사용자" 닉네임을 노출해야 한다', () => {
      const deletedUserMessage = {
        ...mockTextMessage,
        user: null,
      };
      render(<MessageBubble message={deletedUserMessage} isMyMessage={false} />);

      expect(screen.getByText('탈퇴한 사용자')).toBeInTheDocument();
    });
  });

  describe('메시지 타입별 콘텐츠 렌더링', () => {
    it('텍스트 메시지인 경우 텍스트 내용을 렌더링해야 한다', () => {
      render(<MessageBubble message={mockTextMessage} isMyMessage={false} />);

      expect(screen.getByText(mockTextMessage.content)).toBeInTheDocument();
    });

    it('이미지 타입(type=IMAGE) 메시지인 경우 이미지를 렌더링해야 한다', () => {
      const mockImageMessage = {
        ...mockTextMessage,
        content: 'https://example.com/test.png',
        type: 'IMAGE' as const,
      };
      render(<MessageBubble message={mockImageMessage} isMyMessage={false} />);

      const img = screen.getByRole('img', {
        name: '민서님이 전송한 이미지',
      });
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('src', mockImageMessage.content);
    });
  });

  describe('메시지 전송 상태에 따른 UI 렌더링', () => {
    it('전송 실패(status=FAILED)인 경우 재전송 및 취소 액션 버튼을 렌더링해야 한다', () => {
      const failedMessage = {
        ...mockTextMessage,
        status: 'FAILED' as const,
      };
      render(<MessageBubble message={failedMessage} isMyMessage={true} />);

      expect(screen.getByRole('button', { name: '메시지 재전송' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: '메시지 전송 취소' })).toBeInTheDocument();
    });

    it('취소 버튼을 클릭하면 removeFailedMessage를 호출해야 한다', () => {
      const failedMessage = {
        ...mockTextMessage,
        status: 'FAILED' as const,
      };

      render(<MessageBubble message={failedMessage} isMyMessage={true} />);

      screen.getByRole('button', { name: '메시지 전송 취소' }).click();
      expect(mockRemoveFailedMessage).toHaveBeenCalledWith({
        messageId: failedMessage.id,
        type: failedMessage.type,
        content: failedMessage.content,
      });
    });

    it('재전송 버튼을 클릭하면 resendFailedMessage를 호출해야 한다', () => {
      const failedMessage = {
        ...mockTextMessage,
        status: 'FAILED' as const,
      };

      render(<MessageBubble message={failedMessage} isMyMessage={true} />);

      screen.getByRole('button', { name: '메시지 재전송' }).click();
      expect(mockResendFailedMessage).toHaveBeenCalledWith({
        messageId: failedMessage.id,
        type: failedMessage.type,
        content: failedMessage.content,
      });
    });
  });

  describe('이미지 상세 보기 모달', () => {
    const mockImageMessage = {
      ...mockTextMessage,
      content: 'https://example.com/test.png',
      type: 'IMAGE' as const,
    };

    it('전송 완료된 이미지를 클릭하면 상세 보기 모달이 열려야 한다', () => {
      render(<MessageBubble message={mockImageMessage} isMyMessage={false} />);

      fireEvent.click(screen.getByRole('button', { name: '민서님이 전송한 이미지' }));

      const dialog = screen.getByRole('dialog', { name: '민서님이 전송한 이미지' });
      expect(dialog).toBeInTheDocument();
      expect(dialog.querySelector(`img[src="${mockImageMessage.content}"]`)).toBeInTheDocument();
    });

    it('전송 중이거나 전송 실패한 이미지는 상세 보기 모달이 열리지 않아야 한다', () => {
      const { rerender } = render(
        <MessageBubble message={{ ...mockImageMessage, status: 'SENDING' }} isMyMessage={true} />,
      );

      expect(
        screen.queryByRole('button', { name: '민서님이 전송한 이미지' }),
      ).not.toBeInTheDocument();

      rerender(
        <MessageBubble message={{ ...mockImageMessage, status: 'FAILED' }} isMyMessage={true} />,
      );

      expect(
        screen.queryByRole('button', { name: '민서님이 전송한 이미지' }),
      ).not.toBeInTheDocument();
    });
  });
});
