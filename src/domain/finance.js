/* ══════════════════════════════════════════════════════
   가연님 대시보드 — domain/finance.js
   가계부 도메인 — 내역 집계 · 요약 · 구매예정
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, isoOf, parseISO, todayISO, won } from '../lib/helpers.js';
import { ui } from '../state/uiState.js';
import { state } from '../state/store.js';
import { subActiveOn, subHitsOn } from './subs.js';
import { loanMonthTotal, loanRowsOn, loansOf } from './loans.js';
import { carryShown, carryoverAmount, finCarryOn, monthFlow, monthPrefix } from './carryover.js';
import { monthCells } from './calendar.js';

export const isIncome = e => !!(e && e.type === 'income');
export const isSaving = e => !!(e && e.type === 'saving');
export const amtOf = e => Math.abs(Number(e && e.amount) || 0);

export const moneySign = e => (isIncome(e) ? '＋' : isSaving(e) ? '↗' : '−');
export const moneyPillCls = e => (isIncome(e) ? 'income' : isSaving(e) ? 'saving' : 'out');
export function entriesOn(dateStr) {
  return state.finance.expenses.filter(e => e.date === dateStr);
}
export function expensesOn(dateStr) {
  return entriesOn(dateStr).filter(e => !isIncome(e) && !isSaving(e));
}
export function incomesOn(dateStr) {
  return entriesOn(dateStr).filter(e => isIncome(e));
}
export function savingsOn(dateStr) {
  return entriesOn(dateStr).filter(e => isSaving(e));
}
export function spentOn(dateStr) {
  return expensesOn(dateStr).reduce((s, e) => s + amtOf(e), 0);
}
export function incomeOn(dateStr) {
  return incomesOn(dateStr).reduce((s, e) => s + amtOf(e), 0);
}
export function savedOn(dateStr) {
  return savingsOn(dateStr).reduce((s, e) => s + amtOf(e), 0);
}

export function loanTotalPrincipal() {
  const L = loansOf();
  return ((L && L.rounds) || []).reduce((s, l) => s + Math.max(0, Math.round(Number(l.principal) || 0)), 0);
}

export function plannedOn(dateStr) {
  const dt = parseISO(dateStr);
  const y = dt.getFullYear(), m = dt.getMonth() + 1, day = dt.getDate();
  const out = [];
  state.finance.subs.filter(s => s.active && subHitsOn(s, y, m, day) && subActiveOn(s, dateStr))
    .forEach(s => out.push({
      name: s.name, amount: Number(s.amount) || 0,
      kind: s.cycle === 'yearly' ? '정기구독 · 매년' : '정기구독',
      cat: s.cat || '정기구독',
      memo: s.memo || '',
      subId: s.id,
    }));
  state.finance.planned.filter(p => p.date === dateStr)
    .forEach(p => out.push({ name: p.name, amount: Number(p.amount) || 0, kind: '구매예정', cat: p.cat || '구매예정', memo: p.memo || '' }));
  /* 대출 납부(15일) — 매달 자동 계산 */
  loanRowsOn(dateStr).forEach(r => out.push(r));
  return out;
}
export function plannedSum(dateStr) {
  return plannedOn(dateStr).reduce((s, p) => s + p.amount, 0);
}

export function financeStats() {
  const y = ui.finMonth.getFullYear(), m = ui.finMonth.getMonth() + 1;
  const flow = monthFlow(y, m);
  const carryRaw = carryoverAmount(y, m);
  const carry = carryShown() ? carryRaw : 0;
  const income = flow.income + carry;
  /* 이번 달 대출 납부(15일) — 예정에 포함되어 있지만 따로 보여준다 */
  const loan = loanMonthTotal(monthPrefix(y, m));
  return {
    income, spent: flow.spent, saved: flow.saved, planned: flow.planned, loan,
    spendTotal: flow.spendTotal, carry, carryRaw, carryShown: carryShown(),
    /* 수입 − 이번 달 지출(예정·대출 포함) − 이번 달 저축·투자 */
    balance: income - flow.spendTotal - flow.saved,
  };
}

export function financeCalendar() {
  const y = ui.finMonth.getFullYear(), m = ui.finMonth.getMonth();
  const tISO = todayISO();
  const head = `<span class="wd">일</span><span class="wd">월</span><span class="wd">화</span><span class="wd">수</span><span class="wd">목</span><span class="wd">금</span><span class="wd">토</span>`;
  const cells = monthCells(y, m).map(d => {
    if (!d) return '<span></span>';
    const ds = isoOf(d);
    const sp = spentOn(ds), inc = incomeOn(ds), pl = plannedSum(ds), sv = savedOn(ds), cy = finCarryOn(ds);
    const cls = ['fcal-day', ds === tISO ? 'today' : '', ds === ui.finSel ? 'sel' : ''].join(' ');
    return `<button class="${cls}" data-act="fin-day" data-date="${ds}">
      <span class="dn">${d.getDate()}</span>
      ${cy ? `<span class="cy">${cy > 0 ? '+' : '-'}${won(Math.abs(cy))}</span>` : ''}
      ${inc ? `<span class="inc">+${won(inc)}</span>` : ''}
      ${sp ? `<span class="sp">-${won(sp)}</span>` : ''}
      ${sv ? `<span class="sv">↗${won(sv)}</span>` : ''}
      ${pl ? `<span class="pl">-${won(pl)}</span>` : ''}
    </button>`;
  }).join('');
  return `<div class="fcal">${head}${cells}</div>`;
}
