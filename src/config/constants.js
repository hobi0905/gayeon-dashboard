/* ══════════════════════════════════════════════════════
   가연님 대시보드 — config/constants.js
   상수 · 테마 프리셋 · 시드 데이터 · 토스형 카테고리 · 대출 상수
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, dateOnly, isYM, uid, ymAdd, ymIndex } from '../lib/helpers.js?v=61';

/* ───────────── seed ───────────── */
export const SEED_EVENTS = [
  ['컴활접수', '2026-11-28', null, null, null, 'study'],
  ['지안수마켓 21시', '2026-11-29', null, '21:00', '22:00', 'personal'],
  ['약속잡기', '2026-12-06', null, null, null, 'personal'],
  ['부평상공회의소 컴활2급 필기', '2026-12-19', null, '14:50', '15:50', 'study'],
  ['약 마지막', '2026-12-14', null, null, null, 'health'],
  ['생리예정', '2026-12-18', '2026-12-22', null, null, 'health'],
  ['약 다시 시작', '2026-12-22', null, null, null, 'health'],
  ['AI활용전문가시험', '2026-12-24', null, null, null, 'personal'],
  ['건대고모약속', '2026-12-28', null, '12:00', '13:00', 'personal'],
  ['adsp 이지패스 개정판 확인', '2027-01-02', null, null, null, 'study'],
  ['adsp 접수 & 공부시작', '2027-01-04', null, null, null, 'study'],
  ['고시원 연락 돌리기', '2027-01-04', null, null, null, 'admin'],
  ['고시원 투어', '2027-01-09', null, null, null, 'personal'],
  ['약 마지막', '2027-01-11', null, null, null, 'health'],
  ['생리예정', '2027-01-15', '2027-01-19', null, null, 'health'],
  ['약 다시 시작', '2027-01-19', null, null, null, 'health'],
  ['이제부터 임규정이랑 놀 수 있음!!', '2027-01-24', null, null, null, 'personal'],
  ['이삿날', '2027-01-28', null, null, null, 'admin'],
  ['❤️서울여행❤️', '2027-01-31', '2027-02-02', null, null, 'trip'],
  ['adsp 시험', '2027-02-06', null, null, null, 'study'],
  ['약 마지막', '2027-02-08', null, null, null, 'health'],
  ['생리예정', '2027-02-12', '2027-02-16', null, null, 'health'],
  ['약 다시 시작', '2027-02-16', null, null, null, 'health'],
  ['농협연장전화', '2027-03-09', null, null, null, 'admin'],
  ['교대원 홈피 확인 (모집요강)', '2027-04-01', null, null, null, 'study'],
  ['숙대 교대원 원서접수일', '2027-04-26', null, null, null, 'study'],
  ['종합소득세 신고', '2027-05-01', null, null, null, 'admin'],
  ['인하대 교대원 원서접수일', '2027-05-03', null, null, null, 'study'],
  ['숙대 교대원 면접일자', '2027-05-29', null, null, null, 'study'],
  ['숙대 교대원 최초합격자 발표', '2027-06-10', null, null, null, 'study'],
  ['인하대 교대원 합격자 발표', '2027-06-24', null, '10:00', '11:00', 'study'],
];

export const SEED_EXAMS = [
  ['컴활 2급 필기', '2026-12-19', '시험', '14:50 부평상공회의소'],
  ['AI활용전문가시험', '2026-12-24', '시험', ''],
  ['ADsP 시험', '2027-02-06', '시험', '1/4 접수·공부 시작'],
  ['숙대 교대원 원서접수', '2027-04-26', '지원', ''],
  ['인하대 교대원 원서접수', '2027-05-03', '지원', ''],
  ['숙대 교대원 면접', '2027-05-29', '면접', ''],
  ['숙대 교대원 최초합격자 발표', '2027-06-10', '발표', ''],
  ['인하대 교대원 합격자 발표', '2027-06-24', '발표', '10:00'],
];

export const DEFAULT_CODE = 'GAEYON-SKY-2026';
export const THEMES = {
  sky: { label: '🩵 파스텔 하늘', short: '파스텔 하늘', cover: 'assets/cover-sky-cat.jpg', cat: 'assets/cat-card.jpg' },
  xmas: { label: '🎄 12월 크리스마스', short: '크리스마스', cover: 'assets/xmas-london.jpg', cat: 'assets/xmas-cat.jpg' },
};
export const DEFAULT_THEME = 'xmas';
export const themeOf = st => (st && THEMES[st.theme] ? st.theme : DEFAULT_THEME);
export const DEFAULT_COVER = THEMES.sky.cover;
export const DEFAULT_CAT = THEMES.sky.cat;
export const DEFAULT_AVATAR = 'assets/profile-avatar.png';
export const XMAS_PRESETS = [
  { src: 'assets/xmas-cat.jpg', thumb: 'assets/xmas-cat-thumb.jpg', label: '눈 고양이' },
  { src: 'assets/xmas-london.jpg', thumb: 'assets/xmas-london-thumb.jpg', label: '런던의 밤' },
  { src: 'assets/xmas-velvet-tree.jpg', thumb: 'assets/xmas-velvet-tree-thumb.jpg', label: '벨벳 트리' },
  { src: 'assets/xmas-vinyl.jpg', thumb: 'assets/xmas-vinyl-thumb.jpg', label: '레드 바이닐' },
  { src: 'assets/xmas-snowman.jpg', thumb: 'assets/xmas-snowman-thumb.jpg', label: '눈사람' },
  { src: 'assets/xmas-park-tree.jpg', thumb: 'assets/xmas-park-tree-thumb.jpg', label: '공원 트리' },
  { src: 'assets/xmas-empire.jpg', thumb: 'assets/xmas-empire-thumb.jpg', label: '엠파이어' },
  { src: 'assets/xmas-night-tree.jpg', thumb: 'assets/xmas-night-tree-thumb.jpg', label: '밤 트리' },
];
export const COVER_PRESETS = [
  { src: DEFAULT_COVER, label: '하늘 고양이' },
  { src: 'assets/photo-sea.jpg', label: '바다' },
  { src: 'assets/photo-cd.jpg', label: 'CD 케이스' },
  { src: 'assets/cover-cozy-cat.jpg', label: '코지 캣' },
  ...XMAS_PRESETS,
];
export const CAT_PRESETS = [
  { src: DEFAULT_CAT, label: '아침 고양이' },
  { src: 'assets/photo-sea.jpg', label: '바다' },
  { src: 'assets/photo-cd.jpg', label: 'CD 케이스' },
  { src: DEFAULT_COVER, label: '하늘 고양이' },
  ...XMAS_PRESETS,
];

/* '인하대 면접예정일'(2027-06-07~06-09)은 가연님 본인 인하대 교육대학원 면접으로 확인되어
   (2026-12-06) 정리 목록에서 빼고 다시 표시한다. 남은 편입 항목만 정리한다. */
export const RETIRED_SEED_EVENTS = ['충북대 편입 원서접수', '임규정 인천대 면접'];
export const RETIRED_SEED_GOALS = ['충북대 편입 원서 준비물 확인', '충북대 모집요강 일정 다시 보기'];
export function purgeRetiredSeeds(s) {
  let changed = false;
  const drop = (arr, key, titles) => (Array.isArray(arr) ? arr.filter(x => {
    const hit = x && titles.includes(String(x[key] || '').trim());
    if (hit) changed = true;
    return !hit;
  }) : arr);
  s.events = drop(s.events, 'title', RETIRED_SEED_EVENTS);
  if (s.study) {
    s.study.exams = drop(s.study.exams, 'name', RETIRED_SEED_EVENTS);
    ['month', 'week', 'today'].forEach(k => { s.study[k] = drop(s.study[k], 'text', RETIRED_SEED_GOALS); });
  }
  return changed;
}

/* ───────────── 📖 STUDY 일별 목표 · 컴활 D-6 계획 ─────────────
   2026-12-13(D-6) ~ 2026-12-19(D-Day, 14:50 부평상공회의소) 컴활 2급 필기 계획.
   2026-12-17 새벽 사용자가 데이프렙이 유료 결제를 요구해 앱을 지우고 "데이프랩 없이 공부하는 걸로 대시보드 계획 바꿔"라고 해,
   무료 도구인 「컴활 2급 필기 숏폼」 미니앱(CBT 15세트 550문항 · 🔁 오답 · 즉시해설)과 요약본 PDF 기준으로 다시 짰다.
   12/13(일) 숏폼 1~10단계(70장), 12/14(월) 1·2과목 요약본 PDF 는 끝나 완료로 두고,
   남은 기출은 휴무일인 12/17·12/18 에 나눠 푼다 (시험일 12/19 오전은 가볍게 훑기만).
   이미 지난 12/15·12/16 은 완료 여부(false)를 그대로 둔 채 데이프렙 문구만 무료 미니앱 기준으로 바꿨다.
   할 일은 '문구' 또는 ['문구', 완료여부] 두 가지로 적는다 (완료여부를 빼면 미완료).
   STUDY 캘린더의 state.study.daily 에 한 번만 들어가고, 그 뒤로는 사용자가 고친 그대로 둔다. */
export const SEED_STUDY_DAILY = [
  ['2026-12-13', 'D-6 · 휴무 · 숏폼 10단계 완료', [
    ['미니앱 「10단계 숏폼」 1~10단계(70장) 완주', true],
  ]],
  ['2026-12-14', 'D-5 · 휴무(LH 접수) · 개념 2일차', [
    ['1과목 요약본 PDF 완독', true],
    '2과목(스프레드시트) 요약본 PDF 개념 완독하기',
    '미니앱 CBT 맛보기 1~2회 풀고 오답 감 잡기',
  ]],
  ['2026-12-15', 'D-4 · 알바(09~16시) · 기출 1일차 (~2시간)', [
    '미니앱 CBT 기출 2세트(80문항) 풀이',
    '미니앱 「필수 함수 10선 · 필수 계산 10선」 + CBT 1회',
  ]],
  ['2026-12-16', 'D-3 · 알바(09~16시) · 기출 2일차 (~2시간)', [
    '미니앱 CBT 기출 2세트 추가(누적 160문항)',
    '미니앱 「잘못된 문장 100선」 50문항 + CBT 오답 복습',
  ]],
  ['2026-12-17', 'D-2 · 휴무 · CBT 기출 6세트 (~3시간)', [
    '미니앱 CBT 기출 6세트(240문항) — 2026 상시 1~3회 · 2025 상시 1~3회',
    '🔁 오답 복습 — 틀린 문항 선지별 해설 정독 (2과목 함수·계산 위주)',
  ]],
  ['2026-12-18', 'D-1 · 휴무 · CBT 마무리 + 오답 (~4시간)', [
    '미니앱 CBT 기출 5세트(200문항) — 2025 상시 4~6회 · 2026 상시 01 회독 · 2026 상시 04(복원)',
    '유형별 drill 5종(150문항) + 🔁 오답 최종 복습 & 준비물(신분증·수험표·진통제·핫팩)',
  ]],
  ['2026-12-19', 'D-Day · 14:50 부평상공회의소 시험!', [
    '아침 30분 — 🔁 오답 탭 + 요약본 헷갈린 포인트만 훑기',
    '14:50 부평상공회의소 컴활 2급 필기 시험 응시 (신분증·수험표 지참)',
  ]],
];

export const STUDY_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/* D-6 계획을 실행할 때마다 새 id로 만든다 (시드·초기화가 서로 id를 나눠 쓰지 않게) */
export function seedStudyDaily() {
  const out = {};
  SEED_STUDY_DAILY.forEach(([date, title, items]) => {
    out[date] = { title, items: items.map(it => {
      const [text, done] = Array.isArray(it) ? it : [it, false];
      return { id: uid(), text, done: !!done };
    }) };
  });
  return out;
}

/* 저장된 일별 목표를 화면이 믿고 쓸 수 있는 모양({title, items:[{id,text,done}]})으로 다듬는다 */
export function normalizeStudyDaily(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  Object.keys(raw).forEach(ds => {
    if (!STUDY_DATE_RE.test(ds)) return;
    const d = raw[ds];
    if (!d || typeof d !== 'object') return;
    const items = (Array.isArray(d.items) ? d.items : []).filter(Boolean)
      .map(it => ({ id: it.id || uid(), text: String(it.text == null ? '' : it.text).slice(0, 120), done: !!it.done }))
      .filter(it => it.text.trim());
    out[ds] = { title: String(d.title == null ? '' : d.title).slice(0, 160), items };
  });
  return out;
}

/* D-6 계획은 아직 없는 날짜에만 채운다 — 사용자가 지운 날은 다시 살리지 않는다 */
export function mergeStudyDailySeed(daily) {
  const seed = seedStudyDaily();
  let added = 0;
  Object.keys(seed).forEach(ds => {
    if (daily[ds]) return;
    daily[ds] = seed[ds];
    added++;
  });
  return added;
}

/* ───────────── 🏦 햇살론유스 대출 (부채현황) ─────────────
   5건 모두 연 4.0% 고정금리.
   · 거치기간(2026.12~2028.11)에는 은행별 월 이자가 따로 청구된다 (신한 19,000 + IBK 18,000 = 37,000)
   · 거치가 끝난 다음 달부터 원금균등분할상환 (원금 ÷ 개월수 + 남은 원금 × 연 4% ÷ 12)
   · 납부일은 매달 15일 — 금액은 저장하지 않고 그 달을 볼 때마다 계산한다 */
export const LOAN_CAT = '대출·이자';
export const LOAN_RATE = 0.04;
export const LOAN_PAY_DAY = 15;
export const LOAN_START_MONTH = '2026-12';   /* 가계부에 납부가 표시되기 시작하는 달 */
export const LOAN_DEFER_END = '2028-11';     /* 은행별 거치 이자를 쓰는 마지막 달 */

export function seedLoans() {
  return {
    payDay: LOAN_PAY_DAY,
    startMonth: LOAN_START_MONTH,
    deferEnd: LOAN_DEFER_END,
    /* 거치기간에 은행별로 나가던 월 이자 — 실제 청구 금액 그대로 */
    deferCharges: [
      { id: 'loan-defer-shinhan', name: '햇살론유스 이자 (신한은행)', amount: 19000 },
      { id: 'loan-defer-ibk', name: '햇살론유스 이자 (IBK은행)', amount: 18000 },
    ],
    rounds: [
      { id: 'loan-r1', round: 1, principal: 3000000, rate: LOAN_RATE, startDate: '2024-11-03', deferEnd: '2028-11-03', repayStart: '2028-12', months: 60 },
      { id: 'loan-r2', round: 2, principal: 5000000, rate: LOAN_RATE, startDate: '2024-12-09', deferEnd: '2028-12-09', repayStart: '2029-01', months: 84 },
      { id: 'loan-r3', round: 3, principal: 1000000, rate: LOAN_RATE, startDate: '2025-06-13', deferEnd: '2029-06-13', repayStart: '2029-07', months: 84 },
      { id: 'loan-r4', round: 4, principal: 1700000, rate: LOAN_RATE, startDate: '2025-11-28', deferEnd: '2029-11-28', repayStart: '2029-12', months: 84 },
      { id: 'loan-r5', round: 5, principal: 1300000, rate: LOAN_RATE, startDate: '2026-01-05', deferEnd: '2030-01-05', repayStart: '2030-02', months: 84 },
    ],
  };
}
export function normalizeLoanRound(l, i) {
  const r = Object.assign({}, l);
  r.id = r.id || `loan-r${i + 1}`;
  r.round = Number(r.round) || i + 1;
  r.principal = Math.max(0, Math.round(Number(r.principal) || 0));
  r.rate = Number(r.rate) > 0 ? Number(r.rate) : LOAN_RATE;
  r.startDate = dateOnly(r.startDate);
  r.deferEnd = dateOnly(r.deferEnd);
  r.repayStart = isYM(r.repayStart) ? r.repayStart : '';
  r.months = Math.max(0, Math.round(Number(r.months) || 0));
  if (!r.months && r.repayStart && isYM(r.repayEnd)) r.months = ymIndex(r.repayEnd) - ymIndex(r.repayStart) + 1;
  r.repayEnd = (r.repayStart && r.months) ? ymAdd(r.repayStart, r.months - 1) : (isYM(r.repayEnd) ? r.repayEnd : '');
  return r;
}
/* loans가 없는 예전 저장값·클라우드 값은 시드로 채운다. 한 번 비우면(빈 배열) 그대로 존중한다. */
export function normalizeLoans(raw) {
  const base = seedLoans();
  if (!raw) return base;
  const src = Array.isArray(raw) ? { rounds: raw } : raw;
  const rounds = Array.isArray(src.rounds) ? src.rounds.filter(Boolean).map(normalizeLoanRound) : [];
  const charges = Array.isArray(src.deferCharges) ? src.deferCharges.filter(Boolean).map((c, i) => ({
    id: c.id || `loan-defer-${i + 1}`,
    name: String(c.name || '햇살론유스 이자'),
    amount: Math.abs(Math.round(Number(c.amount) || 0)),
  })) : base.deferCharges;
  return {
    payDay: Math.min(31, Math.max(1, Math.round(Number(src.payDay) || base.payDay))),
    startMonth: isYM(src.startMonth) ? src.startMonth : base.startMonth,
    deferEnd: isYM(src.deferEnd) ? src.deferEnd : base.deferEnd,
    rate: Number(src.rate) > 0 ? Number(src.rate) : base.rate,
    deferCharges: charges,
    rounds,
  };
}

export function seedState() {
  return {
    v: 3,
    title: 'My Dashboard',
    quote: '“호비랑 서리를 먹여살리기 위한 몸부림”',
    theme: DEFAULT_THEME,
    cover: null,
    cat: null,
    avatar: null,
    study: {
      month: [
        { id: uid(), text: '컴활접수 하기 (11/28)', done: false },
      ],
      week: [],
      today: [],
      exams: SEED_EXAMS.map(([name, date, type, memo]) => ({ id: uid(), name, date, type, memo })),
      daily: seedStudyDaily(),
      dailySeeded: true,
    },
    finance: { expenses: [], goals: [], invest: [], subs: [], planned: [], loans: seedLoans(), customCategories: [] },
    wish: { want: [], need: [] },
    memo: { diary: [], habits: [], notes: [] },
    events: SEED_EVENTS.map(([title, date, end, start, endTime, category]) => ({
      id: uid(), title, date, end: end || null, start: start || null, endTime: endTime || null, category,
    })).concat([{
      id: uid(), title: '베스트피씨 알바', repeat: 'weekly', weekdays: [2, 3],
      from: '2026-11-24', until: '2027-06-30', start: '09:00', endTime: '16:00', category: 'work',
    }]),
    todo: [],
    sync: { code: DEFAULT_CODE, enabled: true },
    createdAt: Date.now(),
    updatedAt: Date.now(),
    meta: { pristine: true },
  };
}

export const IMG_ADJUST_KINDS = {
  cover: { label: '🖼 상단 커버', x: 50, y: 42, frame: 'wide' },
  cat: { label: '🐱 고양이 카드', x: 50, y: 50, frame: 'arch' },
  avatar: { label: '🐾 프로필 사진', x: 50, y: 50, frame: 'round' },
};

export const EXPENSE_CATS = [
  '식비', '카페·간식', '편의점·마트·잡화', '술·유흥', '쇼핑', '여가',
  '의료·건강·피트니스', '주거·통신', '보험·세금·기타금융', '미용', '교통·자동차', '여행·숙박',
  '교육', '생활', '기부·후원', '이체', '카드대금', '후불결제대금', '대출·이자', '정기구독', '기타',
];
export const INCOME_CATS = ['알바·급여', '용돈', '부수입·환급', '기타'];
/* 캘린더 일정 구분 — 애플 캘린더의 노란색 `생활•행정`을 포함한다.
   2026-12-14 사용자가 애플 캘린더에 `생활•행정`(LH·고시원·공모전·결제/멤버십 해지·요금제·세금 같은 행정/처리)을
   새로 만들어 달력·배지·필터·일정 추가 폼에서 같은 이름으로 쓰도록 맞췄다. */
export const EVENT_CATS = ['study', 'personal', 'admin', 'health', 'trip', 'work'];
export const EVENT_CAT_LABEL = { study: '학업·시험', personal: '개인일정', admin: '생활•행정', health: '건강', trip: '여행', work: '알바' };
export const EVENT_CAT_DEFAULT = 'personal';
/* 📈 투자 탭에 아직 항목이 없을 때 저축 카테고리로 고를 수 있는 기본값 */
export const SAVING_FALLBACK_CATS = ['재무목표', '주식투자'];
/* 카테고리 타일 아이콘 — 목록·선택 화면·사용자 정의 카테고리에 함께 쓴다 */
export const CATEGORY_ICONS = {
  '식비': '🍚', '카페·간식': '☕', '편의점·마트·잡화': '🏪', '술·유흥': '🍺', '쇼핑': '🛒', '여가': '🎡',
  '의료·건강·피트니스': '🏥', '주거·통신': '🏠', '보험·세금·기타금융': '🧾', '미용': '💄',
  '교통·자동차': '🚗', '여행·숙박': '✈️', '교육': '🎓', '생활': '☀️', '기부·후원': '❤️',
  '이체': '🔁', '카드대금': '💳', '후불결제대금': '🕐', '대출·이자': '🏦', '정기구독': '📺',
  '기타': '🏷️', '구매예정': '🛍️', '잔액': '💰',
};
/* 카테고리마다 고정된 색 — 도넛에서 순위가 바뀌어도 같은 카테고리는 같은 색으로 보인다 */
export const CATEGORY_COLORS = {
  '식비': '#3182F6', '카페·간식': '#00A66E', '편의점·마트·잡화': '#F5B300', '술·유흥': '#FB7A2B',
  '쇼핑': '#F04452', '여가': '#8B5CF6', '의료·건강·피트니스': '#0FA3A3', '주거·통신': '#2563EB',
  '보험·세금·기타금융': '#64748B', '미용': '#C026D3', '교통·자동차': '#38BDF8', '여행·숙박': '#0D9488',
  '교육': '#B45309', '생활': '#84CC16', '기부·후원': '#EC4899', '이체': '#6366F1',
  '카드대금': '#7E22CE', '후불결제대금': '#94A3B8', '대출·이자': '#475569', '정기구독': '#0891B2',
  '기타': '#A0AEC0', '구매예정': '#B7791F', '잔액': '#38A169',
};
/* 사용자 정의 카테고리·옛 카테고리에 돌려 쓰는 팔레트 — 한 그래프 안에서 색이 겹치지 않게 골라 쓴다 */
export const CATEGORY_PALETTE = [
  '#3182F6', '#00A66E', '#F5B300', '#FB7A2B', '#F04452', '#8B5CF6', '#0FA3A3', '#2563EB',
  '#64748B', '#C026D3', '#38BDF8', '#0D9488', '#B45309', '#84CC16', '#EC4899', '#6366F1',
  '#7E22CE', '#E11D48', '#0891B2', '#A16207', '#4D7C0F', '#BE123C', '#4338CA', '#0369A1',
];
/* 새 카테고리를 만들 때 고를 수 있는 아이콘 */
export const CATEGORY_ICON_CHOICES = ['🏷️', '🐶', '🎁', '💐', '🎂', '💊', '🏋️', '📚', '🎮', '💼', '🧺', '🚿'];
/* 예전에 저장된 지출 카테고리를 새 이름으로 이어 준다 */
export const LEGACY_EXPENSE_CAT = { '카페': '카페·간식', '교통': '교통·자동차', '병원·약': '의료·건강·피트니스', '공부': '교육' };

export const TYPE_LABEL = { expense: '지출', income: '수입', saving: '저축' };
/* '지출'/'수입'/'저축' → 저장 키 */
export const typeKeyOf = label => (label === '수입' ? 'income' : label === '저축' ? 'saving' : 'expense');
/* 재무목표 사용 완료(보관) — 화면에 보이는 이름은 여기 한 곳만 바꾸면 된다 */
export const GOAL_ARCHIVE_LABEL = {
  action: '사용 완료',                /* 활성 목표 카드의 완료 버튼 */
  section: '사용 완료된 목표 보기',     /* 접힌 목록 제목 (뒤에 '(N개)'가 붙는다) */
  promptTitle: '목표 사용 완료',
  dateLabel: '사용 완료 날짜',
  confirmText: '사용 완료',
  rowDate: '사용 완료',
  reopen: '다시 열기',
  remove: '완전 삭제',
};
