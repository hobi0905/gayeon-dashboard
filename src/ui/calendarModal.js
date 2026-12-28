/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/calendarModal.js
   큰 상세 캘린더 모달
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, WEEK_KO, esc, fmtDateKo, isoOf, parseISO, todayISO, won } from '../lib/helpers.js?v=60';
import { ui } from '../state/uiState.js?v=60';
import { goalUsedOn, incomeOn, plannedSum, savedOn, spentOn } from '../domain/finance.js?v=60';
import { carryoverOn } from '../domain/carryover.js?v=60';
import { chipList, dayBrief, monthAgenda, monthCells } from '../domain/calendar.js?v=60';
import { ddayLabel, upcomingExams } from '../domain/dday.js?v=60';
import { openModal } from './modal.js?v=60';
import { CATS, CAT_LABEL } from './dayModal.js?v=60';
import { EVENT_CAT_DEFAULT } from '../config/constants.js?v=60';

/* 분류 필터 — ui.calxCats가 비어 있으면 모든 분류를 보여 준다 */
const catOn = cat => ui.calxCats.length === 0 || ui.calxCats.includes(cat || EVENT_CAT_DEFAULT);
const filterEvs = evs => evs.filter(e => catOn(e.category));
const filterChips = chips => chips.filter(c => c.cls === 'exam' || c.cls === 'plan' || catOn(c.cls));

export function openCalendarModal(dateStr) {
  const base = ui.viewMonth || new Date();
  ui.calxMonth = new Date(base.getFullYear(), base.getMonth(), 1);
  const sel = dateStr || todayISO();
  const d = parseISO(sel);
  ui.calxSel = (d.getFullYear() === ui.calxMonth.getFullYear() && d.getMonth() === ui.calxMonth.getMonth()) ? sel : null;
  openModal('calendar');
}
export function calxDayPanel() {
  const ds = ui.calxSel;
  if (!ds) return '<div class="sec-card calx-day calx-blank">날짜를 누르면 그 날 일정이 여기에 보여요 🩵</div>';
  const b = dayBrief(ds);
  const rows = [
    ...(b.carry ? [`<div class="drow"><span class="tag carry">잔액</span><span class="grow">지난달 잔액 이월 <span class="muted">자동 계산</span></span><span class="dday-pill ${b.carry < 0 ? 'out' : 'income'}">${b.carry > 0 ? '＋' : '−'}₩${won(Math.abs(b.carry))}</span></div>`] : []),
    ...b.exms.map(x => `<div class="drow"><span class="tag ${esc(x.type)}">${esc(x.type)}</span><span class="grow"><b>${esc(x.name)}</b>${x.memo ? ` <span class="muted">${esc(x.memo)}</span>` : ''}</span></div>`),
    ...filterEvs(b.evs).map(e => `<div class="drow">${e.start ? `<b class="ag-time">${esc(e.start)}</b>` : ''}<span class="tag ${esc(e.category || EVENT_CAT_DEFAULT)}">${esc(CAT_LABEL[e.category] || '일정')}</span><span class="grow">${esc(e.title)}</span></div>`),
    ...b.plans.map(p => `<div class="drow" style="border-style:dashed"><span class="grow">${esc(p.name)} <span class="muted">${esc(p.kind)}</span></span><span class="dday-pill plan">−₩${won(p.amount)}</span></div>`),
  ];
  const money = [b.carry ? `잔액 ${b.carry > 0 ? '＋' : '−'}₩${won(Math.abs(b.carry))}` : '', b.income ? `수입 ＋₩${won(b.income)}` : '', b.spent ? `지출 −₩${won(b.spent)}` : '', b.saved ? `저축 ↗₩${won(b.saved)}` : ''].filter(Boolean).join(' · ');
  return `<div class="sec-card calx-day">
    <div class="sec-head" style="margin:0">
      <h3><span class="em">🔎</span>${fmtDateKo(ds)}</h3>
      ${b.exms.length ? `<span class="dday-pill">${ddayLabel(ds)}</span>` : ''}
      ${money ? `<span class="sec-note">${money}</span>` : ''}
    </div>
    ${rows.length ? `<div class="row-list">${rows.join('')}</div>` : '<div class="empty">이 날은 비어 있어요</div>'}
    <div class="calx-day-btns">
      <button class="btn flat" data-act="calx-open-day" data-date="${ds}">이 날 자세히 보기 · 일정 추가</button>
    </div>
  </div>`;
}
export function calxDdayBar() {
  const e = upcomingExams()[0];
  if (!e) return '';
  return `<div class="calx-dday">⏳ 다음 D-DAY · <b>${esc(e.name)}</b><span class="calx-dday-n">${ddayLabel(e.date)}</span><span class="muted">${fmtDateKo(e.date)}</span></div>`;
}
export function calxAgendaHtml(y, m) {
  const list = monthAgenda(y, m)
    .map(g => ({ ...g, evs: filterEvs(g.evs) }))
    .filter(g => g.exms.length || g.evs.length || g.plans.length);
  if (!list.length) return '<div class="empty">이 달에는 적어둔 일정이 없어요</div>';
  return list.map(g => `
    <div class="ag-day">
      <button class="ag-date" data-act="calx-day" data-date="${g.ds}">
        <span class="ag-dnum">${g.day}</span>
        <span class="ag-dow">${WEEK_KO[parseISO(g.ds).getDay()]}요일</span>
        ${g.exms.length ? `<span class="ag-dday">${ddayLabel(g.ds)}</span>` : ''}
      </button>
      <div class="ag-rows">
        ${g.exms.map(x => `<div class="ag-row"><span class="tag ${esc(x.type)}">${esc(x.type)}</span><span class="grow">${esc(x.name)}${x.memo ? `<span class="muted"> · ${esc(x.memo)}</span>` : ''}</span></div>`).join('')}
        ${g.evs.map(e => `<div class="ag-row">${e.start ? `<span class="ag-time">${esc(e.start)}</span>` : ''}<span class="dotc ${esc(e.category || EVENT_CAT_DEFAULT)}"></span><span class="grow">${esc(e.title)}</span>${e.repeat === 'weekly' ? '<span class="muted">매주</span>' : ''}</div>`).join('')}
        ${g.plans.map(p => `<div class="ag-row"><span class="dotc plan"></span><span class="grow">${esc(p.name)} <span class="muted">${esc(p.kind)}</span></span><span class="dday-pill plan">−₩${won(p.amount)}</span></div>`).join('')}
      </div>
      ${(g.spent || g.income || g.saved || g.carry) ? `<div class="ag-money">${g.carry ? `<span class="cal-carry">잔액 ${g.carry > 0 ? '＋' : '−'}₩${won(Math.abs(g.carry))}</span>` : ''}${g.income ? `<span class="cal-income">수입 ＋₩${won(g.income)}</span>` : ''}${g.spent ? `<span class="cal-spend">지출 −₩${won(g.spent)}</span>` : ''}${g.saved ? `<span class="cal-save">저축 ↗₩${won(g.saved)}</span>` : ''}</div>` : ''}
    </div>`).join('');
}
export function renderCalendarModal() {
  const y = ui.calxMonth.getFullYear(), m = ui.calxMonth.getMonth();
  const tISO = todayISO();
  const cells = monthCells(y, m).map(d => {
    if (!d) return '<div class="cal-cell calx-cell out"></div>';
    const ds = isoOf(d);
    const dow = d.getDay();
    const cls = ['cal-cell', 'calx-cell', dow === 0 ? 'sun' : '', dow === 6 ? 'sat' : '',
      ds === tISO ? 'today' : '', ds === ui.calxSel ? 'sel' : ''].filter(Boolean).join(' ');
    const chips = filterChips(chipList(ds));
    const shown = chips.slice(0, 3).map(c => `<span class="chip ${esc(c.cls)}">${esc(c.label)}</span>`).join('');
    const more = chips.length > 3 ? `<span class="cal-more">+${chips.length - 3}</span>` : '';
    const sp = spentOn(ds), inc = incomeOn(ds), pl = plannedSum(ds), sv = savedOn(ds), cy = carryoverOn(ds), gu = goalUsedOn(ds);
    const money = `${cy ? `<span class="cal-carry">${cy > 0 ? '＋' : '−'}₩${won(Math.abs(cy))}</span>` : ''}${inc ? `<span class="cal-income">＋₩${won(inc)}</span>` : ''}${sp ? `<span class="cal-spend">−₩${won(sp)}</span>` : ''}${sv ? `<span class="cal-save">↗₩${won(sv)}</span>` : ''}${gu ? `<span class="cal-goal">🏦₩${won(gu)}</span>` : ''}${pl ? `<span class="cal-plan">−₩${won(pl)}</span>` : ''}`;
    return `<button class="${cls}" data-act="calx-day" data-date="${ds}" aria-label="${d.getDate()}일 일정 보기">
      <span class="dnum">${d.getDate()}</span>
      <span class="cal-chips">${shown}${more}</span>
      <span class="cal-money">${money}</span>
    </button>`;
  }).join('');
  const agenda = monthAgenda(y, m).map(g => ({ ...g, evs: filterEvs(g.evs) }))
    .filter(g => g.exms.length || g.evs.length || g.plans.length);
  const items = agenda.reduce((n, g) => n + g.exms.length + g.evs.length + g.plans.length, 0);
  const legendCat = c => `<button class="leg${catOn(c) ? '' : ' off'}${ui.calxCats.includes(c) ? ' on' : ''}" data-act="calx-cat" data-cat="${c}" aria-pressed="${ui.calxCats.includes(c)}"><i class="dotc ${c}"></i>${esc(CAT_LABEL[c])}</button>`;
  return `<div class="calx">
    <div class="calx-main">
      <div class="calx-head">
        <div class="calx-month" id="calxMonth">${y}년 ${m + 1}월</div>
        <div class="cal-nav">
          <button class="mini-btn" data-act="calx-prev" aria-label="이전 달">‹</button>
          <button class="mini-btn wide" data-act="calx-today">오늘</button>
          <button class="mini-btn" data-act="calx-next" aria-label="다음 달">›</button>
        </div>
      </div>
      ${calxDdayBar()}
      <div class="cal-weekdays"><span>일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span></div>
      <div class="cal-grid calx-grid" id="calxGrid">${cells}</div>
      <div class="cal-legend" id="calxLegend">
        ${CATS.map(legendCat).join('')}
        ${ui.calxCats.length ? `<button class="leg reset" data-act="calx-cat" data-cat="">전체 보기</button>` : ''}
        <span class="legend-money"><i class="dotc income"></i>수입</span>
        <span class="legend-money"><i class="dotc spend"></i>지출</span>
        <span class="legend-money"><i class="dotc saving"></i>저축</span>
        <span class="legend-money"><i class="dotc plan"></i>예정</span>
        <span class="legend-money"><i class="dotc carry"></i>잔액</span>
      </div>
    </div>
    <div class="calx-side">
      ${calxDayPanel()}
      <section class="sec">
        <div class="sec-head">
          <h3><span class="em">📋</span>${m + 1}월 전체 일정</h3>
          <span class="sec-count">${agenda.length}일 · ${items}건</span>
        </div>
        <div class="calx-agenda" id="calxAgenda">${calxAgendaHtml(y, m)}</div>
      </section>
    </div>
  </div>`;
}
