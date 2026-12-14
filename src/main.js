/* ══════════════════════════════════════════════════════
   가연님 대시보드 — main.js
   앱 진입점 — 부팅 · 초기화 · 테스트 훅(window.__GD)
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, todayISO, uid } from './lib/helpers.js';
import { CATEGORY_COLORS, CATEGORY_PALETTE, EVENT_CAT_LABEL, EVENT_CATS, EXPENSE_CATS, IMG_ADJUST_KINDS, INCOME_CATS, LEGACY_EXPENSE_CAT, normalizeLoans } from './config/constants.js';
import { ui } from './state/uiState.js';
import { commit, initState, normalize, normalizeImgAdjust, renderAll, state } from './state/store.js';
import { catOptionsFor, categoryColor, categoryIcon, customCats, expenseCatOptions, savingCatOptions } from './domain/categories.js';
import { entriesOn, financeStats, goalById, goalCatOf, goalSavedTotal, goalSavingEntries, goalSavingSum, goalUsed, goalUsedEntries, goalUsedName, goalUsedOn, goalUsedSum, incomeOn, loanTotalPrincipal, plannedOn, savedOn, spentOn } from './domain/finance.js';
import { nextSubDate, subCycleLabel, subStartDate } from './domain/subs.js';
import { loanChargeAt, loanDateIn, loanMonthTotal, loanRemaining, loanRemainingTotal, loanRepayEnd, loanRowsOn } from './domain/loans.js';
import { carryShown, carryoverAmount, carryoverOn, finCarryItem, finCarryOn, monthFlow, setCarryShown } from './domain/carryover.js';
import { monthAgenda } from './domain/calendar.js';
import { applyRemote, cloudPull, cloudPush, flushSeedCleanup, rowIdFor, seal, setSync, startSync, started, unseal } from './services/sync.js';
import { loadWeather, openWeather } from './services/weather.js';
import { clearImgAdjust, imgAdjustOf, imgAdjustValue, setImgAdjust, setupFileInputs } from './services/images.js';
import { closeModal } from './ui/modal.js';
import { openCatSheet } from './ui/categorySheet.js';
import { ampmOf, bindHeroEditing, clockParts, hour12, renderClock, tickClock } from './ui/home.js';
import { carryToggleHtml } from './ui/finance.js';
import { debtSectionHtml, loanPayRange, loanStatusOf } from './ui/invest.js';
import { chartColorMap, chartParts, donutSvg, financeMonthItems } from './ui/financeDetailModal.js';
import { photoAdjustPanel } from './ui/settings.js';
import { openCalendarModal, renderCalendarModal } from './ui/calendarModal.js';
import './ui/actions.js';

/* ───────────── todo form ───────────── */
function bindTodo() {
  const form = $('#todoForm');
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    const input = $('#todoInput');
    const text = input.value.trim(); if (!text) return;
    state.todo.push({ id: uid(), text, done: false });
    input.value = '';
    commit();
  });
}

/* ───────────── boot ───────────── */
function boot() {
  initState();
  if (!Array.isArray(state.habits)) {}
  renderAll();
  bindHeroEditing();
  bindTodo();
  setupFileInputs();
  tickClock();
  setInterval(tickClock, 1000);
  loadWeather({ silentLocate: true });
  setInterval(() => loadWeather({ silentLocate: true }), 30 * 60 * 1000);

  // keyboard shortcuts
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && ui.openModalType) closeModal();
  });
  /* 날씨 카드는 버튼처럼 Enter·Space로도 열린다 */
  document.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    const card = ev.target && ev.target.closest && ev.target.closest('[data-act="open-weather"]');
    if (!card) return;
    ev.preventDefault();
    openWeather();
  });

  // sync start (supabase cdn may load after main.js)
  const startWhenReady = () => {
    if (window.supabase) startSync();
    else setTimeout(startWhenReady, 300);
  };
  setTimeout(startWhenReady, 200);
  setTimeout(() => { if (!window.supabase) setSync('warn', '오프라인 · 기기에 저장 중'); }, 5000);
  /* 동기화 모듈을 못 불러와도 기기에만이라도 정리 내용을 저장 */
  setTimeout(() => { if (!started) flushSeedCleanup(); }, 5000);

  // 오늘 날짜가 바뀌면 다시 그리기
  let lastDay = todayISO();
  setInterval(() => {
    const d = todayISO();
    if (d !== lastDay) { lastDay = d; renderAll(); loadWeather(); }
  }, 30000);
}

/* 테스트·디버그용 훅 (브라우저 콘솔에서도 확인 가능) */
window.__GD = {
  get state() { return state; },
  seal, unseal, rowIdFor, cloudPush, cloudPull, applyRemote, startSync,
  plannedOn, subCycleLabel, normalize, financeStats, spentOn, incomeOn, entriesOn,
  financeMonthItems, chartParts, donutSvg,
  goalById, goalCatOf, goalSavedTotal, goalSavingEntries, goalSavingSum, goalUsed, goalUsedEntries, goalUsedName, goalUsedOn, goalUsedSum,
  nextSubDate, subStartDate, savingCatOptions, catOptionsFor, savedOn, carryoverAmount, carryoverOn,
  carryShown, setCarryShown, finCarryOn, finCarryItem, carryToggleHtml,
  imgAdjustOf, normalizeImgAdjust, setImgAdjust, clearImgAdjust, imgAdjustValue, photoAdjustPanel, IMG_ADJUST_KINDS,
  expenseCatOptions, customCats, categoryColor, categoryIcon, chartColorMap, openCatSheet,
  CATEGORY_COLORS, CATEGORY_PALETTE, LEGACY_EXPENSE_CAT,
  monthFlow, renderAll,
  loanRowsOn, loanChargeAt, loanMonthTotal, loanDateIn, loanRemaining, loanRemainingTotal,
  loanTotalPrincipal, loanRepayEnd, loanStatusOf, loanPayRange, debtSectionHtml, normalizeLoans,
  EXPENSE_CATS, INCOME_CATS,
  EVENT_CATS, EVENT_CAT_LABEL, ui,
  hour12, ampmOf, clockParts, renderClock,
  openCalendarModal, renderCalendarModal, monthAgenda,
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
