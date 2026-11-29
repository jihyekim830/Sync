import { describe, expect, it } from 'vitest';

import { formatSentTime } from '@/entities/message/lib/format';

describe('formatSentTime', () => {
  it('오전 시간대를 올바르게 포맷팅해야 한다', () => {
    // 한국 시간 2026-06-28 09:05:00
    const kstMorning = '2026-06-28T09:05:00+09:00';
    expect(formatSentTime(kstMorning)).toMatch(/^(오전|AM)\s*9:05$/);
  });

  it('오후 시간대를 올바르게 포맷팅해야 한다', () => {
    // 한국 시간 2026-06-28 15:45:00
    const kstAfternoon = '2026-06-28T15:45:00+09:00';
    expect(formatSentTime(kstAfternoon)).toMatch(/^(오후|PM)\s*3:45$/);
  });

  it('자정(오전 12시)을 올바르게 포맷팅해야 한다', () => {
    // 한국 시간 2026-06-28 00:30:00
    const kstMidnight = '2026-06-28T00:30:00+09:00';
    expect(formatSentTime(kstMidnight)).toMatch(/^(오전|AM)\s*12:30$/);
  });

  it('정오(오후 12시)를 올바르게 포맷팅해야 한다', () => {
    // 한국 시간 2026-06-28 12:00:00
    const kstNoon = '2026-06-28T12:00:00+09:00';
    expect(formatSentTime(kstNoon)).toMatch(/^(오후|PM)\s*12:00$/);
  });

  it('UTC 시간대의 입력을 한국 시간(KST, UTC+9)으로 자동 변환하여 포맷팅해야 한다', () => {
    // UTC 00:00:00 -> 한국 시간 09:00:00 (오전 9:00)
    const utcMidnight = '2026-06-28T00:00:00Z';
    expect(formatSentTime(utcMidnight)).toMatch(/^(오전|AM)\s*9:00$/);

    // UTC 12:00:00 -> 한국 시간 21:00:00 (오후 9:00)
    const utcNoon = '2026-06-28T12:00:00Z';
    expect(formatSentTime(utcNoon)).toMatch(/^(오후|PM)\s*9:00$/);
  });

  it('빈 문자열이나 유효하지 않은 날짜 형식이 입력되면 빈 문자열을 반환해야 한다', () => {
    expect(formatSentTime('')).toBe('');
    expect(formatSentTime('invalid-date')).toBe('');
  });
});
