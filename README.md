# 회계 계산 보조 앱 (accounting-helper)

회계팀 실무에 자주 쓰는 계산만 컴팩트하게 모은 TypeScript 라이브러리 + CLI입니다.
외부 의존성 없이 Node 22+ 에서 바로 동작합니다.

## 기능

| 모듈 | 기능 |
|------|------|
| **부가가치세** | 공급가액→세액, 합계금액→공급가액/세액 역산 |
| **원천징수** | 사업소득 3.3%, 이자·배당 15.4%, 기타소득 8.8% (지방소득세 자동 포함) |
| **감가상각** | 정액법 / 정률법 연도별 상각표 |
| **이자·현가** | 단리·복리, 현재가치(PV)·미래가치(FV), 순현재가치(NPV) |
| **손익** | 마진율·마크업, 목표마진 판매가, 손익분기점(BEP) |
| **통화** | 원화 포맷, 원미만 절사/반올림 |

> 세액은 회계 관행에 따라 **원미만 절사**를 기본으로 합니다.

## 설치 / 빌드

```bash
npm install      # 개발 의존성(typescript, @types/node)
npm run build    # dist/ 로 컴파일
npm test         # 테스트 실행
```

## CLI 사용법

별도 빌드 없이 바로 실행:

```bash
npm run calc -- <명령> <인자...>
# 또는 빌드 후
node dist/cli.js <명령> <인자...>
```

```
acc vat <공급가액> [세율%]                  부가세 가산
acc vat-in <합계금액> [세율%]               부가세 역산
acc wht <지급액> [business|interest|other]  원천징수
acc dep <취득원가> <내용연수> [잔존가치] [--rate=정률%]   감가상각
acc margin <원가> <판매가>                  마진/마크업
acc price <원가> <마진율%>                  목표마진 판매가
acc bep <고정비> <단위판매가> <단위변동비>   손익분기점
acc compound <원금> <연이율%> <년> [복리횟수]  복리 원리금
acc npv <할인율%> <현금흐름...>             순현재가치
```

### 예시

```bash
npm run calc -- vat 1000000
#   공급가액 ₩1,000,000 / 부가세 ₩100,000 / 합계 ₩1,100,000

npm run calc -- wht 3000000 business
#   원천징수계 ₩99,000 / 실지급액 ₩2,901,000

npm run calc -- dep 10000000 5 1000000
#   5년 정액 상각표 출력

npm run calc -- npv 10 -10000 4000 4000 4000
#   NPV ₩-53
```

## 라이브러리로 사용

```ts
import { addVat, businessIncome, straightLine, breakEven } from './src/index.ts';

addVat(1_000_000);              // { supply, vat: 100000, total: 1100000, rate: 0.1 }
businessIncome(3_000_000);      // { incomeTax, localTax, totalTax: 99000, net: 2901000 }
straightLine({ cost: 10_000_000, usefulLife: 5, salvage: 1_000_000 });
breakEven(1_000_000, 5_000, 3_000); // { breakEvenUnits: 500, ... }
```

## 라이선스

MIT
