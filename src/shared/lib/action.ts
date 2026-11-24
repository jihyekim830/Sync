import { type ActionState } from '@/shared/model/action';
import { UNEXPECTED_ERROR } from '@/shared/model/error';

export async function executeAction<T>(
  action: () => Promise<ActionState<T>>,
): Promise<ActionState<T>> {
  try {
    return await action();
  } catch {
    return {
      status: 'error',
      data: null,
      error: UNEXPECTED_ERROR,
    };
  }
}
