/* ══════════════════════════════════════════════════════
   가연님 대시보드 — config/constants.js
   상수 · 테마 프리셋 · 시드 데이터 · 토스형 카테고리 · 대출 상수
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, dateOnly, isYM, uid, ymAdd, ymIndex } from '../lib/helpers.js';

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
  ['고시원 연락 돌리기', '2027-01-04', null, null, null, 'personal'],
  ['고시원 투어', '2027-01-09', null, null, null, 'personal'],
  ['약 마지막', '2027-01-11', null, null, null, 'health'],
  ['생리예정', '2027-01-15', '2027-01-19', null, null, 'health'],
  ['약 다시 시작', '2027-01-19', null, null, null, 'health'],
  ['이제부터 임규정이랑 놀 수 있음!!', '2027-01-24', null, null, null, 'personal'],
  ['이삿날', '2027-01-28', null, null, null, 'personal'],
  ['❤️서울여행❤️', '2027-01-31', '2027-02-02', null, null, 'trip'],
  ['adsp 시험', '2027-02-06', null, null, null, 'study'],
  ['약 마지막', '2027-02-08', null, null, null, 'health'],
  ['생리예정', '2027-02-12', '2027-02-16', null, null, 'health'],
  ['약 다시 시작', '2027-02-16', null, null, null, 'health'],
  ['농협연장전화', '2027-03-09', null, null, null, 'personal'],
  ['교대원 홈피 확인 (모집요강)', '2027-04-01', null, null, null, 'study'],
  ['숙대 교대원 원서접수일', '2027-04-26', null, null, null, 'study'],
  ['종합소득세 신고', '2027-05-01', null, null, null, 'personal'],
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

/* ───────────── 📖 STUDY 12일 계획 · 일별 목표 ─────────────
   2026-12-07 ~ 2026-12-18 컴활 2급 필기 12일 계획 (12/19 시험 대비).
   STUDY 캘린더의 state.study.daily 에 한 번만 들어가고, 그 뒤로는 사용자가 고친 그대로 둔다. */
export const SEED_STUDY_DAILY = [
  ['2026-12-07', '1과목 1~7강 / 교재 1~2장 (기초 개념 시작)', [
    '09:00~09:30 컴활 CBT 기초 수준 진단',
    '09:30~10:30 1과목 1~3강 수강',
    '10:45~11:30 교재 1장 학습',
    '11:30~12:00 핵심 개념 정리',
    '14:00~15:20 1과목 4~7강 수강',
    '15:35~16:20 교재 2장 학습',
    '16:20~17:00 1과목 관련 CBT 문제 풀이',
  ]],
  ['2026-12-08', '1과목 8~10강 / 교재 3장', [
    '18:30~19:10 1과목 8~10강 수강',
    '19:20~19:50 교재 3장 학습',
    '19:50~20:20 1과목 CBT 문제 풀이',
    '20:20~20:30 전날 오답 및 오늘 개념 복습',
  ]],
  ['2026-12-09', '1과목 11~13강 / 교재 4장', [
    '18:30~19:10 11~13강 수강',
    '19:20~19:50 교재 4장 학습',
    '19:50~20:20 1과목 CBT 문제 풀이',
    '20:20~20:30 1~4장 누적 복습',
  ]],
  ['2026-12-10', '1과목 14~20강 / 교재 5~6장', [
    '09:00~10:30 14~17강 수강',
    '10:45~11:30 교재 5장 학습',
    '11:30~12:00 1과목 CBT 문제 풀이',
    '14:00~15:10 18~20강 수강',
    '15:25~16:15 교재 6장 학습',
    '16:15~17:00 1과목 누적 복습 및 오답',
  ]],
  ['2026-12-11', '1과목 21~22강·교재 7~8장 + 2과목 1~5강·1장', [
    '09:00~09:40 1과목 21~22강 수강',
    '09:40~10:20 교재 7~8장 학습',
    '10:35~11:35 1과목 전체 CBT 문제 풀이',
    '11:35~12:00 1과목 취약 개념 정리',
    '14:00~15:20 2과목 1~5강 수강',
    '15:35~16:20 2과목 교재 1장 학습',
    '16:20~17:00 2과목 기초 문제 풀이',
  ]],
  ['2026-12-12', '2과목 6~12강 / 교재 2~3장', [
    '09:00~10:30 6~9강 수강',
    '10:45~11:30 교재 2장 학습',
    '11:30~12:00 2과목 CBT 문제 풀이',
    '14:00~15:10 10~12강 수강',
    '15:25~16:15 교재 3장 학습',
    '16:15~17:00 2과목 누적 복습 및 오답',
  ]],
  ['2026-12-13', '2과목 13~19강 / 교재 4~5장', [
    '09:00~10:30 13~16강 수강',
    '10:45~11:30 교재 4장 학습',
    '11:30~12:00 CBT 문제 풀이',
    '14:00~15:10 17~19강 수강',
    '15:25~16:15 교재 5장 학습',
    '16:15~17:00 2과목 누적 복습 및 오답',
  ]],
  ['2026-12-14', '2과목 20~26강 / 교재 6~7장 (전 강의 완강 D-DAY)', [
    '09:00~10:30 20~23강 수강',
    '10:45~11:30 교재 6장 학습',
    '11:30~12:00 CBT 문제 풀이',
    '14:00~15:10 24~26강 수강',
    '15:25~16:15 교재 7장 학습',
    '16:15~17:00 전체 강의 및 교재 진도 점검 (취약 단원 목록)',
  ]],
  ['2026-12-15', 'CBT 기출문제 본격 시작 (전 범위 복습)', [
    '18:30~19:10 1과목 CBT 기출 1회',
    '19:20~20:00 2과목 CBT 기출 1회',
    '20:00~20:30 오답 해설 및 취약 개념 정리',
  ]],
  ['2026-12-16', '기출 반복 및 약점 보완 (취약 부분)', [
    '18:30~19:10 1과목 CBT 기출 2회',
    '19:20~20:00 2과목 CBT 기출 2회',
    '20:00~20:30 누적 오답 및 암기 (반복 오답 10개+ 확인)',
  ]],
  ['2026-12-17', '실전 모의시험 (전 범위 회독)', [
    '09:00~09:40 실전 모의시험 1회',
    '09:40~10:00 채점 및 결과 분석',
    '10:15~11:15 1과목 취약 개념 보완',
    '11:15~12:00 1과목 오답 재풀이',
    '14:00~14:40 실전 모의시험 2회',
    '14:40~15:00 채점 및 결과 분석',
    '15:15~16:15 2과목 취약 개념 보완',
    '16:15~17:00 전체 오답 최종 정리',
  ]],
  ['2026-12-18', '최종 점검 및 컨디션 관리 (오후 3시 종료)', [
    '09:00~09:40 1과목 핵심 개념 회독',
    '09:40~10:20 2과목 핵심 개념 회독',
    '10:35~11:15 반복 오답 재풀이',
    '11:15~11:45 헷갈리는 개념 최종 암기',
    '14:00~14:30 가벼운 CBT 문제 풀이',
    '14:30~15:00 최종 점검 및 시험 준비 (수험표·신분증·일찍 수면)',
  ]],
];

export const STUDY_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/* 12일 계획을 실행할 때마다 새 id로 만든다 (시드·초기화가 서로 id를 나눠 쓰지 않게) */
export function seedStudyDaily() {
  const out = {};
  SEED_STUDY_DAILY.forEach(([date, title, items]) => {
    out[date] = { title, items: items.map(text => ({ id: uid(), text, done: false })) };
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

/* 12일 계획은 아직 없는 날짜에만 채운다 — 사용자가 지운 날은 다시 살리지 않는다 */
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
