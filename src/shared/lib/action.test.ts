import { describe, expect, it } from 'vitest';

import { executeAction } from '@/shared/lib/action';
import { type ActionState } from '@/shared/model/action';
import { UNEXPECTED_ERROR } from '@/shared/model/error';

describe('executeAction', () => {
  it('서버 액션이 ActionState를 반환하면 결과를 그대로 반환해야 한다', async () => {
    const actionState: ActionState<{ id: string }> = {
      status: 'success',
      data: { id: '1' },
      error: null,
    };

    const result = await executeAction(async () => actionState);

    expect(result).toEqual(actionState);
  });

  it('서버 액션 실행 중 예외가 발생하면 에러를 반환해야 한다', async () => {
    const result = await executeAction(async () => {
      throw new TypeError('Failed to fetch');
    });

    expect(result).toEqual({
      status: 'error',
      data: null,
      error: UNEXPECTED_ERROR,
    });
  });
});
