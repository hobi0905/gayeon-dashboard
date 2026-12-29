/* ══════════════════════════════════════════════════════
   가연님 대시보드 — domain/carryover.js
   전달 잔액 이월 계산 · ON/OFF
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, daysInMonth, pad2, parseISO } from '../lib/helpers.js?v=61';
import { state } from '../state/store.js?v=61';
import { amtOf, goalUsed, isIncome, isSaving, plannedSum } from './finance.js?v=61';

/* ───────────── 지난달 잔액 이월 ─────────────
   매달 1일에 전달 잔액을 '잔액' 카테고리(수입)로 얹는다. 저장하지 않고 그때그때 계산하며,
   전달에 실제 가계부 내역(지출·수입·저축·구매예정)이 있을 때만 이월해
   아무 내역도 없는 먼 과거 달로 빈 이월이 끝없이 이어지지 않게 한다. */
export const CARRY_CAT = '잔액';
export const monthPrefix = (y, m) => `${y}-${pad2(m)}`;
export function shiftMonth(y, m, delta) {
  const d = new Date(y, m - 1 + delta, 1);
  return [d.getFullYear(), d.getMonth() + 1];
}
export function monthPlanned(y, m) {
  let sum = 0;
  const prefix = monthPrefix(y, m);
  for (let d = 1; d <= daysInMonth(y, m - 1); d++) sum += plannedSum(`${prefix}-${pad2(d)}`);
  return sum;
}
export function monthFlow(y, m) {
  const prefix = monthPrefix(y, m);
  let income = 0, spent = 0, saved = 0, goalSpent = 0;
  state.finance.expenses.filter(e => e && String(e.date || '').startsWith(prefix)).forEach(e => {
    if (isIncome(e)) income += amtOf(e);
    else if (isSaving(e)) saved += amtOf(e);
    /* 재무목표의 모은 돈으로 낸 지출은 생활비 지출·잔액에서 빼지 않고 따로 센다 */
    else if (goalUsed(e)) goalSpent += amtOf(e);
    else spent += amtOf(e);
  });
  const planned = monthPlanned(y, m);
  return { income, spent, saved, planned, spendTotal: spent + planned, goalUsed: goalSpent };
}
export function monthHasData(y, m) {
  const prefix = monthPrefix(y, m);
  if (state.finance.expenses.some(e => e && String(e.date || '').startsWith(prefix))) return true;
  if ((state.finance.planned || []).some(p => p && String(p.date || '').startsWith(prefix))) return true;
  return false;
}
/* 전달 잔액 = 전달 수입(이월 포함) − 전달 지출(예정 포함) − 전달 저축·투자
   depth는 이상하게 빠른 데이터가 있어도 계산이 끝없이 짙히지 않게 하는 안전장치 */
export function carryoverAmount(y, m, depth) {
  if ((depth || 0) > 120) return 0;
  const [py, pm] = shiftMonth(y, m, -1);
  if (!monthHasData(py, pm)) return 0;
  const flow = monthFlow(py, pm);
  return carryoverAmount(py, pm, (depth || 0) + 1) + flow.income - flow.spendTotal - flow.saved;
}
export function carryoverOn(dateStr) {
  const s = String(dateStr || '');
  if (!/-\d{2}-01$/.test(s)) return 0;
  const dt = parseISO(s);
  return carryoverAmount(dt.getFullYear(), dt.getMonth() + 1);
}
/* 전달 잔액 ON/OFF — 가계부 안에서만 보이는 보기 옵션이라 클라우드 state가 아니라
   기기 localStorage에만 저장한다(기본 ON · 기존 누적 금액 보기 그대로). */
export const CARRY_PREF_KEY = 'gayeon_carry_on';
export function carryShown() {
  try { return localStorage.getItem(CARRY_PREF_KEY) !== '0'; } catch (e) { return true; }
}
export function setCarryShown(on) {
  try { localStorage.setItem(CARRY_PREF_KEY, on ? '1' : '0'); } catch (e) {}
}
/* 가계부 모달용 — 토글 OFF면 이월을 0/null로 감춘다(홈 캘린더·날짜 모달은 그대로 이월 표시) */
export const finCarryOn = dateStr => (carryShown() ? carryoverOn(dateStr) : 0);
export const finCarryItem = (y, m) => (carryShown() ? carryoverItem(y, m) : null);
/* 이 달 1일에 얹히는 잔액 행 — 이월이 없으면 null */
export function carryoverItem(y, m) {
  const amount = carryoverAmount(y, m);
  if (!amount) return null;
  return { date: `${monthPrefix(y, m)}-01`, title: '지난달 잔액 이월', cat: CARRY_CAT, amount, carry: true };
}
