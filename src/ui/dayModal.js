/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/dayModal.js
   날짜 상세 모달
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, esc, won } from '../lib/helpers.js?v=61';
import { F_CELL, F_OPT } from '../lib/html.js?v=61';
import { amtOf, entriesOn, goalUsed, goalUsedName, goalUsedOn, incomeOn, isIncome, isSaving, moneyPillCls, moneySign, plannedOn, savedOn, spentOn } from '../domain/finance.js?v=61';
import { carryoverOn } from '../domain/carryover.js?v=61';
import { eventsOn, examsOn } from '../domain/calendar.js?v=61';
import { moneyFormHtml } from './finance.js?v=61';
import { EVENT_CAT_DEFAULT, EVENT_CAT_LABEL, EVENT_CATS } from '../config/constants.js?v=61';

/* ───────────── day modal ───────────── */
export const CATS = EVENT_CATS;
export const CAT_LABEL = EVENT_CAT_LABEL;

export function renderDayModal(dateStr) {
  const ds = dateStr;
  const exms = examsOn(ds);
  const evs = eventsOn(ds);
  const exps = entriesOn(ds);
  const plans = plannedOn(ds);
  const carry = carryoverOn(ds);
  return `
    <section class="sec">
      <div class="sec-head"><h3><span class="em">📌</span>일정</h3><span class="sec-count">${evs.length + exms.length}</span></div>
      ${evs.length || exms.length ? `<div class="row-list">
        ${exms.map(x => `<div class="drow"><span class="tag ${esc(x.type)}">${esc(x.type)}</span><span class="grow"><b>${esc(x.name)}</b>${x.memo ? ` <span class="muted">${esc(x.memo)}</span>` : ''}</span></div>`).join('')}
        ${evs.map(e => `<div class="drow">
          <span class="tag ${esc(e.category || EVENT_CAT_DEFAULT)}">${esc(CAT_LABEL[e.category] || '일정')}</span>
          <span class="grow">${e.start ? `<b>${esc(e.start)}</b> ` : ''}${esc(e.title)}${e.repeat === 'weekly' ? ' <span class="muted">(매주)</span>' : ''}</span>
          <button class="icon-x" data-act="event-del" data-id="${e.id}">✕</button>
        </div>`).join('')}
      </div>` : '<div class="empty">이 날은 비어 있어요 · 아래에서 일정을 추가할 수 있어요</div>'}
      <form class="add-form" data-form="event" data-date="${ds}">
        ${F_CELL('일정 이름', '<input class="in" name="title" placeholder="예: 치과 예약" maxlength="60" required>', 'full')}
        ${F_CELL(`시간 ${F_OPT}`, '<input class="in time" type="time" name="start">')}
        ${F_CELL('구분', `<select class="in" name="category">${CATS.map(c => `<option value="${c}">${CAT_LABEL[c]}</option>`).join('')}</select>`, 'w2')}
        <button class="btn primary" type="submit">추가</button>
      </form>
    </section>

    <section class="sec">
      <div class="sec-head"><h3><span class="em">🪙</span>수입 · 지출 · 저축</h3><span class="sec-count">${[`수입 ₩${won(incomeOn(ds))}`, `지출 ₩${won(spentOn(ds))}`, goalUsedOn(ds) ? `모은 돈 ₩${won(goalUsedOn(ds))}` : '', carry ? `잔액 ${carry > 0 ? '＋' : '−'}₩${won(Math.abs(carry))}` : '', savedOn(ds) ? `저축 ₩${won(savedOn(ds))}` : ''].filter(Boolean).join(' · ')}</span></div>
      ${carry ? `<div class="row-list"><div class="drow" style="border-style:dashed">
        <span class="tag carry">잔액</span>
        <span class="grow">지난달 잔액 이월 <span class="muted">자동 계산</span></span>
        <span class="dday-pill ${carry > 0 ? 'income' : 'out'}">${carry > 0 ? '＋' : '−'}₩${won(Math.abs(carry))}</span>
      </div></div>` : ''}
      ${exps.length ? `<div class="row-list">${exps.map(e => `
        <div class="drow">
          ${isIncome(e) ? '<span class="tag income">수입</span>' : isSaving(e) ? '<span class="tag saving">저축</span>' : ''}
          <span class="grow">${esc(e.title)} <span class="muted">${esc(e.cat || '기타')}${e.memo ? ' · ' + esc(e.memo) : ''}</span>${goalUsed(e) ? `<span class="gu-tag">🏦 ${esc(goalUsedName(e))}에서 사용</span>` : ''}</span>
          <span class="dday-pill ${moneyPillCls(e)}">${moneySign(e)}₩${won(amtOf(e))}</span>
          <button class="icon-x" data-act="exp-edit" data-id="${e.id}" title="수정">✏️</button>
          <button class="icon-x" data-act="exp-del" data-id="${e.id}" title="삭제">✕</button>
        </div>`).join('')}</div>` : '<div class="empty">아직 기록이 없어요</div>'}
      ${plans.length ? `<div class="row-list">${plans.map(p => `
        <div class="drow" style="border-style:dashed">
          <span class="grow">${esc(p.name)} <span class="muted">${esc(p.kind)}</span>${p.memo ? `<span class="cat-memo">💳 ${esc(p.memo)}</span>` : ''}</span>
          <span class="dday-pill plan">−₩${won(p.amount)}</span>
        </div>`).join('')}</div>` : ''}
      ${moneyFormHtml(ds)}
    </section>`;
}
