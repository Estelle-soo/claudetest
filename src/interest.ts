/**
 * 이자 / 화폐의 시간가치 계산
 *
 * 단리·복리, 현재가치(PV)·미래가치(FV)를 다룬다.
 */
import { won } from './money.ts';

export interface InterestResult {
  principal: number;
  interest: number;
  total: number;
}

/** 단리: 이자 = 원금 × 연이율 × 기간(년) */
export function simpleInterest(principal: number, annualRate: number, years: number): InterestResult {
  positive(principal, '원금');
  if (years < 0) throw new Error('기간은 0 이상이어야 합니다.');
  const interest = won(principal * annualRate * years);
  return { principal: won(principal), interest, total: won(principal) + interest };
}

/**
 * 복리: 원리금 = 원금 × (1 + 이율/m)^(m×년).
 * @param compoundsPerYear 연 복리 횟수 (기본 1=연복리, 12=월복리)
 */
export function compoundInterest(
  principal: number,
  annualRate: number,
  years: number,
  compoundsPerYear = 1,
): InterestResult {
  positive(principal, '원금');
  if (years < 0) throw new Error('기간은 0 이상이어야 합니다.');
  if (compoundsPerYear < 1) throw new Error('복리 횟수는 1 이상이어야 합니다.');
  const total = won(principal * Math.pow(1 + annualRate / compoundsPerYear, compoundsPerYear * years));
  return { principal: won(principal), interest: total - won(principal), total };
}

/**
 * 현재가치(PV): 미래금액을 할인율로 현재시점 가치로 환산.
 * PV = FV / (1 + rate)^periods
 */
export function presentValue(futureValue: number, rate: number, periods: number): number {
  if (periods < 0) throw new Error('기간은 0 이상이어야 합니다.');
  return won(futureValue / Math.pow(1 + rate, periods));
}

/** 미래가치(FV): FV = PV × (1 + rate)^periods */
export function futureValue(presentVal: number, rate: number, periods: number): number {
  if (periods < 0) throw new Error('기간은 0 이상이어야 합니다.');
  return won(presentVal * Math.pow(1 + rate, periods));
}

/**
 * 순현재가치(NPV): 0기 투자(음수) 포함한 현금흐름 배열을 할인 합산.
 * @param rate 기간별 할인율
 * @param cashflows [t0, t1, t2, ...] 현금흐름
 */
export function npv(rate: number, cashflows: number[]): number {
  if (cashflows.length === 0) throw new Error('현금흐름이 비어 있습니다.');
  const sum = cashflows.reduce((acc, cf, t) => acc + cf / Math.pow(1 + rate, t), 0);
  return won(sum);
}

function positive(value: number, label: string): void {
  if (value < 0) throw new Error(`${label}은(는) 0 이상이어야 합니다.`);
}
