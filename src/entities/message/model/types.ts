import { type InfiniteData } from '@tanstack/react-query';

import {
  type MessagesSelectByRoomIdResult,
  type MessageWithUser,
} from '@/entities/message/model/schema';

// Message Status
export type MessageStatus = 'SENDING' | 'FAILED';

// Message With User And Status
export type MessageWithUserAndStatus = MessageWithUser & {
  status?: MessageStatus;
};

// Message Infinite Query
export type MessagesPageParam = string | undefined;

export type MessagesPageData = Omit<MessagesSelectByRoomIdResult, 'messages'> & {
  messages: MessageWithUserAndStatus[];
};

export type MessagesInfiniteData = InfiniteData<MessagesPageData, MessagesPageParam>;
