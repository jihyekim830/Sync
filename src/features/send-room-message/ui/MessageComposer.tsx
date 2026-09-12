'use client';

import { ImagePlus, Send } from 'lucide-react';
import { type SyntheticEvent, useState } from 'react';

import useSendMessage from '@/entities/message/api/useSendMessage';
import { useUserStore } from '@/entities/user/model/store';
import { ImageUploadModal } from '@/features/send-room-message/ui/ImageUploadModal';
import { Button } from '@/shared/ui/Button';
import { Textarea } from '@/shared/ui/Textarea';

interface MessageComposerProps {
  roomId: string;
}

export default function MessageComposer({ roomId }: MessageComposerProps) {
  const [content, setContent] = useState('');
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const user = useUserStore((state) => state.user);

  const { mutate: sendMessage, isPending } = useSendMessage({ roomId, currentUser: user });

  const handleSendText = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = content.trim();

    if (isPending || text.length === 0) return;

    setContent('');
    sendMessage({ id: crypto.randomUUID(), type: 'TEXT', content: text });
  };

  return (
    <>
      <form
        aria-label="메시지 입력"
        className="shrink-0 border-t bg-card p-4 md:px-6"
        onSubmit={handleSendText}
      >
        <div className="mx-auto flex w-full max-w-3xl items-end gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="이미지 첨부"
            className="size-12 shrink-0 p-0 text-muted-foreground hover:text-foreground"
            disabled={isPending}
            onClick={() => setIsImageModalOpen(true)}
          >
            <ImagePlus className="size-5" aria-hidden="true" />
          </Button>
          <Textarea
            aria-label="메시지 내용"
            value={content}
            disabled={isPending}
            onChange={(e) => setContent(e.target.value)}
            placeholder="메시지를 입력하세요"
            size="sm"
            className="min-h-12 max-h-28 flex-1 py-3"
          />
          <Button
            type="submit"
            size="lg"
            className="h-12"
            disabled={isPending || content.trim().length === 0}
          >
            <Send className="size-4" aria-hidden="true" />
            전송
          </Button>
        </div>
      </form>

      {isImageModalOpen && (
        <ImageUploadModal
          roomId={roomId}
          open={isImageModalOpen}
          onOpenChange={setIsImageModalOpen}
        />
      )}
    </>
  );
}
