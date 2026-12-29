/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/finalGoal.js
   🎯 최종재무목표 — 20대 최종 재무목표 로드맵 (2027 ~ 2032)
   · 읽기 전용 화면 (저장 데이터·클라우드·시드는 건드리지 않음)
   · 목표 요약 → 1~4단계 타임라인 → 부채 정리 → 매월 실행 수칙
   ══════════════════════════════════════════════════════ */
import { todayISO } from '../lib/helpers.js?v=61';

/* 2032년 결혼 시점 기준 최종 목표 3가지 */
export const FG_TARGETS = [
  {
    em: '💰', k: '순현금 자산',
    v: '3,000<em>만 원</em>',
    d: '결혼식 및 신혼 투룸 보증금·살림 자금',
  },
  {
    em: '🏦', k: '주택청약종합저축',
    v: '온전히 보존',
    d: '현금자산과 별도로 유지 · 담보대출 전액 상환 완료',
  },
  {
    em: '🧾', k: '모든 부채',
    v: '청산 · 완벽한 통제',
    d: '청약담보 마이너스통장 0원 달성 · 정책대출 상환 이행',
  },
];

/* 1~4단계 로드맵 — 원문의 항목·숫자를 빠뜨리지 않고 그대로 담는다 */
export const FG_STAGES = [
  {
    n: 1,
    title: '생존 및 서울 정착기',
    range: '2026년 12월 ~ 2027년 8월',
    start: '2026-12-01',
    end: '2027-08-31',
    key: '비상금 140만 · 월 105~110만 저축',
    bullets: [
      '2027년 1월 말까지 이사 및 공백기 비상금 <b>140만 원</b> 확보 완료 (서울 여행자금 <b>30만 원</b> 별도 집행)',
      '2027년 <b>1월 23일</b> 서울 고시원(보증금 <b>15만 원</b>, 월세 <b>45만 원</b>) 입주 및 즉시 전입신고 완료',
      '국민취업지원제도 1유형(<b>월 60만 원</b>)을 활용해 <b>2~3월</b> 소득 공백기 방어',
      '2027년 3월 서울권 인턴 취업(세후 약 <b>195만~200만 원</b> 예상) 후 고시원 거주 기간 동안 월 <b>105만~110만 원</b> 선저축 실행',
      '6개월간 모은 약 <b>630만 원</b> 중 <b>350만 원</b>을 LH 청년 전세임대 또는 매입임대(2순위, 역세권) 초기 입주자금(보증금·중개보수·이사비)으로 배정',
      '기존 부채는 햇살론유스 이자(<b>월 약 4.7만 원</b>)와 청약담보 마이너스통장 이자(<b>월 약 9천 원</b>)만 납부하며 현금 유동성 확보에 집중',
    ],
  },
  {
    n: 2,
    title: '직장·대학원 병행 및 주거 안정기',
    range: '2027년 9월 ~ 2028년 11월',
    start: '2027-09-01',
    end: '2028-11-30',
    key: '마통 −270만 → 0원',
    bullets: [
      '2027년 <b>9월</b> 야간 교육대학원 입학(<b>5학기</b> 과정) 및 직장 병행 시작',
      '등록금(학기당 약 <b>500만~550만 원</b>, 총 약 <b>2,550만 원</b> 예상)은 한국장학재단 일반 상환 학자금대출(거치기간 <b>4~5년</b> 설정)로 충당해 현금 유출 방어',
      'LH 임대주택(2순위) 이주 완료 후 월 주거비 약 <b>30만 원대</b> 유지',
      '직장 급여(세후 약 <b>215만~240만 원</b> 예상)에서 월 생활비·통학비(약 <b>68만 원</b>)와 대출 이자(햇살론+마통+학자금 이자 월 약 <b>6만~7만 원</b>)를 제외하고 매월 <b>110만~135만 원</b> 저축',
      { hl: '핵심 미션', t: '2028년 중반까지 모인 목돈에서 <b>270만 원</b>을 일시 상환하여 주택청약종합저축 담보 마이너스통장(<b>−270만 원</b>)을 전액 청산하고 청약통장 질권 해제 완료' },
    ],
  },
  {
    n: 3,
    title: '햇살론 상환 개시 및 대학원 수료기',
    range: '2028년 12월 ~ 2030년 2월',
    start: '2028-12-01',
    end: '2030-02-28',
    key: '햇살론 원금상환 시작',
    bullets: [
      '2028년 <b>12월</b>부터 햇살론유스(총 <b>1,200만 원</b>, 연 <b>4.0%</b>) 1회차 원금 상환 개시를 시작으로 순차적 원리금 납부 돌입 (월 약 <b>9만 원</b>에서 시작해 2030년 2월 최대 약 <b>19.7만 원</b>까지 증가)',
      '마이너스통장 상환 완료로 줄어든 이자 및 심리적 여력을 바탕으로 월 <b>115만~135만 원</b> 저축 페이스 유지',
      '2030년 2월 교육대학원 <b>5학기</b> 수료 및 졸업 완료',
      '교내 성적·조교 장학금 또는 직장 내 학자금 지원 제도를 적극 활용해 학자금대출 총액을 최소화하고, 연말정산 교육비 세액공제 환급금은 전액 저축 계좌로 편입',
    ],
  },
  {
    n: 4,
    title: '결혼자금 3,000만 원 완성 및 투룸 신혼집 준비기',
    range: '2030년 3월 ~ 2032년 결혼 시점',
    start: '2030-03-01',
    end: '2032-12-31',
    key: '순현금 3,000만 완성',
    bullets: [
      '대학원 졸업으로 절감된 야간 통학비·외식비(월 약 <b>15만~20만 원</b>)를 전액 저축으로 전환하여 월 저축액을 <b>140만~160만 원</b> 수준으로 상향',
      '2031년 상반기 순현금 <b>3,000만 원</b> 1차 달성 후, 2032년 결혼 시점까지 1년의 추가 기간 동안 예비비 및 혼수·예식 여유 자금(약 <b>1,000만~1,500만 원</b> 추가) 확보 가능',
      '신혼집(투룸) 마련 전략: 2032년 기준 LH 청년 임대주택 거주 이력과 본인 명의 주택청약종합저축(<b>412만 원</b> 이상 보존), 배우자 합산 자금을 결합해 신혼부부 전용 버팀목 전세자금대출(연 <b>1~2%</b>대 저금리) 또는 LH 신혼부부 매입·전세임대를 활용해 수도권 역세권 투룸 입주',
    ],
  },
];

/* 부채 정리 및 상환 요약 (2032년 결혼 시점 기준) */
export const FG_DEBTS = [
  {
    nm: '주택청약통장 담보 마이너스통장',
    amt: '−270만 원',
    tone: 'done',
    st: '2028년 중 <b>전액 상환 완료</b>',
    d: '잔액 <b>0원</b> · 청약통장은 온전한 자산으로 보존',
  },
  {
    nm: '햇살론유스',
    amt: '1,200만 원 · 연 4.0%',
    tone: 'saving',
    st: '2028년 12월부터 매월 자동이체로 <b>성실 상환 중</b>',
    d: '2032년 시점 잔여 원금 약 <b>600만~700만 원</b>대 · 월 납입액 약 <b>17만~18만 원</b> 수준',
  },
  {
    nm: '교육대학원 일반 상환 학자금대출',
    amt: '최대 2,550만 원 · 연 1.7% 내외',
    tone: 'plan',
    st: '거치기간 종료 후 월 약 <b>23만 원</b> 분할 상환',
    d: '2032년 결혼 시점 모은 여유 현금 중 일부로 햇살론유스 잔액을 일시 상환해 대출을 학자금 1건으로 단순화하는 선택도 가능',
  },
];

/* 매월 지켜야 할 핵심 실행 수칙 */
export const FG_RULES = [
  '급여 수령 즉시 <b>선저축 자동이체</b> 실행 (인턴기 월 <b>105만 원</b> 이상, 직장 안정기 월 <b>120만~150만 원</b> 이상)',
  '고금리 대출 및 신규 신용카드 할부 <b>절대 금지</b> (<b>KCB 728점</b>, <b>NICE 839점</b> 이상 신용점수 방어)',
  '주택청약종합저축은 2028년 마통 상환 이후 <b>절대 해지하지 않고</b> 결혼 및 내 집 마련 청약용으로 보존',
  '2031년 하반기부터는 배우자분과 결혼 예산(예식·스드메·투룸 보증금) 및 각자의 자산·정책대출 현황을 <b>투명하게 공유</b>하여 공동 자금 계획 수립',
];

/* 오늘 날짜가 어느 단계에 있는지 (완료·진행 중·예정) */
export function finalGoalStageState(stage, today) {
  const t = String(today || todayISO());
  if (t > stage.end) return { key: 'done', label: '완료' };
  if (t >= stage.start) return { key: 'now', label: '진행 중' };
  return { key: 'next', label: '예정' };
}

/* 지금 서 있는 단계 — 진행 중인 단계, 없으면 가장 가까운 다음 단계 */
export function finalGoalCurrent(today) {
  const t = String(today || todayISO());
  const active = FG_STAGES.findIndex(s => t >= s.start && t <= s.end);
  if (active >= 0) return { idx: active, state: 'now' };
  const next = FG_STAGES.findIndex(s => t < s.start);
  if (next >= 0) return { idx: next, state: 'next' };
  return { idx: FG_STAGES.length - 1, state: 'done' };
}

const fgBullet = b => {
  if (typeof b === 'string') return `<li class="fg-bullet">${b}</li>`;
  return `<li class="fg-bullet mission"><span class="fg-flag">${b.hl}</span><span>${b.t}</span></li>`;
};

const fgStageHtml = (s, today) => {
  const st = finalGoalStageState(s, today);
  return `<details class="fg-stage ${st.key}" ${st.key === 'done' ? '' : 'open'}>
    <summary>
      <span class="fg-num">${s.n}</span>
      <span class="fg-stage-ttl">${s.title}</span>
      <span class="fg-stage-when">${s.range}</span>
      <span class="fg-stage-key">${s.key}</span>
      <span class="fg-stage-badge ${st.key}">${st.label}</span>
    </summary>
    <div class="fg-stage-body">
      <ul class="fg-bullets">${s.bullets.map(fgBullet).join('')}</ul>
    </div>
  </details>`;
};

export function renderFinalGoalModal() {
  const today = todayISO();
  const cur = finalGoalCurrent(today);
  const curStage = FG_STAGES[cur.idx];
  const nowLabel = cur.state === 'now'
    ? `지금은 ${cur.idx + 1}단계`
    : cur.state === 'next'
      ? `다음은 ${cur.idx + 1}단계`
      : `${FG_STAGES.length}단계까지 완주`;
  return `
    <div class="fg-hero">
      <div class="fg-hero-top">
        <span class="fg-hero-em">🎯</span>
        <div class="fg-hero-txt">
          <b>2032년 결혼 시점, 빚 없이 3,000만 원</b>
          <p>20대 최종 재무목표 로드맵 · 2027년 ~ 2032년</p>
        </div>
        <div class="fg-now">
          <span class="fg-now-pill">${nowLabel}</span>
          <span class="fg-now-sub">${curStage.title}</span>
        </div>
      </div>

      <div class="fg-rail" aria-label="1~4단계 진행 위치">
        ${FG_STAGES.map(s => {
          const st = finalGoalStageState(s, today);
          return `<span class="fg-rail-step ${st.key}"><i class="fg-rail-dot"></i><span>${s.range.split(' ~ ')[0].replace('년 ', '.').replace('월', '')}</span></span>`;
        }).join('')}
      </div>

      <div class="fg-goals">
        ${FG_TARGETS.map(t => `<div class="fg-goal">
          <span class="k">${t.em} ${t.k}</span>
          <span class="v">${t.v}</span>
          <span class="d">${t.d}</span>
        </div>`).join('')}
      </div>
    </div>

    <section class="sec">
      <div class="sec-head">
        <h3><span class="em">🗺️</span>1~4단계 로드맵</h3>
        <span class="sec-count">4단계</span>
        <span class="sec-note">단계를 눌러 접고 펼칠 수 있어요</span>
        <span class="fg-fold">
          <button class="btn tiny" data-act="fg-unfold">모두 펼치기</button>
          <button class="btn tiny" data-act="fg-fold">모두 접기</button>
        </span>
      </div>
      <div class="fg-stages">${FG_STAGES.map(s => fgStageHtml(s, today)).join('')}</div>
    </section>

    <section class="sec">
      <div class="sec-head">
        <h3><span class="em">🏦</span>부채 정리 및 상환 요약</h3>
        <span class="sec-count">${FG_DEBTS.length}건</span>
        <span class="sec-note">2032년 결혼 시점 기준</span>
      </div>
      <div class="fg-debts">
        ${FG_DEBTS.map(d => `<div class="fg-debt ${d.tone}">
          <div class="fg-debt-hd"><span class="nm">${d.nm}</span><span class="amt">${d.amt}</span></div>
          <div class="fg-debt-st">${d.st}</div>
          <div class="fg-debt-d">${d.d}</div>
        </div>`).join('')}
      </div>
      <div class="fg-note">2032년 결혼 시점에는 햇살론유스 잔액을 여유 현금으로 일시 상환해 <b>대출을 학자금 1건으로 단순화</b>하는 길도 열려 있어요.</div>
    </section>

    <section class="sec">
      <div class="sec-head">
        <h3><span class="em">✅</span>매월 지켜야 할 핵심 실행 수칙</h3>
        <span class="sec-count">${FG_RULES.length}</span>
        <span class="sec-note">흔들릴 때마다 여기부터</span>
      </div>
      <div class="fg-rules">
        ${FG_RULES.map((r, i) => `<div class="fg-rule">
          <span class="fg-rule-n">${i + 1}</span>
          <span class="fg-rule-t">${r}</span>
        </div>`).join('')}
      </div>
      <div class="fg-motto">“2032년, 부채 없이 · 청약통장 그대로 · 순현금 3,000만 원”</div>
      <div class="fg-foot">표시된 금액은 2027~2032년 계획 기준 예상치예요 · 결혼 시점 기준 (2032년)</div>
    </section>`;
}
