/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/memo.js
   메모 모달 — 한줄일기 · 습관 · 노트
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, WEEK_KO, esc, fmtDateKo, isoOf, parseISO, todayISO } from '../lib/helpers.js?v=60';
import { F_CELL, F_OPT } from '../lib/html.js?v=60';
import { state } from '../state/store.js?v=60';

/* ───────────── memo modal ───────────── */
export const MOODS = ['🤍', '🥰', '🙂', '😐', '🥲', '😴', '🔥'];

export function weekDates(base = new Date()) {
  const d = new Date(base); const dow = d.getDay();
  const monday = new Date(d); monday.setDate(d.getDate() - ((dow + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => { const x = new Date(monday); x.setDate(monday.getDate() + i); return isoOf(x); });
}

export function renderMemoModal() {
  const today = todayISO();
  const todayEntry = state.memo.diary.find(d => d.date === today);
  const diary = [...state.memo.diary].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  const habits = state.memo.habits;
  const week = weekDates();
  const notes = [...state.memo.notes].sort((a, b) => (b.updated || 0) - (a.updated || 0));
  return `
    <section class="sec">
      <div class="sec-head"><h3><span class="em">🌤</span>한줄일기</h3><span class="sec-count">${state.memo.diary.length}일</span></div>
      <div class="sec-card">
        <div class="mood-row">
          ${MOODS.map(m => `<button class="mood-btn ${todayEntry && todayEntry.mood === m ? 'on' : ''}" data-act="mood" data-mood="${m}">${m}</button>`).join('')}
        </div>
        <form class="add-form inline" data-form="diary">
          <input class="in grow" name="text" maxlength="140" placeholder="오늘 한 줄 (${fmtDateKo(today)})" value="${todayEntry ? esc(todayEntry.text) : ''}" autocomplete="off">
          <button class="btn primary" type="submit">${todayEntry ? '수정' : '저장'}</button>
        </form>
      </div>
      ${diary.length ? `<div class="row-list">${diary.map(d => `
        <div class="diary-row">
          <span class="sq">${esc(d.mood || '🤍')}</span>
          <span class="grow"><span class="dt">${fmtDateKo(d.date)}</span><br><span class="tx">${esc(d.text)}</span></span>
          <button class="icon-x" data-act="diary-edit" data-id="${d.id}" title="수정">✏️</button>
          <button class="icon-x" data-act="diary-del" data-id="${d.id}" title="삭제">✕</button>
        </div>`).join('')}</div>` : '<div class="empty">오늘의 기분을 이모지로 남겨보세요</div>'}
    </section>

    <section class="sec">
      <div class="sec-head"><h3><span class="em">🌱</span>습관 · 루틴</h3><span class="sec-count">이번 주</span></div>
      <div class="sec-card">
        ${habits.length ? `<div class="habit-grid">
          <span></span>${week.map(d => `<span class="hd">${WEEK_KO[parseISO(d).getDay()]}</span>`).join('')}
          ${habits.map(h => `<span class="hn" title="${esc(h.name)}"><span>${esc(h.name)}</span><button class="icon-x he" data-act="habit-edit" data-id="${h.id}" aria-label="습관 수정">✏️</button><button class="icon-x hx" data-act="habit-del" data-id="${h.id}" aria-label="습관 삭제">✕</button></span>${week.map(d => {
            const on = !!(h.log && h.log[d]);
            const future = d > today;
            return `<button class="h-cell ${on ? 'on' : ''} ${d === today ? 'today' : ''} ${future ? 'future' : ''}" data-act="habit-toggle" data-id="${h.id}" data-date="${d}">${on ? '✓' : ''}</button>`;
          }).join('')}`).join('')}
        </div>` : '<div class="empty">지키고 싶은 루틴을 추가하고 매일 체크해보세요</div>'}
        <form class="add-form inline" data-form="habit">
          <input class="in grow" name="name" maxlength="30" placeholder="예: 물 2L 마시기" autocomplete="off">
          <button class="btn primary" type="submit">추가</button>
        </form>
      </div>
    </section>

    <section class="sec">
      <div class="sec-head"><h3><span class="em">📝</span>메모</h3><span class="sec-count">${notes.length}</span></div>
      ${notes.length ? notes.map(n => `
        <div class="note-card">
          <h4>${esc(n.title || '제목 없음')}</h4>
          ${(n.tags && n.tags.length) ? `<div class="ntags">${n.tags.map(t => `<span class="ntag">#${esc(t)}</span>`).join('')}</div>` : ''}
          <p>${esc(n.body)}</p>
          <div class="nfoot">
            <span>${n.updated ? new Date(n.updated).toLocaleDateString('ko-KR') : ''}</span>
            <button class="icon-x" data-act="note-edit" data-id="${n.id}">✏️</button>
            <button class="icon-x" data-act="note-del" data-id="${n.id}">✕</button>
          </div>
        </div>`).join('') : '<div class="empty">자유롭게 적는 메모 카드가 여기 쌓여요</div>'}
      <form class="add-form" data-form="note">
        ${F_CELL('제목', '<input class="in" name="title" placeholder="예: 12월에 할 일" maxlength="60">', 'full')}
        ${F_CELL(`태그 ${F_OPT}`, '<input class="in" name="tags" placeholder="쉼표로 구분 · 예: 12월, 할일" maxlength="60">', 'full')}
        ${F_CELL('내용', '<textarea class="in" name="body" rows="3" placeholder="자유롭게 적어두세요" maxlength="2000"></textarea>', 'full')}
        <button class="btn primary" type="submit">추가</button>
      </form>
    </section>`;
}
