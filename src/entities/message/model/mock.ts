import { type RawMessageWithUser } from '@/entities/message/model/schema';
import {
  type MessagesInfiniteData,
  type MessageWithUserAndStatus,
} from '@/entities/message/model/types';

export const MOCK_MESSAGE_ID = '11111111-1111-4111-8111-111111111111';
export const MOCK_MESSAGE_ROOM_ID = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
export const MOCK_MESSAGE_USER_ID = '8a1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';

export function createMockRawMessage(
  overrides: Partial<RawMessageWithUser> = {},
): RawMessageWithUser {
  return {
    id: MOCK_MESSAGE_ID,
    room_id: MOCK_MESSAGE_ROOM_ID,
    user_id: MOCK_MESSAGE_USER_ID,
    content: '새 메시지',
    type: 'TEXT',
    created_at: new Date('2026-08-29T00:00:00.000Z'),
    user: {
      id: MOCK_MESSAGE_USER_ID,
      nickname: '테스트 유저',
      profile_img: null,
    },
    ...overrides,
  };
}

export function createMockMessage(
  overrides: Partial<MessageWithUserAndStatus> = {},
): MessageWithUserAndStatus {
  return {
    id: MOCK_MESSAGE_ID,
    roomId: MOCK_MESSAGE_ROOM_ID,
    userId: MOCK_MESSAGE_USER_ID,
    content: '기존 메시지',
    type: 'TEXT',
    createdAt: new Date('2026-08-29T00:00:00.000Z'),
    user: {
      id: MOCK_MESSAGE_USER_ID,
      nickname: '테스트 유저',
      profileImg: null,
    },
    ...overrides,
  };
}

export function createMockMessagesInfiniteData(
  messages: MessageWithUserAndStatus[] = [createMockMessage()],
): MessagesInfiniteData {
  return {
    pages: [
      {
        messages,
        nextCursor: null,
        hasMore: false,
      },
    ],
    pageParams: [undefined],
  };
}
