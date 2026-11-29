import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatFileSize(bytes: number) {
  const unitText = bytes >= 1024 * 1024 ? 'MB' : 'KB';
  const divider = unitText === 'MB' ? 1024 * 1024 : 1024;
  const size = bytes / divider;
  const formattedSize = Number.isInteger(size) ? size.toString() : size.toFixed(1);

  return `${formattedSize} ${unitText}`;
}
