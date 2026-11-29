import { beforeEach, describe, expect, it } from 'vitest';
import { type QueryClient } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';

import { roomMemberKeys } from '@/entities/room-member/api/query-keys';
import {
  createMockRoomMemberWithUser,
  MOCK_ANOTHER_ROOM_MEMBER_USER_ID,
  MOCK_ROOM_ID,
  MOCK_ROOM_MEMBER_USER_ID,
} from '@/entities/room-member/model/mock';
import { type RoomMembersSelectByRoomIdResult } from '@/entities/room-member/model/schema';
import useRoomMemberCacheActions from '@/entities/room-member/model/useRoomMemberCacheActions';
import { createQueryWrapper, createTestQueryClient } from '@/shared/lib/test-utils';

describe('useRoomMemberCacheActions', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = createTestQueryClient();
  });

  describe('removeMember', () => {
    it('참여자 목록에서 특정 참여자를 제거해야 한다', () => {
      const member1 = createMockRoomMemberWithUser({ userId: MOCK_ROOM_MEMBER_USER_ID });
      const member2 = createMockRoomMemberWithUser({ userId: MOCK_ANOTHER_ROOM_MEMBER_USER_ID });

      queryClient.setQueryData(roomMemberKeys.list(MOCK_ROOM_ID), [member1, member2]);

      const { result } = renderHook(() => useRoomMemberCacheActions({ roomId: MOCK_ROOM_ID }), {
        wrapper: createQueryWrapper(queryClient),
      });

      result.current.removeMember(MOCK_ROOM_MEMBER_USER_ID);

      const cachedMembers = queryClient.getQueryData<RoomMembersSelectByRoomIdResult>(
        roomMemberKeys.list(MOCK_ROOM_ID),
      );
      expect(cachedMembers).toEqual([member2]);
    });
  });
});
