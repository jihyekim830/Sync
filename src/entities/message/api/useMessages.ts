import {
  type InfiniteData,
  useInfiniteQuery,
  type UseInfiniteQueryOptions,
} from '@tanstack/react-query';

import { messageKeys } from '@/entities/message/api/query-keys';
import { getMessages } from '@/entities/message/api/service.client';
import { type MessagesSelectByRoomIdResult } from '@/entities/message/model/schema';
import { ApiError } from '@/shared/model/error';

type PageParam = string | undefined;

interface UseMessagesParams {
  roomId: string;
  initialData?: MessagesSelectByRoomIdResult;
  options?: Omit<
    UseInfiniteQueryOptions<
      MessagesSelectByRoomIdResult,
      ApiError,
      InfiniteData<MessagesSelectByRoomIdResult, PageParam>,
      ReturnType<typeof messageKeys.list>,
      PageParam
    >,
    'queryKey' | 'queryFn' | 'initialPageParam' | 'getNextPageParam' | 'initialData'
  >;
}

export function useMessages({ roomId, initialData, options }: UseMessagesParams) {
  return useInfiniteQuery({
    queryKey: messageKeys.list(roomId),
    queryFn: ({ pageParam: cursor }) => getMessages(roomId, cursor),
    initialPageParam: undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    initialData: initialData ? { pages: [initialData], pageParams: [undefined] } : undefined,
    ...options,
  });
}
