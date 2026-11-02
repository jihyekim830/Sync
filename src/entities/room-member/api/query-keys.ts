export const roomMemberKeys = {
  all: ['room-members'] as const,
  list: (roomId: string) => [...roomMemberKeys.all, 'list', roomId] as const,
};

