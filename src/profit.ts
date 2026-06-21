/**
 * 손익 계산 (마진율 / 마크업 / 손익분기점)
 */
import { roundTo, won } from './money.ts';

export interface MarginResult {
  cost: number;
  price: number;
  profit: number;
  /** 매출이익률 = 이익 / 매출가 */
  marginRate: number;
  /** 원가가산율(마크업) = 이익 / 원가 */
  markupRate: number;
}

/** 원가와 판매가로 이익/마진율/마크업 계산. */
export function margin(cost: number, price: number): MarginResult {
  if (cost < 0 || price < 0) throw new Error('원가와 판매가는 0 이상이어야 합니다.');
  const profit = price - cost;
  return {
    cost: won(cost),
    price: won(price),
    profit: won(profit),
    marginRate: price === 0 ? 0 : roundTo(profit / price, 4),
    markupRate: cost === 0 ? 0 : roundTo(profit / cost, 4),
  };
}

/** 목표 마진율로부터 판매가 산출. 판매가 = 원가 / (1 - marginRate) */
export function priceFromMargin(cost: number, marginRate: number): number {
  if (marginRate >= 1) throw new Error('마진율은 1(100%) 미만이어야 합니다.');
  return won(cost / (1 - marginRate));
}

/** 마크업율로부터 판매가 산출. 판매가 = 원가 × (1 + markupRate) */
export function priceFromMarkup(cost: number, markupRate: number): number {
  return won(cost * (1 + markupRate));
}

export interface BreakEvenResult {
  /** 단위당 공헌이익 = 판매가 - 변동비 */
  contributionMargin: number;
  /** 손익분기 판매수량 */
  breakEvenUnits: number;
  /** 손익분기 매출액 */
  breakEvenSales: number;
}

/**
 * 손익분기점(BEP).
 * @param fixedCost 총 고정비
 * @param unitPrice 단위 판매가
 * @param unitVariableCost 단위 변동비
 */
export function breakEven(
  fixedCost: number,
  unitPrice: number,
  unitVariableCost: number,
): BreakEvenResult {
  const cm = unitPrice - unitVariableCost;
  if (cm <= 0) throw new Error('단위 공헌이익(판매가-변동비)은 0보다 커야 합니다.');
  const units = Math.ceil(fixedCost / cm);
  return {
    contributionMargin: won(cm),
    breakEvenUnits: units,
    breakEvenSales: won(units * unitPrice),
  };
}
