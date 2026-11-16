import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';

import useClipboard from '@/shared/lib/useClipboard';

const MOCK_COPY_TEXT = '복사할 텍스트';

describe('useClipboard', () => {
  let writeTextMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('복사에 성공하면 timeout 동안 중복 복사가 막혀야 한다', async () => {
    const timeout = 2000;
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useClipboard({ timeout, onSuccess }));

    await act(async () => {
      await result.current.copy(MOCK_COPY_TEXT);
    });

    expect(writeTextMock).toHaveBeenCalledWith(MOCK_COPY_TEXT);
    expect(result.current.isCopied).toBe(true);
    expect(onSuccess).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(timeout / 2);
    });

    await act(async () => {
      await result.current.copy(MOCK_COPY_TEXT);
    });

    expect(result.current.isCopied).toBe(true);
    expect(writeTextMock).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it('timeout이 지나면 복사 완료 상태가 해제되어 다시 복사할 수 있어야 한다', async () => {
    const timeout = 2000;
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useClipboard({ timeout, onSuccess }));

    await act(async () => {
      await result.current.copy(MOCK_COPY_TEXT);
    });

    act(() => {
      vi.advanceTimersByTime(timeout);
    });

    expect(result.current.isCopied).toBe(false);

    await act(async () => {
      await result.current.copy(MOCK_COPY_TEXT);
    });

    expect(writeTextMock).toHaveBeenCalledTimes(2);
    expect(onSuccess).toHaveBeenCalledTimes(2);
  });

  it('빈 문자열은 복사하지 않아야 한다', async () => {
    const { result } = renderHook(() => useClipboard());

    await act(async () => {
      await result.current.copy('');
    });

    expect(writeTextMock).not.toHaveBeenCalled();
    expect(result.current.isCopied).toBe(false);
  });

  it('클립보드 복사에 실패하면 에러 핸들러를 호출해야 한다', async () => {
    const error = new Error('Clipboard write failed');
    writeTextMock.mockRejectedValueOnce(error);
    const onError = vi.fn();

    const { result } = renderHook(() => useClipboard({ onError }));

    await act(async () => {
      await result.current.copy(MOCK_COPY_TEXT);
    });

    expect(result.current.isCopied).toBe(false);
    expect(onError).toHaveBeenCalledWith(error);
  });

  it('clipboard API를 지원하지 않는 환경에서도 에러 핸들러를 호출해야 한다', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    });
    const onError = vi.fn();

    const { result } = renderHook(() => useClipboard({ onError }));

    await act(async () => {
      await result.current.copy(MOCK_COPY_TEXT);
    });

    expect(result.current.isCopied).toBe(false);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('언마운트 시 진행 중인 타이머를 정리해야 한다', async () => {
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');
    const { result, unmount } = renderHook(() => useClipboard());

    await act(async () => {
      await result.current.copy(MOCK_COPY_TEXT);
    });

    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
  });
});
