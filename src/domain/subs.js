/* ══════════════════════════════════════════════════════
   가연님 대시보드 — domain/subs.js
   정기구독 도메인 — 결제일 계산 (순수 계산)
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, dateOnly, daysInMonth, pad2, parseISO, todayISO } from '../lib/helpers.js?v=61';

export function subCycleLabel(s) {
  const day = Number(s.day) || 1;
  return s.cycle === 'yearly' ? `매년 ${Number(s.month) || 1}월 ${day}일` : `매달 ${day}일`;
}
/* 다음 결제일 기준 '12월부터' / '2027년 3월부터' */
export function subStartLabel(s) {
  const d = parseISO(s.startDate || todayISO());
  const y = d.getFullYear(), thisYear = new Date().getFullYear();
  return `${y === thisYear ? '' : `${y}년 `}${d.getMonth() + 1}월부터`;
}
/* 그 달에 실제로 있는 날짜로 보정 — 매달 31일 결제처럼 없는 날은 그 달 말일 */
export function subDateIn(y, m, day) {
  const last = daysInMonth(y, m - 1);
  const d = Math.min(Math.max(1, Number(day) || 1), last);
  return `${y}-${pad2(m)}-${pad2(d)}`;
}
/* 등록일 기준 '가장 가까운 다음 결제일' — 이번 달 결제일이 남아 있으면 이번 달, 지났으면 다음 달 */
export function nextSubDate(s, fromISO) {
  const from = fromISO || todayISO();
  const dt = parseISO(from);
  const y = dt.getFullYear(), m = dt.getMonth() + 1;
  if (s && s.cycle === 'yearly') {
    const mm = Math.min(12, Math.max(1, Number(s.month) || 1));
    for (let yy = y; yy <= y + 8; yy++) {
      const iso = subDateIn(yy, mm, s.day);
      if (iso >= from) return iso;
    }
    return subDateIn(y + 8, mm, s.day);
  }
  const thisMonth = subDateIn(y, m, s && s.day);
  if (thisMonth >= from) return thisMonth;
  const [ny, nm] = m === 12 ? [y + 1, 1] : [y, m + 1];
  return subDateIn(ny, nm, s && s.day);
}
/* createdAt(숫자·문자 모두) → YYYY-MM-DD. 없는 옛 항목은 이번 개편 기준일(2026-11-28)로 본다 */
export const SUBS_BASE_DATE = '2026-11-28';

export function subStartDate(s) {
  return nextSubDate(s, dateOnly(s && s.createdAt) || SUBS_BASE_DATE);
}
/* 이번 달 결제일이 이미 지났으면 다음 달부터 — startDate 이전 날짜에는 뜨지 않는다 */
export function subActiveOn(s, dateStr) {
  return !s.startDate || dateStr >= s.startDate;
}
/* 말일 보정 — 매달 31일 결제처럼 그 달에 없는 날짜는 그 달 마지막 날로 */
export function subHitsOn(s, y, m, d) {
  const last = daysInMonth(y, m - 1);
  const target = Math.min(Math.max(1, Number(s.day) || 1), last);
  if (d !== target) return false;
  if (s.cycle === 'yearly') return Number(s.month) === m;
  return true;
}
