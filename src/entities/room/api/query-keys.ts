export const roomKeys = {
  all: ['rooms'] as const,
  detail: (roomId: string) => [...roomKeys.all, 'detail', roomId] as const,
};
