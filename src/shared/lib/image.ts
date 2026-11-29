export async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) throw new TypeError('이미지 파일만 처리할 수 있습니다.');

  const image = await createImageBitmap(file);
  const maxLength = 1920;
  const scale = Math.min(1, maxLength / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement('canvas');

  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')?.drawImage(image, 0, 0, width, height);
  image.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('이미지 처리에 실패했습니다.'))),
      'image/webp',
      0.8,
    );
  });

  return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.webp`, { type: 'image/webp' });
}
