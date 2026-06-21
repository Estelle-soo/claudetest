import { test } from 'node:test';
import assert from 'node:assert/strict';

import { roundTo, won, formatKRW } from './money.ts';
import { addVat, extractVat } from './vat.ts';
import { businessIncome, interestIncome, otherIncome } from './withholding.ts';
import { straightLine, decliningBalance } from './depreciation.ts';
import { simpleInterest, compoundInterest, presentValue, futureValue, npv } from './interest.ts';
import { margin, priceFromMargin, breakEven } from './profit.ts';

test('roundTo / won', () => {
  assert.equal(roundTo(1234.567, 2), 1234.57);
  assert.equal(roundTo(1234.567, 0, 'floor'), 1234);
  assert.equal(won(999.9), 999);
  assert.equal(formatKRW(1234567), '₩1,234,567');
});

test('VAT: 공급가액 -> 세액', () => {
  const r = addVat(1_000_000);
  assert.equal(r.vat, 100_000);
  assert.equal(r.total, 1_100_000);
});

test('VAT: 합계 역산은 가산과 일치', () => {
  const r = extractVat(1_100_000);
  assert.equal(r.supply, 1_000_000);
  assert.equal(r.vat, 100_000);
  assert.equal(r.supply + r.vat, r.total);
});

test('원천징수: 사업소득 3.3%', () => {
  const r = businessIncome(3_000_000);
  assert.equal(r.incomeTax, 90_000);
  assert.equal(r.localTax, 9_000);
  assert.equal(r.totalTax, 99_000);
  assert.equal(r.net, 2_901_000);
});

test('원천징수: 이자 15.4% / 기타 8.8%', () => {
  assert.equal(interestIncome(1_000_000).totalTax, 154_000);
  // 기타소득: 1,000,000 × 40% × 20% = 80,000 + 지방세 8,000 = 88,000
  assert.equal(otherIncome(1_000_000).totalTax, 88_000);
});

test('감가상각 정액법: 합계가 상각대상과 일치', () => {
  const rows = straightLine({ cost: 10_000_000, usefulLife: 5, salvage: 1_000_000 });
  assert.equal(rows.length, 5);
  assert.equal(rows[0]!.expense, 1_800_000);
  assert.equal(rows.at(-1)!.bookValue, 1_000_000);
  const total = rows.reduce((s, r) => s + r.expense, 0);
  assert.equal(total, 9_000_000);
});

test('감가상각 정률법: 마지막 장부가액 = 잔존가치', () => {
  const rows = decliningBalance({ cost: 10_000_000, usefulLife: 5, salvage: 1_000_000, rate: 0.369 });
  assert.equal(rows.at(-1)!.bookValue, 1_000_000);
});

test('이자: 단리/복리/현가/미래가치', () => {
  assert.equal(simpleInterest(1_000_000, 0.05, 2).interest, 100_000);
  assert.equal(compoundInterest(1_000_000, 0.1, 2).total, 1_210_000);
  // PV와 FV는 역연산 관계 (중간 원단위 절사로 ±수원 오차 허용)
  const roundTrip = futureValue(presentValue(1_000_000, 0.1, 3), 0.1, 3);
  assert.ok(Math.abs(roundTrip - 1_000_000) <= 3);
});

test('NPV', () => {
  const value = npv(0.1, [-10_000, 4_000, 4_000, 4_000]);
  assert.ok(Math.abs(value - -53) < 5); // 약 -53원 근방
});

test('손익: 마진/마크업 및 목표마진 판매가', () => {
  const m = margin(8_000, 10_000);
  assert.equal(m.profit, 2_000);
  assert.equal(m.marginRate, 0.2);
  assert.equal(m.markupRate, 0.25);
  assert.equal(priceFromMargin(8_000, 0.2), 10_000);
});

test('손익분기점', () => {
  const r = breakEven(1_000_000, 5_000, 3_000);
  assert.equal(r.contributionMargin, 2_000);
  assert.equal(r.breakEvenUnits, 500);
  assert.equal(r.breakEvenSales, 2_500_000);
});
