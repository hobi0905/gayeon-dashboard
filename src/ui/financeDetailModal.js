/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/financeDetailModal.js
   가계부 상세 — 카테고리 원형 그래프
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, daysInMonth, esc, fmtDateShort, pad2, won } from '../lib/helpers.js?v=61';
import { compactWon } from '../lib/html.js?v=61';
import { CATEGORY_PALETTE } from '../config/constants.js?v=61';
import { ui } from '../state/uiState.js?v=61';
import { state } from '../state/store.js?v=61';
import { categoryColor } from '../domain/categories.js?v=61';
import { GOAL_CAT_PREFIX, amtOf, goalCatOf, goalHiddenAt, goalUsed, goalUsedName, isIncome, isSaving, plannedOn } from '../domain/finance.js?v=61';
import { carryShown, carryoverAmount, finCarryItem, monthPrefix } from '../domain/carryover.js?v=61';

/* ───────────── 가계부 요약 카드 → 이번 달 상세 + 원형 그래프 ───────────── */
export const FIN_DETAIL = {
  income: { label: '이번 달 수입', short: '수입', em: '💚', pill: 'income', sign: '＋' },
  spend: { label: '이번 달 지출', short: '지출', em: '💸', pill: 'out', sign: '−' },
  saving: { label: '이번 달 저축·투자', short: '저축·투자', em: '🏦', pill: 'saving', sign: '↗' },
};
/* 도넛 가운데 글씨는 돈이 커도 넘치지 않게 줄여 쓴다 (정확한 합계는 위 제목줄에) */

export function financeMonthItems(kind) {
  const y = ui.finMonth.getFullYear(), m = ui.finMonth.getMonth() + 1;
  const prefix = monthPrefix(y, m);
  if (kind === 'spend') {
    const rows = state.finance.expenses
      .filter(e => e && String(e.date || '').startsWith(prefix) && !isIncome(e) && !isSaving(e) && !goalUsed(e))
      .map(e => ({ id: e.id, date: e.date, title: e.title, cat: e.cat || '기타', amount: amtOf(e) }));
    for (let d = 1; d <= daysInMonth(y, m - 1); d++) {
      const ds = `${prefix}-${pad2(d)}`;
      plannedOn(ds).forEach(p => rows.push({ date: ds, title: p.name, cat: p.cat || p.kind, amount: Number(p.amount) || 0, planned: true, loan: !!p.loan, memo: p.memo || '' }));
    }
    return rows.sort((a, b) => (a.date || '').localeCompare(b.date || '') || String(a.id || '').localeCompare(String(b.id || '')));
  }
  if (kind === 'saving') {
    const hidden = archivedHiddenSet(prefix);
    return state.finance.expenses
      .filter(e => e && String(e.date || '').startsWith(prefix) && isSaving(e) && !entryHiddenForArchive(e, hidden))
      .map(e => ({ id: e.id, date: e.date, title: e.title, cat: e.cat || '기타', amount: amtOf(e) }))
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  }
  const rows = state.finance.expenses
    .filter(e => e && String(e.date || '').startsWith(prefix) && isIncome(e))
    .map(e => ({ id: e.id, date: e.date, title: e.title, cat: e.cat || '기타', amount: amtOf(e) }));
  const carry = finCarryItem(y, m);
  if (carry) rows.push(carry);
  return rows.sort((a, b) => (a.date || '').localeCompare(b.date || '') || String(a.id || '').localeCompare(String(b.id || '')));
}

/* 그 달 '저축·투자' 상세 — 들어온 돈(저축·투자)과 그 달에 꺼내 쓴 '모은 돈 사용'을 한 목록으로 합친다.
   · flow 'in'  = 저축·투자 (↗) / flow 'out' = 모은 돈 사용 (들어온 저축에서 꺼내 쓴 지출, −)
   · 날짜 오름차순 — 같은 날이면 저축을 먼저, 그다음은 원래 저장 순서 그대로(안정 정렬)
   · 남은 금액 = 그 달 저축·투자 합계 − 그 달 모은 돈 사용 합계 (초과 사용이면 음수) */
export function financeSavingMonthDetail() {
  const y = ui.finMonth.getFullYear(), m = ui.finMonth.getMonth() + 1;
  const prefix = monthPrefix(y, m);
  const list = state.finance.expenses || [];
  /* 종료(보관)한 목표는 종료한 달 다음 달부터 숨긴다 — 그 달 저축·사용 내역도 함께 뺀다 */
  const hidden = archivedHiddenSet(prefix);
  const saved = list
    .filter(e => e && String(e.date || '').startsWith(prefix) && isSaving(e) && !entryHiddenForArchive(e, hidden))
    .map(e => ({ id: e.id, date: e.date, title: e.title, cat: e.cat || '기타', amount: amtOf(e), memo: e.memo || '', flow: 'in' }));
  const used = list
    .filter(e => e && String(e.date || '').startsWith(prefix) && goalUsed(e) && !entryHiddenForArchive(e, hidden))
    .map(e => ({ id: e.id, date: e.date, title: e.title, cat: e.cat || '기타', amount: amtOf(e), memo: e.memo || '', flow: 'out', goalName: goalUsedName(e), fromGoalId: String(e.fromGoalId || '') }));
  const items = saved.concat(used)
    .map((it, seq) => Object.assign(it, { seq }))
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || ''))
      || (a.flow === b.flow ? a.seq - b.seq : a.flow === 'in' ? -1 : 1))
    .map(({ seq, ...it }) => it);
  const savedSum = saved.reduce((s, i) => s + i.amount, 0);
  const usedSum = used.reduce((s, i) => s + i.amount, 0);
  const carried = savingCarryover(prefix);
  const groups = savingCategoryGroups(saved, used, carried);
  const carrySum = groups.reduce((s, g) => s + g.opening, 0);
  const baseSum = groups.reduce((s, g) => s + g.base, 0);
  const ledgerCarrySum = groups.reduce((s, g) => s + g.carry, 0);
  const remaining = savedSum - usedSum;
  const cumulative = carrySum + remaining;
  return { items, saved, used, savedSum, usedSum, remaining, carrySum, baseSum, ledgerCarrySum, cumulative, groups };
}

/* 종료(보관)한 목표 숨기기 — 선택한 달(prefix 'YYYY-MM')이 목표의 종료월보다 뒤이면 그 목표를 뺀다.
   · 종료한 달까지(prefix <= 종료월)는 기존 금액·저축·사용 기록을 100% 그대로 보여준다
   · 그 다음 달부터는 기존 금액(g.saved)·이월·그 달 저축·사용·목표 줄까지 모두 숨겨서 화면이 깔끔하고 합계도 서로 맞는다 */
function archivedHiddenSet(prefix) {
  const ids = new Set(), names = new Set();
  const goals = (state.finance && state.finance.goals) || [];
  goals.forEach(g => {
    if (!g || !goalHiddenAt(g, prefix)) return;
    if (g.id != null && g.id !== '') ids.add(String(g.id));
    if (g.name) names.add(String(g.name));
  });
  return { ids, names };
}
function entryHiddenForArchive(e, hidden) {
  if (!hidden || (!hidden.ids.size && !hidden.names.size)) return false;
  if (isSaving(e)) {
    const cat = String(e.cat || '');
    return cat.startsWith(GOAL_CAT_PREFIX) && hidden.names.has(cat.slice(GOAL_CAT_PREFIX.length));
  }
  return goalUsed(e) && hidden.ids.has(String(e.fromGoalId || ''));
}

/* 목표 찾기 — 이름·id 어느 쪽으로 와도 같은 목표 id 키('goal:<id>')로 묶는다 */
function goalIndex() {
  const goals = (state.finance && state.finance.goals) || [];
  const byId = new Map(), byName = new Map();
  goals.forEach(g => {
    if (!g) return;
    if (g.id != null && g.id !== '') byId.set(String(g.id), g);
    if (g.name) byName.set(String(g.name), g);
  });
  return { goals, byId, byName };
}

/* 저축·모은 돈 사용 한 건이 어느 목표·카테고리 줄에 속하는지 — 그 달 내역과 기존·이월이 같은 규칙을 쓴다 */
function savingEntryGroup(e, flow, idx) {
  if (flow === 'in') {
    const cat = String(e.cat || '기타');
    if (cat.startsWith(GOAL_CAT_PREFIX)) {
      const name = cat.slice(GOAL_CAT_PREFIX.length);
      const g = idx.byName.get(name);
      return g ? { key: 'goal:' + String(g.id), label: cat, name, isGoal: true }
        : { key: 'goalname:' + name, label: cat, name, isGoal: true };
    }
    return { key: 'cat:' + cat, label: cat, name: cat, isGoal: false };
  }
  const gid = String(e.fromGoalId == null ? '' : e.fromGoalId);
  const g = idx.byId.get(gid);
  const name = g ? String(g.name || '') : '모은 돈';
  return { key: g ? 'goal:' + gid : 'goalid:' + gid, label: g ? goalCatOf(name) : name, name, isGoal: !!g };
}

/* 기존·이월 — 선택한 달(prefix 'YYYY-MM')보다 앞선 달들의 저축·모은 돈 사용 합계에다
   투자 탭 목표에 직접 적어 둔 '모은 금액'(g.saved, 원장에 없는 시작 금액)을 '기존'으로 더한다.
   · g.saved는 원장 거래가 아니라 달이 없으므로 여기서 한 번만 얹는다 — 원장의 '[목표]' 저축과 이중 계산되지 않는다
   · 기존 금액도 목표 id 키('goal:<id>')로 붙어 '[목표] 이름' 저축·fromGoalId 사용과 같은 줄로 묶인다 */
export function savingCarryover(prefix) {
  const idx = goalIndex();
  const hidden = archivedHiddenSet(prefix);
  const map = new Map();
  const touch = info => {
    let r = map.get(info.key);
    if (!r) { r = { key: info.key, label: info.label, name: info.name, isGoal: !!info.isGoal, base: 0, carry: 0, first: '' }; map.set(info.key, r); }
    if (info.isGoal) r.isGoal = true;
    return r;
  };
  /* 1) 기존 금액 — 투자 탭 재무목표의 직접 입력 '모은 금액' */
  idx.goals.forEach(g => {
    if (!g) return;
    /* 종료한 달 다음 달부터는 기존 금액도 숨긴다 */
    if (g.id != null && g.id !== '' ? hidden.ids.has(String(g.id)) : (g.name && hidden.names.has(String(g.name)))) return;
    const base = Number(g.saved) || 0;
    if (!base) return;
    const name = String(g.name || '');
    const key = g.id != null && g.id !== '' ? 'goal:' + String(g.id) : 'goalname:' + name;
    touch({ key, label: goalCatOf(name), name, isGoal: true }).base += base;
  });
  /* 2) 지난달들 원장 — 선택한 달보다 앞선 날짜의 저축(+)과 모은 돈 사용(−) */
  const pm = String(prefix || '');
  (state.finance.expenses || []).forEach(e => {
    if (!e) return;
    const date = String(e.date || '');
    const ym = date.slice(0, 7);
    if (!ym || ym >= pm) return;
    if (entryHiddenForArchive(e, hidden)) return;
    if (isSaving(e)) {
      const r = touch(savingEntryGroup(e, 'in', idx));
      r.carry += amtOf(e);
      if (!r.first || date < r.first) r.first = date;
    } else if (goalUsed(e)) {
      const r = touch(savingEntryGroup(e, 'out', idx));
      r.carry -= amtOf(e);
      if (!r.first || date < r.first) r.first = date;
    }
  });
  return [...map.values()].filter(r => r.base !== 0 || r.carry !== 0);
}

/* 목표·카테고리별 남은 금액 — 그 달 저축·투자와 모은 돈 사용을 같은 목표(카테고리)끼리 묶는다.
   · 저축 카테고리 '[목표] 이름'과 지출의 fromGoalId가 가리키는 같은 목표가 한 줄(목표 id → 없으면 이름)로 묶인다
   · 목표가 아닌 저축 카테고리(예: '[주식] …')는 카테고리 이름 그대로 한 줄
   · 기존(base) = 목표의 직접 입력 '모은 금액', 이월(carry) = 앞선 달들의 원장 저축 − 사용 (carried로 넘어옴)
   · 남은 금액 = 기존 + 이월 + 그 달 저축 합계 − 그 달 모은 돈 사용 합계 (초과 사용이면 음수)
   · 순서: 그 달 저축+사용이 큰 목표부터, 같으면 기존·이월이 큰 순, 그다음 저축·이름순 */
export function savingCategoryGroups(saved, used, carried) {
  const idx = goalIndex();
  const map = new Map();
  const touch = (info, date) => {
    let r = map.get(info.key);
    if (!r) { r = { key: info.key, label: info.label, name: info.name, saved: 0, used: 0, base: 0, carry: 0, first: '', isGoal: !!info.isGoal }; map.set(info.key, r); }
    if (info.isGoal) r.isGoal = true;
    if (date && (!r.first || date < r.first)) r.first = date;
    return r;
  };
  (carried || []).forEach(c => {
    if (!c || !c.key) return;
    const r = touch(c);
    r.base += Number(c.base) || 0;
    r.carry += Number(c.carry) || 0;
    if (c.first && (!r.first || c.first < r.first)) r.first = c.first;
  });
  (saved || []).forEach(e => {
    const r = touch(savingEntryGroup(e, 'in', idx), e.date);
    r.saved += Number(e.amount) || 0;
  });
  (used || []).forEach(e => {
    const r = touch(savingEntryGroup(e, 'out', idx), e.date);
    r.used += Number(e.amount) || 0;
  });
  return [...map.values()]
    .filter(r => r.base + r.carry !== 0 || r.saved !== 0 || r.used !== 0)
    .map(r => Object.assign(r, { opening: r.base + r.carry, remaining: r.base + r.carry + r.saved - r.used }))
    .sort((a, b) => (b.saved + b.used) - (a.saved + a.used) || Math.abs(b.opening) - Math.abs(a.opening) || b.saved - a.saved || a.label.localeCompare(b.label, 'ko'));
}

/* 카테고리별 합계 → 비중(%) — 반올림한 퍼센트의 합이 정확히 100이 되도록 최대 나머지 방식 */
export function chartParts(items) {
  const byCat = new Map();
  (items || []).forEach(i => {
    const amt = Number(i.amount) || 0;
    if (!(amt > 0)) return;
    byCat.set(i.cat, (byCat.get(i.cat) || 0) + amt);
  });
  const rows = [...byCat.entries()].map(([cat, amount]) => ({ cat, amount })).sort((a, b) => b.amount - a.amount);
  const total = rows.reduce((s, r) => s + r.amount, 0);
  if (!total) return { total: 0, rows: rows.map(r => Object.assign({}, r, { pct: 0 })) };
  const exact = rows.map(r => r.amount / total * 100);
  const pcts = exact.map(v => Math.floor(v));
  let rest = 100 - pcts.reduce((s, n) => s + n, 0);
  const order = exact.map((v, i) => ({ i, f: v - Math.floor(v) })).sort((a, b) => b.f - a.f || a.i - b.i);
  for (let k = 0; k < rest && order.length; k++) pcts[order[k % order.length].i] += 1;
  return { total, rows: rows.map((r, i) => Object.assign({}, r, { pct: pcts[i] })) };
}

/* 도넛 차트 — 카테고리마다 색이 고정되고, 같은 그래프 안에서는 색이 겹치지 않는다 */
export function chartColorMap(rows) {
  const used = new Set();
  const map = {};
  (rows || []).forEach(r => {
    let c = categoryColor(r.cat);
    if (used.has(c)) c = CATEGORY_PALETTE.find(p => !used.has(p)) || c;
    used.add(c);
    map[r.cat] = c;
  });
  return map;
}
export function donutSvg(rows, total, colorMap) {
  const cm = colorMap || chartColorMap(rows);
  const R = 56, SW = 18, C = 2 * Math.PI * R;
  let acc = 0;
  const segs = rows.map((r, i) => {
    const len = r.pct / 100 * C;
    const gap = rows.length > 1 && len > 6 ? 2.5 : 0;
    const dash = Math.max(0.5, len - gap);
    const seg = `<circle class="dseg" cx="80" cy="80" r="${R}" fill="none" stroke="${cm[r.cat] || categoryColor(r.cat)}" stroke-width="${SW}"`
      + ` data-cat="${esc(r.cat)}" stroke-dasharray="${dash.toFixed(2)} ${(C - dash).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 80 80)"></circle>`;
    acc += len;
    return seg;
  }).join('');
  return `<svg class="donut" viewBox="0 0 160 160" role="img" aria-label="카테고리별 비율 그래프">
    <circle class="dring" cx="80" cy="80" r="${R}" fill="none" stroke-width="${SW}"></circle>
    ${segs}
    <text class="donut-cap" x="80" y="70" text-anchor="middle">합계</text>
    <text class="donut-total" x="80" y="90" text-anchor="middle">${compactWon(total)}</text>
  </svg>`;
}

export function chartLegendHtml(rows, colorMap) {
  const cm = colorMap || chartColorMap(rows);
  return `<ul class="chart-legend">${rows.map((r, i) => `
    <li>
      <i class="sw" style="background:${cm[r.cat] || categoryColor(r.cat)}"></i>
      <span class="lb">${esc(r.cat)}</span>
      <span class="pc">${r.pct}%</span>
      <span class="am">₩${won(r.amount)}</span>
    </li>`).join('')}</ul>
  <div class="chart-line">${rows.map(r => `${esc(r.cat)} ${r.pct}%`).join(' · ')}</div>`;
}

export function renderFinanceDetailModal(kind) {
  const key = FIN_DETAIL[kind] ? kind : 'spend';
  const meta = FIN_DETAIL[key];
  const y = ui.finMonth.getFullYear(), m = ui.finMonth.getMonth() + 1;
  /* 저축·투자 상세는 그 달 '모은 돈 사용'까지 함께 보여준다 — 도넛·비율은 저축·투자만 */
  const isSavingView = key === 'saving';
  const sd = isSavingView ? financeSavingMonthDetail() : null;
  const items = isSavingView ? sd.items : financeMonthItems(key);
  const { total, rows } = chartParts(isSavingView ? sd.saved : items);
  const colorMap = chartColorMap(rows);
  /* 합계는 이월(마이너스 포함)·예정까지 그대로 더한 값 — 도넛은 양수 카테고리만 */
  const sum = isSavingView ? sd.savedSum : items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const chart = rows.length
    ? `<div class="chart-wrap">${donutSvg(rows, total, colorMap)}<div class="chart-side">${chartLegendHtml(rows, colorMap)}</div></div>`
    : `<div class="chart-empty">${m}월 ${meta.short} 내역이 없어서 보여줄 비율이 없어요 🩵</div>`;
  const notes = [];
  if (items.some(i => i.planned && !i.loan)) notes.push('정기구독·구매예정 포함');
  if (items.some(i => i.loan)) notes.push('대출 상환 포함(15일 자동)');
  if (items.some(i => i.carry)) notes.push('잔액 이월 포함');
  if (key === 'spend') {
    /* 모은 돈으로 낸 지출은 이번 달 지출·잔액에서 이미 빠져 있지 않다 — 여기서도 따로 센다 */
    const used = state.finance.expenses.filter(e => e && goalUsed(e) && String(e.date || '').startsWith(monthPrefix(y, m)));
    if (used.length) notes.push(`모은 돈 사용 ${used.length}건 ₩${won(used.reduce((s, e) => s + amtOf(e), 0))} 별도`);
  }
  if (key === 'income' && !carryShown() && carryoverAmount(y, m)) notes.push('전달 잔액 제외');
  /* 저축·투자 상세 머리 — 이번 달 저축·투자 / 모은 돈 사용 / 누적 잔액(기존·이월 포함) */
  const cum = isSavingView ? sd.cumulative : 0;
  const cumNeg = cum < 0;
  const carry = isSavingView ? sd.carrySum : 0;
  const carryLabel = isSavingView ? (sd.baseSum > 0 && sd.ledgerCarrySum !== 0 ? '기존·이월' : sd.baseSum > 0 ? '기존' : '이월') : '';
  const countNote = isSavingView
    ? [sd.saved.length ? `저축 ${sd.saved.length}건` : '', sd.used.length ? `모은 돈 사용 ${sd.used.length}건` : ''].filter(Boolean).join(' · ')
    : `합계 ${sum < 0 ? '−' : ''}₩${won(Math.abs(sum))}`;
  const savingSummary = isSavingView ? `<div class="sec-card fd-sum">
      <div class="fd-sum-grid">
        <div class="fs-cell in"><span class="fs-k">저축·투자</span><span class="fs-v">${sd.savedSum > 0 ? `+₩${won(sd.savedSum)}` : '₩0'}</span></div>
        <div class="fs-cell used"><span class="fs-k">모은 돈 사용</span><span class="fs-v">${sd.usedSum > 0 ? `−₩${won(sd.usedSum)}` : '₩0'}</span></div>
        <div class="fs-cell left${cumNeg ? ' neg' : ''}"><span class="fs-k">누적 잔액<small>기존·이월 포함</small></span><span class="fs-v">${cumNeg ? '−' : ''}₩${won(Math.abs(cum))}</span></div>
      </div>
      ${carry !== 0 ? `<div class="fd-sum-carry${carry < 0 ? ' neg' : ''}">${carryLabel} <b>${carry < 0 ? '−' : ''}₩${won(Math.abs(carry))}</b> 포함</div>` : ''}
      ${cumNeg ? `<div class="fd-sum-warn">기존·이월까지 더해도 누적 잔액이 ₩${won(-cum)} 부족해요</div>` : ''}
    </div>` : '';
  /* 목표·카테고리별 남은 금액 — 요약 바로 아래에 두어 스크롤 없이 iPhone에서도 바로 보이게 */
  const groups = isSavingView ? sd.groups : [];
  const groupColors = chartColorMap(groups.map(g => ({ cat: g.label })));
  const goalsCard = groups.length ? `<div class="sec-card fd-goals">
      <div class="fd-goals-head"><span class="fg-title">목표·카테고리별 남은 금액</span><span class="fg-sub">기존·이월 포함 · 저축 − 모은 돈 사용</span></div>
      <div class="fd-goal-list">${groups.map(g => {
        const neg = g.remaining < 0;
        const opening = g.base + g.carry;
        const opNeg = opening < 0;
        const opLabel = g.base > 0 && g.carry !== 0 ? '기존·이월' : g.base > 0 ? '기존' : '이월';
        const opHtml = opening !== 0 ? `<span class="fg-carry${opNeg ? ' neg' : ''}">${opLabel} ${opNeg ? '−' : ''}₩${won(Math.abs(opening))}</span> · ` : '';
        return `
        <div class="fd-goal-row${neg ? ' is-neg' : ''}" data-key="${esc(g.key)}">
          <div class="fg-main"><i class="fg-dot" style="background:${groupColors[g.label] || categoryColor(g.label)}"></i><span class="fg-name">${esc(g.label)}</span></div>
          <span class="fg-rem${neg ? ' neg' : g.remaining === 0 ? ' zero' : ''}">${neg ? '−' : ''}₩${won(Math.abs(g.remaining))}</span>
          <span class="fg-break">${opHtml}<span class="fg-in">저축 +₩${won(g.saved)}</span> · <span class="fg-out">사용 −₩${won(g.used)}</span></span>
        </div>`;
      }).join('')}</div>
    </div>` : '';
  const rowsHtml = items.length
    ? `<div class="fd-list">${items.map(i => {
      const neg = i.carry && Number(i.amount) < 0;
      const used = i.flow === 'out';
      const sign = i.carry ? (neg ? '−' : '＋') : used ? '−' : meta.sign;
      const pill = used ? 'used' : meta.pill;
      const catHtml = used
        ? `<span class="fd-cat used">💸 모은 돈 사용 · ${esc(i.goalName)}</span>`
        : `<span class="fd-cat">${esc(i.cat || '기타')}</span>`;
      return `
      <div class="fd-row${used ? ' is-used' : ''}">
        <span class="fd-date">${fmtDateShort(i.date)}</span>
        <span class="fd-title">${esc(i.title)}${i.memo ? `<span class="cat-memo">💳 ${esc(i.memo)}</span>` : ''}</span>
        <span class="fd-amt ${pill}">${sign}₩${won(Math.abs(Number(i.amount) || 0))}</span>
        <span class="fd-meta">${catHtml}${i.planned ? `<span class="fd-flag${i.loan ? ' auto' : ''}">${i.loan ? '대출' : '예정'}</span>` : ''}</span>
      </div>`;
    }).join('')}</div>`
    : `<div class="empty">${m}월 ${meta.short} 내역이 아직 없어요</div>`;
  const listNote = notes.length ? notes.join(' · ') : (isSavingView ? '날짜순 · 수정·삭제는 가계부 캘린더에서' : '수정·삭제는 가계부 캘린더에서');
  return `
    <section class="sec">
      <div class="sec-head">
        <h3><span class="em">${meta.em}</span>${y}년 ${m}월 ${meta.short}</h3>
        <span class="sec-count">${items.length}건</span>
        <span class="sec-note">${countNote}</span>
      </div>
      ${savingSummary}
      ${goalsCard}
      <div class="sec-card chart-card">${chart}</div>
    </section>
    <section class="sec">
      <div class="sec-head"><h3><span class="em">🧾</span>상세 내역</h3><span class="sec-count">${items.length}</span><span class="sec-note">${listNote}</span></div>
      ${rowsHtml}
    </section>`;
}
