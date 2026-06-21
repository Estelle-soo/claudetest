/**
 * 원천징수 계산
 *
 * 지급액에서 떼는 소득세 + 지방소득세(소득세의 10%)를 함께 계산한다.
 * 세액은 보통 원미만 절사한다.
 */
import { won } from './money.ts';

export interface WithholdingResult {
  /** 지급(과세) 대상금액 */
  gross: number;
  /** 소득세 */
  incomeTax: number;
  /** 지방소득세 (소득세의 10%) */
  localTax: number;
  /** 총 원천징수액 */
  totalTax: number;
  /** 실지급액 (gross - totalTax) */
  net: number;
  /** 적용한 소득세율 (지방세 제외) */
  incomeTaxRate: number;
}

/**
 * 소득세율을 받아 지방소득세(10%)까지 더해 원천징수한다.
 * @param gross 지급(과세)대상 금액
 * @param incomeTaxRate 소득세율 (예: 사업소득 0.03)
 */
export function withhold(gross: number, incomeTaxRate: number): WithholdingResult {
  if (gross < 0) throw new Error('지급액은 0 이상이어야 합니다.');
  const incomeTax = won(gross * incomeTaxRate);
  const localTax = won(incomeTax * 0.1);
  const totalTax = incomeTax + localTax;
  return {
    gross: won(gross),
    incomeTax,
    localTax,
    totalTax,
    net: won(gross) - totalTax,
    incomeTaxRate,
  };
}

/** 사업소득(프리랜서) 3.3% = 소득세 3% + 지방세 0.3% */
export const businessIncome = (gross: number): WithholdingResult => withhold(gross, 0.03);

/** 이자·배당소득 15.4% = 소득세 14% + 지방세 1.4% */
export const interestIncome = (gross: number): WithholdingResult => withhold(gross, 0.14);

/**
 * 기타소득 8.8%.
 * 필요경비 60% 의제 후 잔액(40%)에 소득세 20% → 실효 8% + 지방세 0.8%.
 * @param gross 기타소득 지급총액
 * @param expenseRate 필요경비율 (기본 0.6)
 */
export function otherIncome(gross: number, expenseRate = 0.6): WithholdingResult {
  if (gross < 0) throw new Error('지급액은 0 이상이어야 합니다.');
  const taxableBase = gross * (1 - expenseRate);
  const incomeTax = won(taxableBase * 0.2);
  const localTax = won(incomeTax * 0.1);
  const totalTax = incomeTax + localTax;
  return {
    gross: won(gross),
    incomeTax,
    localTax,
    totalTax,
    net: won(gross) - totalTax,
    incomeTaxRate: 0.2,
  };
}
