/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/study.js
   STUDY 모달 — 캘린더·일별 목표 · 이달/이주/오늘 목표 · 시험·지원
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { WEEK_KO, daysBetween, esc, fmtDateKo, fmtDateShort, isoOf, parseISO, pad2, todayISO } from '../lib/helpers.js?v=61';
import { F_CELL, F_DATE, F_OPT } from '../lib/html.js?v=61';
import { ui } from '../state/uiState.js?v=61';
import { state } from '../state/store.js?v=61';
import { examsOn, monthCells } from '../domain/calendar.js?v=61';
import { ddayLabel } from '../domain/dday.js?v=61';
import { goalRowsHtml, sortGoals } from './home.js?v=61';

/* ───────────── STUDY modal ───────────── */
/* 시험·지원 구분 — 추가·수정·D-DAY·캘린더 모두 이 목록을 쓴다 */
export const EXAM_TYPES = ['시험', '지원', '면접', '발표'];
export const GOAL_META = {
  month: { label: '이달의 목표', em: '🌙', ph: '이번 달에 꼭 해내고 싶은 것' },
  week: { label: '이주의 목표', em: '🌿', ph: '이번 주 안에 끝낼 것' },
  today: { label: '오늘의 목표', em: '☀️', ph: '오늘 하루의 작은 목표' },
};

export function goalSection(scope) {
  const meta = GOAL_META[scope];
  const items = sortGoals(state.study[scope] || []);
  const done = items.filter(i => i.done).length;
  const pct = items.length ? Math.round(done / items.length * 100) : 0;
  return `<section class="sec">
    <div class="sec-head">
      <h3><span class="em">${meta.em}</span>${meta.label}</h3>
      <span class="sec-count">${done}/${items.length}</span>
    </div>
    <div class="progress"><i style="width:${pct}%"></i></div>
    ${items.length ? `<div class="check-list">${goalRowsHtml(scope)}</div>` : `<div class="empty">아직 비어 있어요 · 작게 하나 적어볼까요?</div>`}
    <form class="add-form inline" data-form="goal" data-scope="${scope}">
      <input class="in grow" name="text" maxlength="80" placeholder="${meta.ph}" autocomplete="off">
      <button class="btn primary" type="submit">추가</button>
    </form>
  </section>`;
}

/* ───────────── 📅 STUDY 캘린더 · 일별 목표 ───────────── */
/* state.study.daily = { '2026-12-13': { title, items: [{ id, text, done }] } } */
export const studyDayOf = ds => ((state.study.daily || {})[ds] || null);

/* 그날의 체크 현황 — 캘린더 칸·진행률 바·개수 표시가 같은 숫자를 쓴다 */
export function studyProgress(day) {
  const items = day && Array.isArray(day.items) ? day.items : [];
  const done = items.filter(i => i.done).length;
  return { done, total: items.length, pct: items.length ? Math.round(done / items.length * 100) : 0 };
}

/* 목표를 처음 적는 날은 빈 칸을 만들어 준다 */
export function ensureStudyDay(ds) {
  if (!state.study.daily) state.study.daily = {};
  const day = state.study.daily[ds] || (state.study.daily[ds] = { title: '', items: [] });
  if (!Array.isArray(day.items)) day.items = [];
  return day;
}

/* 한 달 합계 — 머리말의 '7일 · 0/14' */
export function studyMonthStats(y, m) {
  const prefix = `${y}-${pad2(m + 1)}-`;
  let days = 0, done = 0, total = 0;
  Object.keys(state.study.daily || {}).forEach(ds => {
    if (!ds.startsWith(prefix)) return;
    const day = studyDayOf(ds);
    const p = studyProgress(day);
    if (!p.total && !String(day.title || '').trim()) return;
    days++;
    done += p.done;
    total += p.total;
  });
  return { days, done, total };
}

function studyCellHtml(d) {
  if (!d) return '<div class="stud-cell out"></div>';
  const ds = isoOf(d);
  const day = studyDayOf(ds);
  const p = studyProgress(day);
  const exams = examsOn(ds);
  const dow = d.getDay();
  const cls = ['stud-cell',
    dow === 0 ? 'sun' : '', dow === 6 ? 'sat' : '',
    ds === todayISO() ? 'today' : '',
    ds === ui.studySel ? 'sel' : '',
    p.total ? 'has-goal' : '',
    p.total && p.done === p.total ? 'all-done' : '',
    exams.length ? 'exam-day' : ''].filter(Boolean).join(' ');
  const label = `${fmtDateKo(ds)}${p.total ? ` · ${p.done}/${p.total}` : ''}${exams.length ? ` · ${exams.map(x => x.name).join(', ')}` : ''}`;
  return `<button class="${cls}" data-act="stud-day" data-date="${ds}" aria-label="${esc(label)}">
    <span class="stud-top"><span class="stud-dnum">${d.getDate()}</span>${exams.length ? `<span class="stud-exam" title="${esc(exams.map(x => x.name).join(', '))}">${esc(exams[0].name)}</span>` : ''}</span>
    ${p.total ? `<span class="stud-prog">${p.done === p.total ? '✓ ' : ''}${p.done}/${p.total}</span>` : ''}
  </button>`;
}

function studyDayRowsHtml(ds, items) {
  if (!items.length) return '<div class="empty">아직 할 일이 없어요 · 아래에 하나 적어볼까요?</div>';
  return `<div class="check-list">${items.map(i => `
    <div class="check-row ${i.done ? 'done' : ''}" data-id="${i.id}">
      <button class="chk" data-act="stud-item-toggle" data-date="${ds}" data-id="${i.id}" aria-label="완료">${i.done ? '✓' : ''}</button>
      <span class="txt">${esc(i.text)}</span>
      <button class="icon-x" data-act="stud-item-edit" data-date="${ds}" data-id="${i.id}" title="수정">✏️</button>
      <button class="icon-x" data-act="stud-item-del" data-date="${ds}" data-id="${i.id}" title="삭제">✕</button>
    </div>`).join('')}</div>`;
}

export function studyDayPanelHtml() {
  const ds = ui.studySel;
  if (!ds) return '<div class="sec-card stud-day stud-blank">날짜를 누르면 그날의 목표와 할 일이 여기에 보여요 🩵</div>';
  const day = studyDayOf(ds);
  const title = day ? String(day.title || '').trim() : '';
  const items = (day && day.items) || [];
  const p = studyProgress(day);
  const exams = examsOn(ds);
  const d = parseISO(ds);
  const dow = d.getDay();
  return `<div class="sec-card stud-day${ds === todayISO() ? ' is-today' : ''}">
    <div class="stud-day-head">
      <span class="stud-day-date${dow === 0 ? ' sun' : dow === 6 ? ' sat' : ''}">${fmtDateKo(ds)}</span>
      ${ds === todayISO() ? '<span class="stud-today-pill">오늘</span>' : `<span class="stud-dday-pill">${ddayLabel(ds)}</span>`}
      ${exams.map(x => `<span class="tag ${esc(x.type)}">${esc(x.name)}</span>`).join('')}
    </div>
    <div class="stud-title-row">
      <button class="stud-title${title ? '' : ' is-empty'}" data-act="stud-title-edit" data-date="${ds}" title="목표 수정">
        ${title ? esc(title) : '이 날의 목표를 한 줄로 적어보세요'}
      </button>
      <button class="icon-x" data-act="stud-title-edit" data-date="${ds}" title="목표 수정">✏️</button>
    </div>
    <div class="stud-prog-row">
      <div class="progress"><i style="width:${p.pct}%"></i></div>
      <span class="stud-prog-txt">${p.done}/${p.total}${p.total && p.done === p.total ? ' 완료' : ''}</span>
    </div>
    ${studyDayRowsHtml(ds, items)}
    <form class="add-form inline stud-add" data-form="studitem" data-date="${ds}">
      <input class="in grow" name="text" maxlength="80" placeholder="예: 09:30~10:30 1과목 1~3강 수강" autocomplete="off">
      <button class="btn primary" type="submit">추가</button>
    </form>
  </div>`;
}

export function studyCalendarSection() {
  const y = ui.studyMonth.getFullYear(), m = ui.studyMonth.getMonth();
  const stats = studyMonthStats(y, m);
  return `<section class="sec stud-sec">
    <div class="sec-head">
      <h3><span class="em">📅</span>STUDY 캘린더 &amp; 일별 목표</h3>
      <span class="sec-count">${stats.days}일 · ${stats.done}/${stats.total}</span>
      <div class="stud-nav">
        <button class="mini-btn" data-act="stud-prev" aria-label="이전 달">‹</button>
        <span class="stud-month" id="studMonth">${y}년 ${m + 1}월</span>
        <button class="mini-btn wide" data-act="stud-today">오늘</button>
        <button class="mini-btn" data-act="stud-next" aria-label="다음 달">›</button>
      </div>
    </div>
    <div class="sec-card stud-cal">
      <div class="cal-weekdays stud-weekdays">${WEEK_KO.map(w => `<span>${w}</span>`).join('')}</div>
      <div class="stud-grid" id="studGrid">${monthCells(y, m).map(studyCellHtml).join('')}</div>
      <div class="stud-legend">
        <span><i class="stud-dot"></i>체크한 만큼 채워져요</span>
        <span class="stud-legend-note">컴활 2급 필기 계획이 들어 있어요 · 자유롭게 고치고 지워도 돼요</span>
      </div>
    </div>
    ${studyDayPanelHtml()}
  </section>`;
}

export function renderStudyModal() {
  const exams = [...state.study.exams].sort((a, b) => a.date.localeCompare(b.date));
  return `
    ${studyCalendarSection()}
    ${goalSection('month')}
    ${goalSection('week')}
    ${goalSection('today')}
    <section class="sec">
      <div class="sec-head">
        <h3><span class="em">🎓</span>이번 달 시험·지원</h3>
        <span class="sec-count">${exams.length}개</span>
        <span class="sec-note">여기 추가하면 홈 D-DAY·캘린더에 자동 반영</span>
      </div>
      <div class="sec-card">
        ${exams.length ? `<div class="row-list">${exams.map(x => {
          const d = daysBetween(todayISO(), x.date);
          return `<div class="drow">
            <span class="tag ${esc(x.type)}">${esc(x.type)}</span>
            <span class="grow"><b>${esc(x.name)}</b> <span class="muted">${fmtDateShort(x.date)}${x.memo ? ' · ' + esc(x.memo) : ''}</span></span>
            <span class="dday-pill ${d < 0 ? 'past' : ''}">${ddayLabel(x.date)}</span>
            <button class="icon-x" data-act="exam-edit" data-id="${x.id}" title="수정">✏️</button>
            <button class="icon-x" data-act="exam-del" data-id="${x.id}" title="삭제">✕</button>
          </div>`;
        }).join('')}</div>` : '<div class="empty">아직 등록된 시험이 없어요</div>'}
        <form class="add-form" data-form="exam">
          ${F_CELL('시험·지원 이름', '<input class="in" name="name" placeholder="예: ADsP 시험" maxlength="60" autocomplete="off" required>', 'w2')}
          ${F_DATE('날짜', 'name="date" required')}
          ${F_CELL('구분', `<select class="in" name="type">${EXAM_TYPES.map(t => `<option>${esc(t)}</option>`).join('')}</select>`)}
          ${F_CELL(`메모 ${F_OPT}`, '<input class="in" name="memo" placeholder="예: 14:50 부평상공회의소" maxlength="60">', 'w2')}
          <button class="btn primary" type="submit">추가</button>
        </form>
      </div>
    </section>`;
}
