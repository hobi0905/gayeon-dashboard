/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/study.js
   STUDY 모달
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, daysBetween, esc, fmtDateShort, todayISO } from '../lib/helpers.js';
import { F_CELL, F_DATE, F_OPT } from '../lib/html.js';
import { state } from '../state/store.js';
import { ddayLabel } from '../domain/dday.js';
import { goalRowsHtml, sortGoals } from './home.js';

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

export function renderStudyModal() {
  const exams = [...state.study.exams].sort((a, b) => a.date.localeCompare(b.date));
  return `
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
