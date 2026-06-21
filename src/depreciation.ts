/**
 * 감가상각 계산 (정액법 / 정률법)
 *
 * 연도별 상각비, 누계, 기말 장부가액을 표로 반환한다.
 */
import { won } from './money.ts';

export interface DepreciationRow {
  /** 연차 (1년차부터) */
  year: number;
  /** 해당연도 상각비 */
  expense: number;
  /** 상각누계액 */
  accumulated: number;
  /** 기말 장부가액 */
  bookValue: number;
}

export interface DepreciationInput {
  /** 취득원가 */
  cost: number;
  /** 내용연수(년) */
  usefulLife: number;
  /** 잔존가치 (기본 0) */
  salvage?: number;
}

/** 정액법: 매년 (취득원가 - 잔존가치) / 내용연수 */
export function straightLine(input: DepreciationInput): DepreciationRow[] {
  const { cost, usefulLife, salvage = 0 } = input;
  validate(cost, usefulLife, salvage);

  const annual = won((cost - salvage) / usefulLife);
  const rows: DepreciationRow[] = [];
  let book = cost;
  let acc = 0;

  for (let year = 1; year <= usefulLife; year++) {
    // 마지막 해는 잔존가치에 정확히 맞추기 위해 잔액으로 보정
    const expense = year === usefulLife ? book - salvage : annual;
    book -= expense;
    acc += expense;
    rows.push({ year, expense, accumulated: acc, bookValue: book });
  }
  return rows;
}

/**
 * 정률법: 매년 기초 장부가액 × 상각률.
 * 상각률을 생략하면 잔존가치 기준 이론률을 산출한다.
 * (단, 잔존가치 0이면 정의되지 않으므로 rate를 직접 지정해야 함)
 */
export function decliningBalance(
  input: DepreciationInput & { rate?: number },
): DepreciationRow[] {
  const { cost, usefulLife, salvage = 0, rate } = input;
  validate(cost, usefulLife, salvage);

  const effectiveRate = rate ?? impliedRate(cost, salvage, usefulLife);
  const rows: DepreciationRow[] = [];
  let book = cost;
  let acc = 0;

  for (let year = 1; year <= usefulLife; year++) {
    let expense = won(book * effectiveRate);
    // 장부가액이 잔존가치 밑으로 내려가지 않도록 마지막에 보정
    if (year === usefulLife || book - expense < salvage) {
      expense = book - salvage;
    }
    book -= expense;
    acc += expense;
    rows.push({ year, expense, accumulated: acc, bookValue: book });
  }
  return rows;
}

/** 잔존가치 기준 이론 정률(1 - (salvage/cost)^(1/n)). */
function impliedRate(cost: number, salvage: number, life: number): number {
  if (salvage <= 0) {
    throw new Error('정률법은 잔존가치가 0보다 커야 이론율 계산이 가능합니다. rate를 직접 지정하세요.');
  }
  return 1 - Math.pow(salvage / cost, 1 / life);
}

function validate(cost: number, life: number, salvage: number): void {
  if (cost <= 0) throw new Error('취득원가는 0보다 커야 합니다.');
  if (!Number.isInteger(life) || life <= 0) throw new Error('내용연수는 1 이상의 정수여야 합니다.');
  if (salvage < 0 || salvage >= cost) throw new Error('잔존가치는 0 이상 취득원가 미만이어야 합니다.');
}
