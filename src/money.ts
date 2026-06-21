/**
 * 통화/반올림 유틸리티
 *
 * 회계 실무에서는 원(KRW) 단위로 끊는 경우가 많고, 세액 계산 시
 * 원미만(소수점)을 절사(버림)하는 규정이 흔하므로 별도 헬퍼를 둔다.
 */

export type RoundMode = 'round' | 'floor' | 'ceil';

/**
 * 지정한 자릿수(소수점 이하)로 반올림/절사/올림한다.
 * @param value 대상 값
 * @param digits 소수점 이하 자릿수 (기본 0 = 정수)
 * @param mode round(반올림) | floor(절사) | ceil(올림)
 */
export function roundTo(value: number, digits = 0, mode: RoundMode = 'round'): number {
  if (!Number.isFinite(value)) throw new Error('유효한 숫자가 아닙니다.');
  const factor = 10 ** digits;
  const scaled = value * factor;
  // 부동소수점 오차 보정 후 모드 적용
  const corrected = Math.round((scaled + Number.EPSILON) * 1e6) / 1e6;
  const fn = mode === 'floor' ? Math.floor : mode === 'ceil' ? Math.ceil : Math.round;
  return fn(corrected) / factor;
}

/** 원 단위로 절사(원미만 버림). 세액 계산 기본값. */
export const won = (value: number): number => roundTo(value, 0, 'floor');

/** 한국 원화 포맷. 예: 1234567 -> "₩1,234,567" */
export function formatKRW(value: number, withSymbol = true): string {
  const rounded = roundTo(value, 0, 'round');
  const text = new Intl.NumberFormat('ko-KR').format(rounded);
  return withSymbol ? `₩${text}` : text;
}

/** 천단위 구분 일반 숫자 포맷 (소수점 유지). */
export function formatNumber(value: number, digits = 0): string {
  return new Intl.NumberFormat('ko-KR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

/** 비율(0.033)을 퍼센트 문자열("3.3%")로. */
export function formatPercent(rate: number, digits = 1): string {
  return `${formatNumber(rate * 100, digits)}%`;
}
