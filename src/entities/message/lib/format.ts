const timeFormatter = new Intl.DateTimeFormat('ko-KR', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Seoul',
});

/**
 * 메시지 전송 시각을 화면에 표시할 형식으로 포맷팅합니다.
 * 타임존은 한국 시각을 기준으로 고정됩니다.
 *
 * @param sentAt ISO 8601 형식의 날짜 문자열
 * @returns 포맷팅된 시각 문자열 (예: "오전 9:05", "오후 11:30") 또는 빈 문자열
 */
export function formatSentTime(sentAt: string) {
  if (!sentAt) return '';

  const date = new Date(sentAt);
  if (isNaN(date.getTime())) return '';

  return timeFormatter.format(date);
}
