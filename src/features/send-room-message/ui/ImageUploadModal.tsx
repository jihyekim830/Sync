'use client';

import { type ChangeEvent, useEffect, useState } from 'react';

import useSendMessage from '@/entities/message/api/useSendMessage';
import { compressImage } from '@/shared/lib/image';
import { Button } from '@/shared/ui/Button';
import { FileUploader } from '@/shared/ui/FileUploader';
import { Modal } from '@/shared/ui/Modal';

interface ImageUploadModalProps {
  roomId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ImageUploadModal({ roomId, open, onOpenChange }: ImageUploadModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { mutate: sendMessage, isPending } = useSendMessage({ roomId });

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (isPending) return;
    onOpenChange(nextOpen);
  };

  const handleImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);

    try {
      const optimizedImage = await compressImage(file);
      const imageUrl = URL.createObjectURL(optimizedImage);

      setPreviewUrl(imageUrl);
      setSelectedFile(optimizedImage);
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message);
      }
    }
  };

  const handleSend = () => {
    if (!selectedFile || isPending) return;
    setErrorMessage(null);

    sendMessage(
      { type: 'IMAGE', file: selectedFile },
      {
        onSuccess: () => handleOpenChange(false),
        onError: (error) => {
          setErrorMessage(error?.message || '이미지 전송에 실패했습니다.');
        },
      },
    );
  };

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title="이미지 전송"
      showCloseButton={true}
      footer={
        <div className="flex w-full justify-end">
          <Button type="button" disabled={isPending || !selectedFile} onClick={handleSend}>
            {isPending ? '전송 중' : '전송'}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col items-center justify-center gap-4 py-2">
        {previewUrl ? (
          <div className="flex w-full flex-col items-center gap-3">
            <div className="relative flex h-80 w-full items-center justify-center overflow-hidden rounded-md border bg-muted">
              {/* Next.js 자체 이미지 최적화가 불필요하여 네이티브 img 태그를 사용합니다. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="선택한 이미지 미리보기"
                className="size-full object-contain"
              />
            </div>
            <Button
              asChild
              type="button"
              variant="ghost"
              size="sm"
              disabled={isPending}
              className="text-xs text-muted-foreground hover:underline"
            >
              <label className="cursor-pointer">
                <span>다른 이미지 선택</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  disabled={isPending}
                  onChange={handleImageChange}
                />
              </label>
            </Button>
          </div>
        ) : (
          <FileUploader
            accept="image/*"
            disabled={isPending}
            description="클릭하거나 여기로 이미지를 드래그하세요."
            onChange={handleImageChange}
          />
        )}

        {errorMessage && (
          <p role="alert" aria-live="polite" className="text-sm font-semibold text-destructive">
            {errorMessage}
          </p>
        )}
      </div>
    </Modal>
  );
}
