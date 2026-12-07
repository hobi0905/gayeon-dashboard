/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/home.js
   홈 화면 — 커버·테마·D-DAY·TO-DO·이달의 목표·캘린더·시계
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, WEEK_KO, daysBetween, esc, fmtDateKo, isoOf, pad2, todayISO, won } from '../lib/helpers.js';
import { DEFAULT_AVATAR, THEMES, themeOf } from '../config/constants.js';
import { ui } from '../state/uiState.js';
import { commit, state } from '../state/store.js';
import { goalUsedOn, incomeOn, plannedSum, savedOn, spentOn } from '../domain/finance.js';
import { carryoverOn } from '../domain/carryover.js';
import { chipList, monthCells } from '../domain/calendar.js';
import { ddayLabel, upcomingExams } from '../domain/dday.js';
import { applyImgAdjust } from '../services/images.js';
import { toast } from './modal.js';

export function renderHero() {
  applyTheme();
  const cov = $('#coverImg');
  if (cov) { cov.src = state.cover || themeCover(themeOf(state)); applyImgAdjust(cov, 'cover'); }
  const catImg = $('#catImg');
  if (catImg) { catImg.src = state.cat || (THEMES[themeOf(state)] || THEMES.sky).cat; applyImgAdjust(catImg, 'cat'); }
  const av = $('#avatarImg'); if (av) { av.src = state.avatar || DEFAULT_AVATAR; applyImgAdjust(av, 'avatar'); }
  const t = $('#pageTitle'); if (document.activeElement !== t) t.textContent = state.title || 'My Dashboard';
  const q = $('#quoteText'); if (document.activeElement !== q) q.textContent = state.quote || '';
  const now = new Date();
  $('#catDate').textContent = `${now.getMonth() + 1}월 ${now.getDate()}일`;
}

/* ───────────── theme ───────────── */
export const themeCover = t => (THEMES[t] || THEMES.sky).cover;
export function applyTheme() {
  const t = themeOf(state);
  if (document.body) document.body.dataset.theme = t;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t === 'xmas' ? '#1f4a3a' : '#e8f3fd');
  const btn = $('#themeToggle');
  if (btn) {
    const next = t === 'xmas' ? 'sky' : 'xmas';
    btn.dataset.next = next;
    btn.title = `테마 바꾸기 · ${THEMES[next].label}`;
    const ico = btn.querySelector('.tt-ico'); if (ico) ico.textContent = next === 'xmas' ? '🎄' : '🩵';
    const lb = btn.querySelector('.tt-label'); if (lb) lb.textContent = THEMES[next].short;
  }
}
export function switchTheme(next) {
  const prev = themeOf(state);
  if (!THEMES[next] || next === prev) return;
  /* 기본 사진(테마 기본값)만 테마를 따라 바뀌고, 직접 고른 프리셋·올린 사진은 그대로 둔다 */
  if (!state.cover || state.cover === THEMES[prev].cover) state.cover = null;
  if (!state.cat || state.cat === THEMES[prev].cat) state.cat = null;
  state.theme = next;
  commit();
  toast(next === 'xmas' ? '🎄 크리스마스 테마로 바꿨어요' : '🩵 파스텔 하늘 테마로 돌아왔어요');
}

export function renderDday() {
  const box = $('#ddayCard');
  const list = upcomingExams();
  if (!list.length) {
    box.innerHTML = '<div class="dday-empty">다가오는 시험·지원 일정이 없어요.<br>STUDY에서 추가하면 여기 바로 떠요 🩵</div>';
    return;
  }
  const first = list[0];
  const d = daysBetween(todayISO(), first.date);
  const num = d === 0 ? 'D-DAY' : `D-${d}`;
  const next = list[1];
  box.innerHTML = `
    <div class="dday-main">
      <div class="dday-num">${esc(num)}</div>
      <div class="dday-name">${esc(first.name)}</div>
    </div>
    <div class="dday-meta"><span>${fmtDateKo(first.date)}</span><span class="tag ${esc(first.type)}">${esc(first.type)}</span></div>
    ${next ? `<div class="dday-next">다음 · ${esc(next.name)} <b>${ddayLabel(next.date)}</b></div>` : '<div class="dday-next">이번 달은 이 일정 하나만 남았어요 🤍</div>'}`;
}

/* ───────────── todo ───────────── */
export function renderTodo() {
  const list = $('#todoList');
  if (!state.todo.length) {
    list.innerHTML = '<li class="todo-empty">아직 할 일이 없어요. 가볍게 하나 적어볼까요?</li>';
    return;
  }
  list.innerHTML = state.todo.map(t => `
    <li class="todo-item ${t.done ? 'done' : ''}">
      <button class="chk" data-act="todo-toggle" data-id="${t.id}" aria-label="체크">${t.done ? '✓' : ''}</button>
      <span class="t">${esc(t.text)}</span>
      <button class="edit" data-act="todo-edit" data-id="${t.id}" aria-label="수정" title="수정">✏️</button>
      <button class="del" data-act="todo-del" data-id="${t.id}" aria-label="삭제">✕</button>
    </li>`).join('');
}

/* ───────────── home · 이달의 목표 (STUDY month 목표와 같은 데이터) ───────────── */
/* 달성한 목표는 목록 제일 아래로 — 홈 카드·STUDY 모달이 같은 정렬을 쓴다 */
export const sortGoals = items => [...(items || [])].sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0));

export function goalRowsHtml(scope, cls) {
  return sortGoals(state.study[scope] || []).map(i => `
    <div class="check-row ${i.done ? 'done' : ''}${cls ? ' ' + cls : ''}" data-id="${i.id}">
      <button class="chk" data-act="goal-toggle" data-scope="${scope}" data-id="${i.id}" aria-label="완료">${i.done ? '✓' : ''}</button>
      <span class="txt">${esc(i.text)}</span>
      <button class="icon-x" data-act="goal-edit" data-scope="${scope}" data-id="${i.id}" title="수정">✏️</button>
      <button class="icon-x" data-act="goal-del" data-scope="${scope}" data-id="${i.id}" title="삭제">✕</button>
    </div>`).join('');
}

export function renderHomeGoals() {
  const box = $('#homeGoals');
  if (!box) return;
  const items = state.study.month || [];
  const done = items.filter(i => i.done).length;
  const pct = items.length ? Math.round(done / items.length * 100) : 0;
  box.innerHTML = `
    ${items.length
      ? `<div class="hg-top">
      <span class="hg-count">${done}/${items.length} 완료</span>
      <span class="hg-pct">${pct}%</span>
    </div>
    <div class="progress hg-progress"><i style="width:${pct}%"></i></div>`
      : ''}
    ${items.length
      ? `<div class="check-list hg-list">${goalRowsHtml('month', 'hg-row')}</div>`
      : '<div class="hg-empty">이번 달에 꼭 해내고 싶은 걸 적어보세요 🩵</div>'}
    <form class="add-form inline hg-form" data-form="goal" data-scope="month">
      <input class="in grow" name="text" maxlength="80" placeholder="이번 달 목표 추가" autocomplete="off">
      <button class="btn primary" type="submit">추가</button>
    </form>`;
}

export function renderCalendar() {
  const y = ui.viewMonth.getFullYear(), m = ui.viewMonth.getMonth();
  $('#calTitle').textContent = `${y}년 ${m + 1}월`;
  const tISO = todayISO();
  const grid = $('#calGrid');
  grid.innerHTML = monthCells(y, m).map(d => {
    if (!d) return '<div class="cal-cell out"></div>';
    const ds = isoOf(d);
    const dow = d.getDay();
    const cls = ['cal-cell', dow === 0 ? 'sun' : '', dow === 6 ? 'sat' : '', ds === tISO ? 'today' : ''].join(' ');
    const chips = chipList(ds);
    const shown = chips.slice(0, 2).map(c => `<span class="chip ${esc(c.cls)}">${esc(c.label)}</span>`).join('');
    const more = chips.length > 2 ? `<span class="cal-more">+${chips.length - 2}</span>` : '';
    const sp = spentOn(ds), inc = incomeOn(ds), pl = plannedSum(ds), sv = savedOn(ds), cy = carryoverOn(ds), gu = goalUsedOn(ds);
    const money = `${cy ? `<span class="cal-carry">${cy > 0 ? '＋' : '−'}₩${won(Math.abs(cy))}</span>` : ''}${inc ? `<span class="cal-income">＋₩${won(inc)}</span>` : ''}${sp ? `<span class="cal-spend">−₩${won(sp)}</span>` : ''}${sv ? `<span class="cal-save">↗₩${won(sv)}</span>` : ''}${gu ? `<span class="cal-goal">🏦₩${won(gu)}</span>` : ''}${pl ? `<span class="cal-plan">−₩${won(pl)}</span>` : ''}`;
    return `<button class="${cls}" data-act="open-day" data-date="${ds}">
      <span class="dnum">${d.getDate()}</span>
      <span class="cal-chips">${shown}${more}</span>
      <span class="cal-money">${money}</span>
    </button>`;
  }).join('');
}

/* ───────────── title / quote editing ───────────── */
export function bindHeroEditing() {
  const t = $('#pageTitle'), q = $('#quoteText');
  let timer = null;
  const onInput = (el, key) => () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state[key] = el.textContent.trim();
      commit({ soft: true, push: true });
    }, 500);
  };
  t.addEventListener('input', onInput(t, 'title'));
  q.addEventListener('input', onInput(q, 'quote'));
  [t, q].forEach(el => el.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); el.blur(); } }));
  t.addEventListener('blur', () => { state.title = t.textContent.trim() || 'My Dashboard'; t.textContent = state.title; commit({ soft: true }); });
  q.addEventListener('blur', () => { state.quote = q.textContent.trim(); commit({ soft: true }); });
}

export function setFlip(el, val) {
  if (!el || el.dataset.v === val) return;
  el.dataset.v = val; el.textContent = val;
  el.classList.remove('flipping'); void el.offsetWidth; el.classList.add('flipping');
}
export function setAmpm(el, val) {
  if (!el || el.dataset.v === val) return;
  el.dataset.v = val; el.textContent = val;
}
/* 24시간 → 12시간제: 0→AM 12, 1~11→AM 01~11, 12→PM 12, 13~23→PM 01~11 */
export function hour12(h) {
  const n = ((Number(h) % 12) + 12) % 12;
  return n === 0 ? 12 : n;
}
export const ampmOf = h => (Number(h) < 12 ? 'AM' : 'PM');
export function clockParts(h) {
  const h12 = hour12(h);
  return { h12, hour: pad2(h12), ampm: ampmOf(h) };
}
export function renderClock(d) {
  const p = clockParts(d.getHours());
  const min = d.getMinutes();
  setFlip($('#flipHour'), p.hour);
  setAmpm($('#flipAmpm'), p.ampm);
  setFlip($('#flipMin'), pad2(min));
  const s = $('#clockSec'); if (s) s.textContent = pad2(d.getSeconds());
  const w = $('#clockWeek'); if (w) w.textContent = `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEK_KO[d.getDay()]}요일`;
  const row = $('.flip-row');
  if (row) row.setAttribute('aria-label', `${p.ampm === 'AM' ? '오전' : '오후'} ${p.h12}시 ${min}분`);
}
export function tickClock() {
  renderClock(new Date());
}
