/* ══════════════════════════════════════════════════════
   가연님 대시보드 — domain/dday.js
   D-Day 계산
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, daysBetween, todayISO } from '../lib/helpers.js?v=61';
import { state } from '../state/store.js?v=61';

/* ───────────── d-day ───────────── */
export function upcomingExams() {
  const t = todayISO();
  return state.study.exams.filter(e => e.date && e.date >= t).sort((a, b) => a.date.localeCompare(b.date));
}
export function ddayLabel(dateStr) {
  const d = daysBetween(todayISO(), dateStr);
  if (d === 0) return 'D-DAY';
  return d > 0 ? `D-${d}` : `D+${-d}`;
}
