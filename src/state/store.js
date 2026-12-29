/* ══════════════════════════════════════════════════════
   가연님 대시보드 — state/store.js
   전역 상태 — normalize · localStorage 저장 · commit
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { clampRange, dateOnly, parseTags } from '../lib/helpers.js?v=61';
import { DEFAULT_CODE, DEFAULT_THEME, IMG_ADJUST_KINDS, LEGACY_EXPENSE_CAT, THEMES, mergeStudyDailySeed, normalizeLoans, normalizeStudyDaily, purgeRetiredSeeds, seedState } from '../config/constants.js?v=61';
import { subStartDate } from '../domain/subs.js?v=61';
import { renderSyncBadge, schedulePush } from '../services/sync.js?v=61';
import { renderModal, toast } from '../ui/modal.js?v=61';
import { renderCalendar, renderDday, renderHero, renderHomeGoals } from '../ui/home.js?v=61';

/* ───────────── state ───────────── */
export const LS_KEY = 'gayeon_dashboard_v3';
export let state;   /* 읽기는 자유롭게, 바꾸는 건 setState() 로만 */
export function setState(next) { state = next; return state; }
export function initState() { state = loadState(); return state; }
export let pendingSeedCleanup = false;

export function normalize(s) {
  const base = seedState();
  const out = Object.assign({}, base, s);
  const study = s.study || {};
  out.study = Object.assign({ month: [], week: [], today: [], exams: [] }, study);
  out.study.daily = normalizeStudyDaily(study.daily);
  /* D-6 계획(2026-12-13~19)은 처음 한 번만 채운다 — 그 뒤에는 사용자가 고치고 지운 그대로 둔다 */
  out.study.dailySeeded = true;
  if (!study.dailySeeded) mergeStudyDailySeed(out.study.daily);
  out.finance = Object.assign({ expenses: [], goals: [], invest: [], subs: [], planned: [], customCategories: [] }, s.finance || {});
  /* 재무목표 — 종료(보관)한 목표의 archivedAt('YYYY-MM-DD')을 보존한다. 날짜가 아니면 버리고, 종료 안 한 목표에는 남기지 않는다 */
  out.finance.goals = (out.finance.goals || []).filter(Boolean).map(g => {
    const row = Object.assign({}, g);
    if (row.archivedAt) {
      const d = dateOnly(row.archivedAt);
      if (/^\d{4}-\d{2}-\d{2}$/.test(d)) row.archivedAt = d;
      else delete row.archivedAt;
    }
    return row;
  });
  out.finance.loans = normalizeLoans(out.finance.loans);
  /* 사용자 정의 카테고리 — 문자열/객체 어느 쪽으로 저장됐어도 {name, icon, color}로 맞춘다 */
  out.finance.customCategories = ((out.finance.customCategories || []).map(c => (typeof c === 'string' ? { name: c } : c) || {})
    .filter(c => c && String(c.name || '').trim())
    .map(c => ({ name: String(c.name).trim().slice(0, 12), icon: c.icon || '🏷️', color: c.color || '' })));
  /* type이 없던 예전 지출 내역은 그대로 '지출'로 살리고, 옛 카테고리 이름은 새 이름으로 이어 준다 */
  out.finance.expenses = (out.finance.expenses || []).filter(Boolean).map(e => {
    const type = e.type === 'income' ? 'income' : e.type === 'saving' ? 'saving' : 'expense';
    let cat = e.cat == null ? '' : String(e.cat);
    if (type === 'expense' && LEGACY_EXPENSE_CAT[cat]) cat = LEGACY_EXPENSE_CAT[cat];
    const row = Object.assign({}, e, { type, cat, amount: Math.abs(Number(e.amount) || 0) });
    /* '모은 돈 사용' — 지출에만 붙는 재무목표 id. 동기화·내보내기에도 그대로 살린다 */
    if (type === 'expense' && e.fromGoalId) row.fromGoalId = String(e.fromGoalId);
    else delete row.fromGoalId;
    return row;
  });
  /* startDate가 없는 기존 정기구독은 등록일(없으면 2026-11-28) 기준 다음 결제일로 자동 보정 */
  out.finance.subs = (out.finance.subs || []).filter(Boolean).map(sub => {
    const s = Object.assign({}, sub, {
      cycle: sub.cycle === 'yearly' ? 'yearly' : 'monthly',
      month: Math.min(12, Math.max(1, Number(sub.month) || 1)),
      day: Math.min(31, Math.max(1, Number(sub.day) || 1)),
      /* 어느 카드로 결제하는지 적어 두는 메모 — 없던 구독은 빈 문자열 */
      memo: typeof sub.memo === 'string' ? sub.memo : '',
    });
    if (!s.startDate) s.startDate = subStartDate(s);
    return s;
  });
  /* 구매예정 항목도 카테고리를 갖는다 (없던 항목은 '구매예정') */
  out.finance.planned = (out.finance.planned || []).filter(Boolean).map(p => Object.assign({}, p, {
    cat: p.cat ? String(p.cat) : '구매예정',
  }));
  out.wish = Object.assign({ want: [], need: [] }, s.wish || {});
  out.memo = Object.assign({ diary: [], habits: [], notes: [] }, s.memo || {});
  /* 메모의 태그는 나중에 붙은 속성 — 예전 메모는 빈 배열로 살린다 */
  out.memo.notes = (out.memo.notes || []).filter(Boolean).map(n => Object.assign({}, n, {
    tags: Array.isArray(n.tags) ? parseTags(n.tags.join(',')) : [],
  }));
  out.events = Array.isArray(s.events) ? s.events : base.events;
  /* 홈 TO-DO List UI는 뺐지만 클라우드에 남은 예전 todo 데이터는 잃지 않게 그대로 보존한다 */
  out.todo = Array.isArray(s.todo) ? s.todo : [];
  out.sync = Object.assign({ code: DEFAULT_CODE, enabled: true }, s.sync || {});
  out.meta = Object.assign({ pristine: false }, s.meta || {});
  out.theme = THEMES[s.theme] ? s.theme : DEFAULT_THEME;
  out.imgAdjust = normalizeImgAdjust(s.imgAdjust);
  out.v = 3;
  purgeRetiredSeeds(out);
  return out;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.v === 3) {
        const purged = purgeRetiredSeeds(parsed);
        const out = normalize(parsed);
        if (purged) {
          pendingSeedCleanup = true;
          try { localStorage.setItem(LS_KEY, JSON.stringify(out)); } catch (e) {}
        }
        return out;
      }
    }
    const legacy = localStorage.getItem('gayeon_dashboard_v2');
    if (legacy) { const p = JSON.parse(legacy); if (p) return normalize(p); }
  } catch (e) { console.warn('load failed', e); }
  return seedState();
}

export function commit({ soft = false, push = true } = {}) {
  state.updatedAt = Date.now();
  if (state.meta) state.meta.pristine = false;
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); }
  catch (e) { toast('저장 공간이 부족해요. 사진을 줄이거나 내보내기 후 초기화해 주세요.'); }
  if (soft) { renderDday(); renderSyncBadge(); } else { renderAll(); }
  if (push) schedulePush();
}

export function renderAll() {
  renderHero();
  renderDday();
  renderHomeGoals();
  renderCalendar();
  renderSyncBadge();
  renderModal();
}

export function normalizeImgAdjust(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  Object.keys(IMG_ADJUST_KINDS).forEach(kind => {
    const a = raw[kind];
    if (!a || typeof a !== 'object') return;
    out[kind] = {
      x: clampRange(a.x, 0, 100, IMG_ADJUST_KINDS[kind].x),
      y: clampRange(a.y, 0, 100, IMG_ADJUST_KINDS[kind].y),
      zoom: clampRange(a.zoom, 100, 200, 100),
    };
  });
  return Object.keys(out).length ? out : null;
}
