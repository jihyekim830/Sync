import { useSuspenseInfiniteQuery, type UseSuspenseInfiniteQueryOptions } from '@tanstack/react-query';

import { messageKeys } from '@/entities/message/api/query-keys';
import { getMessages } from '@/entities/message/api/service.client';
import { type MessagesSelectByRoomIdResult } from '@/entities/message/model/schema';
import { type MessagesInfiniteData, type MessagesPageParam } from '@/entities/message/model/types';
import { AppError } from '@/shared/model/error';

interface UseMessagesParams {
  roomId: string;
  initialData?: MessagesSelectByRoomIdResult;
  options?: Omit<
    UseSuspenseInfiniteQueryOptions<
      MessagesSelectByRoomIdResult,
      AppError,
      MessagesInfiniteData,
      ReturnType<typeof messageKeys.list>,
      MessagesPageParam
    >,
    'queryKey' | 'queryFn' | 'initialPageParam' | 'getNextPageParam' | 'initialData'
  >;
}

export function useMessages({ roomId, initialData, options }: UseMessagesParams) {
  return useSuspenseInfiniteQuery({
    queryKey: messageKeys.list(roomId),
    queryFn: ({ pageParam: cursor }) => getMessages(roomId, cursor),
    initialPageParam: undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    initialData: initialData ? { pages: [initialData], pageParams: [undefined] } : undefined,
    ...options,
  });
}
