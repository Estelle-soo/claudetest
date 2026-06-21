#!/usr/bin/env node
/**
 * 회계 계산 보조 CLI
 *
 * 사용법:
 *   acc vat <공급가액> [세율]
 *   acc vat-in <합계금액> [세율]          (합계에서 공급가액/세액 역산)
 *   acc wht <지급액> [유형]               (유형: business|interest|other, 기본 business)
 *   acc dep <취득원가> <내용연수> [잔존가치] [--rate=정률]
 *   acc margin <원가> <판매가>
 *   acc price <원가> <마진율%>            (목표 마진율로 판매가)
 *   acc bep <고정비> <단위판매가> <단위변동비>
 *   acc compound <원금> <연이율%> <년> [복리횟수]
 *   acc npv <할인율%> <현금흐름...>       (예: acc npv 10 -10000 4000 4000 4000)
 */
import { formatKRW, formatPercent, formatNumber } from './money.ts';
import { addVat, extractVat } from './vat.ts';
import { businessIncome, interestIncome, otherIncome } from './withholding.ts';
import { straightLine, decliningBalance, type DepreciationRow } from './depreciation.ts';
import { margin, priceFromMargin, breakEven } from './profit.ts';
import { compoundInterest, npv } from './interest.ts';

type Cmd = (args: string[], flags: Record<string, string>) => void;

const num = (s: string | undefined, label: string): number => {
  const n = Number(s?.replace(/,/g, ''));
  if (s === undefined || Number.isNaN(n)) throw new Error(`${label} 값이 올바르지 않습니다.`);
  return n;
};

const line = (label: string, value: string) => console.log(`  ${label.padEnd(12)} ${value}`);

const commands: Record<string, Cmd> = {
  vat(args) {
    const r = addVat(num(args[0], '공급가액'), args[1] ? num(args[1], '세율') / 100 : undefined);
    console.log(`[부가세 계산] 세율 ${formatPercent(r.rate)}`);
    line('공급가액', formatKRW(r.supply));
    line('부가세', formatKRW(r.vat));
    line('합계', formatKRW(r.total));
  },

  'vat-in'(args) {
    const r = extractVat(num(args[0], '합계금액'), args[1] ? num(args[1], '세율') / 100 : undefined);
    console.log(`[부가세 역산] 세율 ${formatPercent(r.rate)}`);
    line('합계금액', formatKRW(r.total));
    line('공급가액', formatKRW(r.supply));
    line('부가세', formatKRW(r.vat));
  },

  wht(args) {
    const gross = num(args[0], '지급액');
    const type = args[1] ?? 'business';
    const r =
      type === 'interest' ? interestIncome(gross)
      : type === 'other' ? otherIncome(gross)
      : businessIncome(gross);
    const labels: Record<string, string> = {
      business: '사업소득 3.3%', interest: '이자·배당 15.4%', other: '기타소득 8.8%',
    };
    console.log(`[원천징수] ${labels[type] ?? labels.business}`);
    line('지급액', formatKRW(r.gross));
    line('소득세', formatKRW(r.incomeTax));
    line('지방세', formatKRW(r.localTax));
    line('원천징수계', formatKRW(r.totalTax));
    line('실지급액', formatKRW(r.net));
  },

  dep(args, flags) {
    const cost = num(args[0], '취득원가');
    const life = num(args[1], '내용연수');
    const salvage = args[2] ? num(args[2], '잔존가치') : 0;
    const rows: DepreciationRow[] = flags.rate
      ? decliningBalance({ cost, usefulLife: life, salvage, rate: num(flags.rate, '정률') / 100 })
      : straightLine({ cost, usefulLife: life, salvage });
    console.log(`[감가상각] ${flags.rate ? '정률법' : '정액법'} | 취득 ${formatKRW(cost)} / ${life}년 / 잔존 ${formatKRW(salvage)}`);
    console.log('  연차   상각비          누계            장부가액');
    for (const row of rows) {
      console.log(
        `  ${String(row.year).padStart(2)}년  ` +
        `${formatKRW(row.expense).padStart(14)}  ${formatKRW(row.accumulated).padStart(14)}  ${formatKRW(row.bookValue).padStart(14)}`,
      );
    }
  },

  margin(args) {
    const r = margin(num(args[0], '원가'), num(args[1], '판매가'));
    console.log('[손익/마진]');
    line('원가', formatKRW(r.cost));
    line('판매가', formatKRW(r.price));
    line('이익', formatKRW(r.profit));
    line('마진율', formatPercent(r.marginRate, 2));
    line('마크업', formatPercent(r.markupRate, 2));
  },

  price(args) {
    const cost = num(args[0], '원가');
    const rate = num(args[1], '마진율') / 100;
    console.log('[목표마진 판매가]');
    line('원가', formatKRW(cost));
    line('목표마진', formatPercent(rate, 2));
    line('판매가', formatKRW(priceFromMargin(cost, rate)));
  },

  bep(args) {
    const r = breakEven(num(args[0], '고정비'), num(args[1], '단위판매가'), num(args[2], '단위변동비'));
    console.log('[손익분기점]');
    line('공헌이익', formatKRW(r.contributionMargin));
    line('BEP 수량', `${formatNumber(r.breakEvenUnits)} 개`);
    line('BEP 매출', formatKRW(r.breakEvenSales));
  },

  compound(args) {
    const r = compoundInterest(
      num(args[0], '원금'), num(args[1], '연이율') / 100, num(args[2], '년'),
      args[3] ? num(args[3], '복리횟수') : 1,
    );
    console.log('[복리 원리금]');
    line('원금', formatKRW(r.principal));
    line('이자', formatKRW(r.interest));
    line('원리금', formatKRW(r.total));
  },

  npv(args) {
    const rate = num(args[0], '할인율') / 100;
    const flows = args.slice(1).map((a, i) => num(a, `현금흐름[${i}]`));
    console.log(`[순현재가치] 할인율 ${formatPercent(rate)}`);
    line('현금흐름', flows.map((f) => formatNumber(f)).join(', '));
    line('NPV', formatKRW(npv(rate, flows)));
  },
};

function help(): void {
  console.log(`회계 계산 보조 CLI

  acc vat <공급가액> [세율%]
  acc vat-in <합계금액> [세율%]
  acc wht <지급액> [business|interest|other]
  acc dep <취득원가> <내용연수> [잔존가치] [--rate=정률%]
  acc margin <원가> <판매가>
  acc price <원가> <마진율%>
  acc bep <고정비> <단위판매가> <단위변동비>
  acc compound <원금> <연이율%> <년> [복리횟수]
  acc npv <할인율%> <현금흐름...>

예) acc vat 1000000
    acc wht 3000000 business
    acc dep 10000000 5 1000000
    acc npv 10 -10000 4000 4000 4000`);
}

function main(argv: string[]): void {
  const [cmd, ...rest] = argv;
  if (!cmd || cmd === '-h' || cmd === '--help' || cmd === 'help') return help();

  const flags: Record<string, string> = {};
  const args: string[] = [];
  for (const token of rest) {
    const m = token.match(/^--([^=]+)=(.*)$/);
    if (m) flags[m[1]!] = m[2]!;
    else args.push(token);
  }

  const handler = commands[cmd];
  if (!handler) {
    console.error(`알 수 없는 명령: ${cmd}\n`);
    return help();
  }
  try {
    handler(args, flags);
  } catch (err) {
    console.error(`오류: ${(err as Error).message}`);
    process.exitCode = 1;
  }
}

main(process.argv.slice(2));
