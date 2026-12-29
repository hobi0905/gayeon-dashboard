/* ══════════════════════════════════════════════════════
   가연님 대시보드 — domain/finance.js
   가계부 도메인 — 내역 집계 · 요약 · 구매예정
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, isoOf, parseISO, todayISO, won } from '../lib/helpers.js?v=61';
import { ui } from '../state/uiState.js?v=61';
import { state } from '../state/store.js?v=61';
import { subActiveOn, subHitsOn } from './subs.js?v=61';
import { loanMonthTotal, loanRowsOn, loansOf } from './loans.js?v=61';
import { carryShown, carryoverAmount, finCarryOn, monthFlow, monthPrefix } from './carryover.js?v=61';
import { monthCells } from './calendar.js?v=61';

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
/* 생활비 지출 — '모은 돈 사용'(재무목표에서 꺼내 쓴 지출)은 여기서 빼고 따로 센다.
   그 돈은 저축할 때 이미 이번 달 잔액에서 빠져나갔기 때문에 또 지출로 빼면 두 번 빠진다. */
export function spentOn(dateStr) {
  return expensesOn(dateStr).filter(e => !goalUsed(e)).reduce((s, e) => s + amtOf(e), 0);
}
export function incomeOn(dateStr) {
  return incomesOn(dateStr).reduce((s, e) => s + amtOf(e), 0);
}
export function savedOn(dateStr) {
  return savingsOn(dateStr).reduce((s, e) => s + amtOf(e), 0);
}

/* ───────────── 재무목표 ↔ 가계부 연동 ─────────────
   · 저축 카테고리 '[목표] 이름' 으로 넣은 저축 = 그 재무목표로 모은 돈
   · fromGoalId 가 붙은 지출 = 그 재무목표의 모은 돈에서 꺼내 쓴 돈
   저축은 오늘·과거·미래 날짜를 가리지 않고 전부 '모은 금액'에 더한다(미래 날짜로 미리 넣은 저축도 바로 반영). */
export const GOAL_CAT_PREFIX = '[목표] ';
export const goalCatOf = name => GOAL_CAT_PREFIX + String(name == null ? '' : name);
export function goalById(id) {
  const key = String(id == null ? '' : id);
  if (!key) return null;
  return ((state.finance && state.finance.goals) || []).find(g => g && String(g.id) === key) || null;
}
/* 투자 탭 카드의 '모은 금액' = 직접 적은 saved + 가계부에서 '[목표] 이름'으로 넣은 저축 전부 */
export function goalSavingEntries(goal) {
  if (!goal) return [];
  const cat = goalCatOf(goal.name);
  return (state.finance.expenses || []).filter(e => e && e.type === 'saving' && String(e.cat || '') === cat);
}
export function goalSavingSum(goal) {
  return goalSavingEntries(goal).reduce((s, e) => s + amtOf(e), 0);
}
export function goalSavedTotal(goal) {
  return (Number(goal && goal.saved) || 0) + goalSavingSum(goal);
}
/* 그 목표에서 꺼내 쓴 지출 (날짜 가리지 않음 · 투자 탭 사용 메모) */
export function goalUsedEntries(goal) {
  if (!goal) return [];
  return (state.finance.expenses || []).filter(e => e && !isIncome(e) && !isSaving(e) && String(e.fromGoalId || '') === String(goal.id));
}
export function goalUsedSum(goal) {
  return goalUsedEntries(goal).reduce((s, e) => s + amtOf(e), 0);
}
/* ───────────── 재무목표 종료(보관) ─────────────
   · archivedAt('YYYY-MM-DD')만 적으면 끝난 목표 — 삭제가 아니라 보관이라 past 기록(g.saved·[목표] 저축·fromGoalId 사용)은 그대로 남는다
   · 잔액이 0원이 돼도 자동으로 종료하지 않는다 (사용자가 직접 종료할 때만)
   · 종료한 달(YYYY-MM)까지는 저축·투자 상세에 보이고, 그 다음 달(prefix > 종료월)부터 숨긴다 */
export const goalArchivedYm = g => (g && g.archivedAt ? String(g.archivedAt).slice(0, 7) : '');
export const goalHiddenAt = (g, prefix) => { const ym = goalArchivedYm(g); return !!ym && String(prefix || '') > ym; };
/* 지출 내역 하나가 '모은 돈 사용'인지 — 목표가 나중에 지워져도 표시는 그대로 살린다
   (그 돈은 저축 때 이미 잔액에서 빠졌으니 다시 지출로 빼면 두 번 빠진다) */
export function goalUsed(e) {
  if (!e || isIncome(e) || isSaving(e)) return false;
  return !!String(e.fromGoalId || '');
}
export function goalUsedName(e) {
  if (!goalUsed(e)) return '';
  const g = goalById(e.fromGoalId);
  return g ? g.name : '모은 돈';
}
export function goalUsedOn(dateStr) {
  return entriesOn(dateStr).filter(e => goalUsed(e)).reduce((s, e) => s + amtOf(e), 0);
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
    /* 모은 돈 사용(재무목표에서 꺼내 쓴 지출) — 잔액에서 빼지 않고 따로 보여준다 */
    goalUsed: flow.goalUsed || 0,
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
    const sp = spentOn(ds), inc = incomeOn(ds), pl = plannedSum(ds), sv = savedOn(ds), cy = finCarryOn(ds), gu = goalUsedOn(ds);
    const cls = ['fcal-day', ds === tISO ? 'today' : '', ds === ui.finSel ? 'sel' : ''].join(' ');
    return `<button class="${cls}" data-act="fin-day" data-date="${ds}">
      <span class="dn">${d.getDate()}</span>
      ${cy ? `<span class="cy">${cy > 0 ? '+' : '-'}${won(Math.abs(cy))}</span>` : ''}
      ${inc ? `<span class="inc">+${won(inc)}</span>` : ''}
      ${sp ? `<span class="sp">-${won(sp)}</span>` : ''}
      ${sv ? `<span class="sv">↗${won(sv)}</span>` : ''}
      ${gu ? `<span class="gu">🏦${won(gu)}</span>` : ''}
      ${pl ? `<span class="pl">-${won(pl)}</span>` : ''}
    </button>`;
  }).join('');
  return `<div class="fcal">${head}${cells}</div>`;
}
