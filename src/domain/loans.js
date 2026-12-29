/* ══════════════════════════════════════════════════════
   가연님 대시보드 — domain/loans.js
   햇살론유스 대출 상환 계산
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, daysInMonth, isYM, pad2, won, ymAdd, ymIndex } from '../lib/helpers.js?v=61';
import { LOAN_CAT, LOAN_PAY_DAY, LOAN_RATE } from '../config/constants.js?v=61';
import { state } from '../state/store.js?v=61';

/* ───────────── 🏦 대출 납부 계산 ───────────── */
export function loansOf() {
  const L = state && state.finance && state.finance.loans;
  return L && typeof L === 'object' ? L : null;
}
export function loanPayDay() {
  return Math.min(31, Math.max(1, Math.round(Number((loansOf() || {}).payDay) || LOAN_PAY_DAY)));
}
export function loanMonths(l) { return Math.max(0, Math.round(Number(l && l.months) || 0)); }
export function loanRepayEnd(l) {
  if (!l) return '';
  if (isYM(l.repayStart) && loanMonths(l)) return ymAdd(l.repayStart, loanMonths(l) - 1);
  return isYM(l.repayEnd) ? l.repayEnd : '';
}
/* 그 달(YYYY-MM) 회차 한 건의 납부 내역
   · 거치 중 → 이자만 (원금 × 연 4% ÷ 12)
   · 상환 중 → 원금균등분할 (월 원금 = 원금 ÷ 개월수, 나뉘지 않는 나머지는 앞 달부터 1원씩)
   · 만기 뒤 → null(납부 없음) */
export function loanChargeAt(l, ym) {
  if (!l || !isYM(ym)) return null;
  const principal = Math.max(0, Math.round(Number(l.principal) || 0));
  const n = loanMonths(l);
  if (!principal || !n || !isYM(l.repayStart)) return null;
  const rate = Number(l.rate) > 0 ? Number(l.rate) : LOAN_RATE;
  const end = loanRepayEnd(l);
  const cur = ymIndex(ym), start = ymIndex(l.repayStart);
  if (end && cur > ymIndex(end)) return null;
  if (cur < start) {
    return { status: 'defer', idx: -1, months: n, principal: 0, interest: Math.round(principal * rate / 12), balance: principal };
  }
  const idx = cur - start;
  const base = Math.floor(principal / n), rest = principal - base * n;
  const paidBefore = base * idx + Math.min(idx, rest);
  const balance = principal - paidBefore;
  return {
    status: 'repay', idx, months: n,
    principal: base + (idx < rest ? 1 : 0),
    interest: Math.round(balance * rate / 12),
    balance,
  };
}
/* 그 달의 대출 납부일 (납부일이 그 달에 없으면 말일) — YYYY-MM */
export function loanDateIn(ym) {
  if (!isYM(ym)) return '';
  const [y, m] = String(ym).split('-').map(Number);
  return `${ym}-${pad2(Math.min(loanPayDay(), daysInMonth(y, m - 1)))}`;
}
/* 그 날짜에 가계부에 자동으로 잡히는 대출 항목 */
export function loanRowsOn(dateStr) {
  const L = loansOf();
  const s = String(dateStr == null ? '' : dateStr);
  if (!L || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return [];
  const ym = s.slice(0, 7);
  if (s !== loanDateIn(ym)) return [];
  if (L.startMonth && isYM(L.startMonth) && ym < L.startMonth) return [];
  const out = [];
  /* 거치기간 — 은행별로 따로 청구되는 이자 */
  if (!L.deferEnd || !isYM(L.deferEnd) || ym <= L.deferEnd) {
    (L.deferCharges || []).forEach(c => {
      const amount = Math.abs(Math.round(Number(c.amount) || 0));
      if (amount > 0) out.push({ name: String(c.name || '햇살론유스 이자'), amount, kind: '거치기간 이자', cat: LOAN_CAT, loan: true, loanId: c.id });
    });
    return out;
  }
  /* 원금상환 단계 — 회차별로 계산 */
  (L.rounds || []).forEach(l => {
    const c = loanChargeAt(l, ym);
    if (!c) return;
    if (c.status === 'defer') {
      if (c.interest > 0) out.push({
        name: `햇살론유스 ${Number(l.round) || ''}회차 이자`.replace('  ', ' ').trim(),
        amount: c.interest, kind: '거치기간 이자', cat: LOAN_CAT, loan: true, loanId: l.id,
        principal: 0, interest: c.interest,
      });
      return;
    }
    const amount = c.principal + c.interest;
    if (amount <= 0) return;
    out.push({
      name: `햇살론유스 ${Number(l.round) || ''}회차 상환`.replace('  ', ' ').trim(),
      amount, kind: `원금 ${won(c.principal)} + 이자 ${won(c.interest)}`, cat: LOAN_CAT, loan: true, loanId: l.id,
      principal: c.principal, interest: c.interest,
    });
  });
  return out;
}
/* 그 달 대출 납부 합계 */
export function loanMonthTotal(ym) {
  return loanRowsOn(loanDateIn(ym)).reduce((s, r) => s + r.amount, 0);
}
/* 그 달 납부를 마친 뒤의 남은 원금 */
export function loanRemaining(l, ym) {
  const c = loanChargeAt(l, ym);
  if (c) return Math.max(0, c.balance - c.principal);
  const end = loanRepayEnd(l);
  if (end && isYM(ym) && ym > end) return 0;
  return Math.max(0, Math.round(Number(l && l.principal) || 0));
}
export function loanRemainingTotal(ym) {
  const L = loansOf();
  return ((L && L.rounds) || []).reduce((s, l) => s + loanRemaining(l, ym), 0);
}
