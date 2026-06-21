/**
 * 부가가치세(VAT) 계산
 *
 * 한국 표준세율 10%. 세액은 원미만 절사가 일반적이다.
 */
import { won } from './money.ts';

export const DEFAULT_VAT_RATE = 0.1;

export interface VatBreakdown {
  /** 공급가액 (세전) */
  supply: number;
  /** 부가세액 */
  vat: number;
  /** 합계금액 (공급가액 + 세액) */
  total: number;
  /** 적용 세율 */
  rate: number;
}

/**
 * 공급가액 -> 세액/합계 계산.
 * @param supply 공급가액(세전)
 * @param rate 세율 (기본 10%)
 */
export function addVat(supply: number, rate = DEFAULT_VAT_RATE): VatBreakdown {
  if (supply < 0) throw new Error('공급가액은 0 이상이어야 합니다.');
  const vat = won(supply * rate);
  return { supply: won(supply), vat, total: won(supply) + vat, rate };
}

/**
 * 합계금액(부가세 포함) -> 공급가액/세액 역산.
 * 합계 = 공급가액 × (1 + rate) 이므로 공급가액 = 합계 / (1+rate).
 * @param total 부가세 포함 합계금액
 * @param rate 세율 (기본 10%)
 */
export function extractVat(total: number, rate = DEFAULT_VAT_RATE): VatBreakdown {
  if (total < 0) throw new Error('합계금액은 0 이상이어야 합니다.');
  const supply = won(total / (1 + rate));
  const vat = won(total) - supply;
  return { supply, vat, total: won(total), rate };
}
