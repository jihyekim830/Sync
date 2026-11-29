import { beforeEach, describe, expect, it, vi } from 'vitest';

import { deleteRoomMessageImages } from '@/entities/message/api/storage.server';
import { MOCK_MESSAGE_ROOM_ID } from '@/entities/message/model/mock';
import { createAdminClient } from '@/shared/lib/supabase/admin';
import { INTERNAL_SERVER_ERROR } from '@/shared/model/error';

vi.mock('@/shared/lib/supabase/admin', () => ({
  createAdminClient: vi.fn(),
}));

describe('deleteRoomMessageImages', () => {
  const mockList = vi.fn();
  const mockRemove = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createAdminClient).mockReturnValue({
      storage: {
        from: vi.fn(() => ({
          list: mockList,
          remove: mockRemove,
        })),
      },
    } as unknown as ReturnType<typeof createAdminClient>);
  });

  it('해당 방 폴더에 저장된 이미지가 없으면 삭제 요청 없이 정상 종료되어야 한다', async () => {
    mockList.mockResolvedValue({ data: [], error: null });

    const result = await deleteRoomMessageImages(MOCK_MESSAGE_ROOM_ID);

    expect(mockList).toHaveBeenCalledWith(MOCK_MESSAGE_ROOM_ID, { limit: 100, offset: 0 });
    expect(mockRemove).not.toHaveBeenCalled();
    expect(result).toEqual({ data: null, error: null });
  });

  it('해당 방에 저장된 이미지가 100개 미만이면 1회 조회 후 모두 삭제해야 한다', async () => {
    mockList.mockResolvedValue({
      data: [{ name: 'file-1' }, { name: 'file-2' }],
      error: null,
    });
    mockRemove.mockResolvedValue({ data: [], error: null });

    const result = await deleteRoomMessageImages(MOCK_MESSAGE_ROOM_ID);

    expect(mockList).toHaveBeenCalledTimes(1);
    expect(mockRemove).toHaveBeenCalledTimes(1);
    expect(mockRemove).toHaveBeenCalledWith([
      `${MOCK_MESSAGE_ROOM_ID}/file-1`,
      `${MOCK_MESSAGE_ROOM_ID}/file-2`,
    ]);
    expect(result).toEqual({ data: null, error: null });
  });

  it('파일이 100개 이상이면 남은 파일이 없을 때까지 반복해 삭제해야 한다', async () => {
    const firstBatch = Array.from({ length: 100 }, (_, index) => ({ name: `img-${index}.webp` }));
    const secondBatch = [{ name: 'img-100.webp' }];

    mockList
      .mockResolvedValueOnce({ data: firstBatch, error: null })
      .mockResolvedValueOnce({ data: secondBatch, error: null });
    mockRemove.mockResolvedValue({ data: [], error: null });

    const result = await deleteRoomMessageImages(MOCK_MESSAGE_ROOM_ID);

    expect(mockList).toHaveBeenCalledTimes(2);
    expect(mockRemove).toHaveBeenCalledTimes(2);
    expect(mockRemove).toHaveBeenLastCalledWith([`${MOCK_MESSAGE_ROOM_ID}/img-100.webp`]);
    expect(result).toEqual({ data: null, error: null });
  });

  it('목록 조회 실패 시 에러를 반환해야 한다', async () => {
    mockList.mockResolvedValue({ data: null, error: new Error('List Error') });

    const result = await deleteRoomMessageImages(MOCK_MESSAGE_ROOM_ID);

    expect(mockRemove).not.toHaveBeenCalled();
    expect(result).toEqual({ data: null, error: INTERNAL_SERVER_ERROR });
  });

  it('파일 삭제 실패 시 에러를 반환해야 한다', async () => {
    mockList.mockResolvedValue({ data: [{ name: 'file-1' }], error: null });
    mockRemove.mockResolvedValue({ data: null, error: new Error('Remove Error') });

    const result = await deleteRoomMessageImages(MOCK_MESSAGE_ROOM_ID);

    expect(result).toEqual({ data: null, error: INTERNAL_SERVER_ERROR });
  });
});
