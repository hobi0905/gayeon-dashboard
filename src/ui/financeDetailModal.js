/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/financeDetailModal.js
   가계부 상세 — 카테고리 원형 그래프
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, daysInMonth, esc, fmtDateShort, pad2, won } from '../lib/helpers.js';
import { compactWon } from '../lib/html.js';
import { CATEGORY_PALETTE } from '../config/constants.js';
import { ui } from '../state/uiState.js';
import { state } from '../state/store.js';
import { categoryColor } from '../domain/categories.js';
import { amtOf, goalUsed, isIncome, isSaving, plannedOn } from '../domain/finance.js';
import { carryShown, carryoverAmount, finCarryItem, monthPrefix } from '../domain/carryover.js';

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
    return state.finance.expenses
      .filter(e => e && String(e.date || '').startsWith(prefix) && isSaving(e))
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
  const items = financeMonthItems(key);
  const { total, rows } = chartParts(items);
  const colorMap = chartColorMap(rows);
  /* 합계는 이월(마이너스 포함)·예정까지 그대로 더한 값 — 도넛은 양수 카테고리만 */
  const sum = items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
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
  const rowsHtml = items.length
    ? `<div class="fd-list">${items.map(i => {
      const neg = i.carry && Number(i.amount) < 0;
      const sign = i.carry ? (neg ? '−' : '＋') : meta.sign;
      return `
      <div class="fd-row">
        <span class="fd-date">${fmtDateShort(i.date)}</span>
        <span class="fd-title">${esc(i.title)}${i.memo ? `<span class="cat-memo">💳 ${esc(i.memo)}</span>` : ''}</span>
        <span class="fd-cat">${esc(i.cat || '기타')}</span>
        ${i.planned ? `<span class="fd-flag${i.loan ? ' auto' : ''}">${i.loan ? '대출' : '예정'}</span>` : ''}
        <span class="fd-amt ${meta.pill}">${sign}₩${won(Math.abs(Number(i.amount) || 0))}</span>
      </div>`;
    }).join('')}</div>`
    : `<div class="empty">${m}월 ${meta.short} 내역이 아직 없어요</div>`;
  return `
    <section class="sec">
      <div class="sec-head">
        <h3><span class="em">${meta.em}</span>${y}년 ${m}월 ${meta.short}</h3>
        <span class="sec-count">${items.length}건</span>
        <span class="sec-note">합계 ${sum < 0 ? '−' : ''}₩${won(Math.abs(sum))}</span>
      </div>
      <div class="sec-card chart-card">${chart}</div>
    </section>
    <section class="sec">
      <div class="sec-head"><h3><span class="em">🧾</span>상세 내역</h3><span class="sec-count">${items.length}</span><span class="sec-note">${notes.length ? notes.join(' · ') : '수정·삭제는 가계부 캘린더에서'}</span></div>
      ${rowsHtml}
    </section>`;
}
