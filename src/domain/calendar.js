/* ══════════════════════════════════════════════════════
   가연님 대시보드 — domain/calendar.js
   캘린더 일정·시험 매핑 · 월 아젠다
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, daysInMonth, pad2, parseISO } from '../lib/helpers.js?v=61';
import { state } from '../state/store.js?v=61';
import { incomeOn, plannedOn, savedOn, spentOn } from './finance.js?v=61';
import { carryoverOn } from './carryover.js?v=61';

/* ───────────── calendar ───────────── */
export function eventsOn(dateStr) {
  const d = parseISO(dateStr);
  return state.events.filter(e => {
    if (!e) return false;
    if (e.repeat === 'weekly') {
      if (e.from && dateStr < e.from) return false;
      if (e.until && dateStr > e.until) return false;
      return (e.weekdays || []).includes(d.getDay());
    }
    const end = e.end || e.date;
    return e.date && dateStr >= e.date && dateStr <= end;
  });
}
export function examsOn(dateStr) {
  return state.study.exams.filter(e => e.date === dateStr);
}
/* 가계부 내역 종류 — type이 없는 예전 데이터는 전부 '지출'로 본다 */
/* 지출 카테고리 — 토스 가계부 스크린샷의 소비 분류를 그대로 따르고, 쓰던 대출·이자·정기구독도 뒤에 남긴다 */

export function monthCells(y, m) {
  const cells = [];
  const startDow = new Date(y, m, 1).getDay();
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth(y, m); d++) cells.push(new Date(y, m, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function chipList(dateStr) {
  const exms = examsOn(dateStr);
  const evs = eventsOn(dateStr).filter(e => !exms.some(x =>
    String(e.title).includes(x.name) || String(x.name).includes(String(e.title))));
  const chips = [];
  exms.forEach(x => chips.push({ cls: 'exam', label: x.name }));
  evs.forEach(e => chips.push({ cls: e.category || 'personal', label: e.title }));
  return chips;
}

export function dayBrief(ds) {
  const exms = examsOn(ds);
  const evs = eventsOn(ds).filter(e => !exms.some(x =>
    String(e.title).includes(x.name) || String(x.name).includes(String(e.title))));
  return { exms, evs, plans: plannedOn(ds), spent: spentOn(ds), income: incomeOn(ds), saved: savedOn(ds), carry: carryoverOn(ds) };
}
export function monthAgenda(y, m) {
  const out = [];
  for (let d = 1; d <= daysInMonth(y, m); d++) {
    const ds = `${y}-${pad2(m + 1)}-${pad2(d)}`;
    const b = dayBrief(ds);
    if (!b.exms.length && !b.evs.length && !b.plans.length && !b.spent && !b.income && !b.saved && !b.carry) continue;
    out.push({ ds, day: d, ...b });
  }
  return out;
}
