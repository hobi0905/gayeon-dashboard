/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/finance.js
   가계부 모달
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, esc, fmtDateKo, todayISO, won } from '../lib/helpers.js?v=61';
import { F_CELL, F_OPT } from '../lib/html.js?v=61';
import { themeOf } from '../config/constants.js?v=61';
import { ui } from '../state/uiState.js?v=61';
import { state } from '../state/store.js?v=61';
import { categoryColor, categoryIcon, expenseCatOptions } from '../domain/categories.js?v=61';
import { amtOf, entriesOn, financeCalendar, financeStats, goalUsed, goalUsedName, goalUsedOn, incomeOn, isIncome, isSaving, moneyPillCls, moneySign, plannedOn, plannedSum, savedOn, spentOn } from '../domain/finance.js?v=61';
import { subCycleLabel, subStartLabel } from '../domain/subs.js?v=61';
import { carryoverOn, finCarryOn } from '../domain/carryover.js?v=61';
import { catPickerHtml } from './categorySheet.js?v=61';
import { chartParts, financeMonthItems } from './financeDetailModal.js?v=61';

export function moneyFormHtml(dateStr) {
  /* 모은 돈 사용 — 재무목표가 있을 때만, 종류가 '지출'일 때만 보인다(수입·저축으로 바뀌면 숨김) */
  /* 종료(보관)한 목표는 새 '모은 돈 사용' 지출 고르기에서 뺀다 */
  const goals = (state.finance.goals || []).filter(g => g && g.name && !g.archivedAt);
  const goalField = goals.length
    ? F_CELL(`모은 돈 사용 ${F_OPT}`, `<select class="in goal-from" name="fromGoalId" aria-label="모은 돈 사용">
        <option value="">안 함 (일반 지출)</option>
        ${goals.map(g => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}
      </select>`, 'w2 goal-use-fld')
    : '';
  return `<form class="add-form money-form" data-form="expense" data-date="${dateStr}">
      ${F_CELL('내역', '<input class="in" name="title" placeholder="예: 점심 김밥" maxlength="50" autocomplete="off" required>', 'w2')}
      ${F_CELL('금액', '<input class="in num" name="amount" inputmode="numeric" placeholder="0" required>')}
      ${F_CELL('종류', `<select class="in money-type" name="type" aria-label="종류"><option value="expense">지출</option><option value="income">수입</option><option value="saving">저축</option></select>`)}
      <div class="fld cat-fld w2"><span>카테고리</span>${catPickerHtml('cat', expenseCatOptions(), '식비', 'expense')}</div>
      ${goalField}
      <button class="btn primary" type="submit">추가</button>
    </form>`;
}

/* ───────────── finance modal ───────────── */
/* 정기구독 결제일 선택지 */
export const monthOptions = (sel) => Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${Number(sel) === i + 1 ? 'selected' : ''}>${i + 1}월</option>`).join('');
export const dayOptions = (sel) => Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${Number(sel) === i + 1 ? 'selected' : ''}>${i + 1}일</option>`).join('');

export function finDayPanel() {
  const ds = ui.finSel || todayISO();
  const entries = entriesOn(ds).sort((a, b) => (a.id > b.id ? 1 : -1));
  const plans = plannedOn(ds);
  const inc = incomeOn(ds), spent = spentOn(ds), saved = savedOn(ds), carry = finCarryOn(ds);
  const goalSpent = goalUsedOn(ds);
  const rawCarry = carryoverOn(ds);
  const head = [`수입 ₩${won(inc)}`, `지출 ₩${won(spent)}`];
  if (goalSpent) head.push(`모은 돈 −₩${won(goalSpent)}`);
  if (saved) head.push(`저축 ↗₩${won(saved)}`);
  if (plans.length) head.push(`예정 −₩${won(plannedSum(ds))}`);
  if (carry) head.unshift(`잔액 ${carry > 0 ? '＋' : '−'}₩${won(Math.abs(carry))}`);
  if (!carry && rawCarry) head.unshift(`전달 잔액 ${rawCarry > 0 ? '＋' : '−'}₩${won(Math.abs(rawCarry))} 제외`);
  return `<div class="sec-card">
    <div class="sec-head" style="margin:0">
      <h3><span class="em">🧾</span>${fmtDateKo(ds)}</h3>
      <span class="sec-note">${head.join(' · ')}</span>
    </div>
    ${carry ? `<div class="row-list"><div class="drow" style="border-style:dashed">
      <span class="tag carry">잔액</span>
      <span class="grow">지난달 잔액 이월 <span class="muted">자동 계산 · 저장 안 됨</span></span>
      <span class="dday-pill ${carry > 0 ? 'income' : 'out'}">${carry > 0 ? '＋' : '−'}₩${won(Math.abs(carry))}</span>
    </div></div>` : ''}
    ${entries.length ? `<div class="row-list">${entries.map(e => `
      <div class="drow">
        ${isIncome(e) ? '<span class="tag income">수입</span>' : isSaving(e) ? '<span class="tag saving">저축</span>' : ''}
        <span class="grow">${esc(e.title)} <span class="muted">${esc(e.cat || '기타')}${e.memo ? ' · ' + esc(e.memo) : ''}</span>${goalUsed(e) ? `<span class="gu-tag">🏦 ${esc(goalUsedName(e))}에서 사용</span>` : ''}</span>
        <span class="dday-pill ${moneyPillCls(e)}">${moneySign(e)}₩${won(amtOf(e))}</span>
        <button class="icon-x" data-act="exp-edit" data-id="${e.id}" title="수정">✏️</button>
        <button class="icon-x" data-act="exp-del" data-id="${e.id}" title="삭제">✕</button>
      </div>`).join('')}</div>` : (carry ? '' : '<div class="empty">이 날 쓴 내역이 없어요</div>')}
    ${plans.length ? `<div class="row-list">${plans.map(p => `
      <div class="drow" style="border-style:dashed">
        <span class="grow">${esc(p.name)} <span class="muted">${esc(p.kind)}</span>${p.memo ? `<span class="cat-memo">💳 ${esc(p.memo)}</span>` : ''}</span>
        <span class="dday-pill plan">−₩${won(p.amount)}</span>
      </div>`).join('')}</div>` : ''}
    ${moneyFormHtml(ds)}
  </div>`;
}

/* 이번 달 수입 카드 바로 밑 — 전달 잔액(지난달 이월) 포함/제외 토글 */
export function carryToggleHtml(st) {
  const on = !!st.carryShown;
  const raw = Number(st.carryRaw) || 0;
  const note = on
    ? (raw ? `지난달 이월 ${raw > 0 ? '＋' : '−'}₩${won(Math.abs(raw))} 포함` : '이월된 잔액 없음 · 이번 달 수입 그대로')
    : '이번 달 순수 금액만 보는 중';
  return `<button class="carry-bar ${on ? 'on' : ''}" data-act="carry-toggle" role="switch" aria-checked="${on}" title="전달 잔액(지난달 이월) 포함 여부">
    <span class="carry-main">
      <span class="carry-k"><span class="carry-em">💼</span>전달 잔액 <b class="carry-flag">${on ? 'ON' : 'OFF'}</b></span>
      <span class="carry-note">${note}</span>
    </span>
    <span class="switch ${on ? 'on' : ''}" aria-hidden="true"></span>
  </button>`;
}

export function renderFinanceModal() {
  const st = financeStats();
  const subs = state.finance.subs;
  const monthlySubs = subs.filter(s => s.active && s.cycle !== 'yearly').reduce((a, s) => a + (Number(s.amount) || 0), 0);
  const yearlySubs = subs.filter(s => s.active && s.cycle === 'yearly').reduce((a, s) => a + (Number(s.amount) || 0), 0);
  /* 저축 카드에는 이번 달 가장 많이 넣은 저축·투자 항목을 한 줄로 */
  const savingTop = chartParts(financeMonthItems('saving')).rows[0];
  const savingSub = savingTop ? `<div class="stat-sub">${esc(savingTop.cat)}</div>` : '';
  return `
    <div class="stat-row money">
      <button class="stat income stat-btn" data-act="fin-detail" data-kind="income" title="이번 달 수입 상세 · 카테고리 비율">
        <div class="k">이번 달 수입<span class="stat-go">상세 ›</span></div><div class="v">${st.income < 0 ? '−' : '＋'}₩${won(Math.abs(st.income))}</div>
        ${st.carryShown && st.carry
        ? `<div class="stat-sub">전달 잔액 ${st.carry > 0 ? '＋' : '−'}₩${won(Math.abs(st.carry))} 포함</div>`
        : (!st.carryShown ? `<div class="stat-sub">전달 잔액 제외</div>` : '')}
      </button>
      <button class="stat spend stat-btn" data-act="fin-detail" data-kind="spend" title="이번 달 지출 상세 · 정기구독·구매예정·대출 포함">
        <div class="k">이번 달 지출<span class="stat-go">상세 ›</span></div><div class="v">−₩${won(st.spendTotal)}</div>
        ${st.planned || st.goalUsed ? `<div class="stat-sub">${[
          st.planned ? (st.loan && st.planned > st.loan ? `예정 ${won(st.planned - st.loan)} · 대출 ${won(st.loan)} 포함` : st.loan ? `대출 ${won(st.loan)} 포함` : `예정 ${won(st.planned)} 포함`) : '',
          st.goalUsed ? `모은 돈 ${won(st.goalUsed)} 별도` : '',
        ].filter(Boolean).join(' · ')}</div>` : ''}
      </button>
      <button class="stat saving stat-btn" data-act="fin-detail" data-kind="saving" title="이번 달 저축·투자 상세 · 카테고리 비율">
        <div class="k">저축<span class="stat-go">상세 ›</span></div><div class="v">↗₩${won(st.saved)}</div>
        ${savingSub}
      </button>
      <div class="stat balance ${st.balance < 0 ? 'neg' : ''}"><div class="k">수입 - 지출 - 투자</div><div class="v">${st.balance < 0 ? '−' : ''}₩${won(Math.abs(st.balance))}</div></div>
    </div>
    ${carryToggleHtml(st)}
    <div class="fin-subs-line">🔁 활성 구독 ₩${won(monthlySubs)}<small> /월</small>${yearlySubs ? ` · 연 ₩${won(yearlySubs)}` : ''}</div>

    <section class="sec">
      <div class="sec-head">
        <h3><span class="em">🗓</span>가계부 캘린더</h3>
        <div class="cal-nav" style="margin-left:auto">
          <button class="mini-btn" data-act="fin-prev">‹</button>
          <button class="mini-btn wide" data-act="fin-today">이번 달</button>
          <button class="mini-btn" data-act="fin-next">›</button>
        </div>
      </div>
      <div class="sec-card">
        <div class="cal-title" id="finMonthLabel" style="font-size:13px;color:#8ba3b5;font-family:var(--font-num);margin-bottom:2px">
          ${ui.finMonth.getFullYear()}년 ${ui.finMonth.getMonth() + 1}월 · ${themeOf(state) === 'xmas' ? '빨간=지출 · 초록=수입 · 금색=예정 · ↗저축 · ' : '파란=지출 · 초록=수입 · 주황=예정 · ↗저축 · '}${st.carryShown ? '잔액=이월' : '잔액 OFF'}${st.goalUsed ? ' · 🏦=모은 돈 사용' : ''}
        </div>
        ${financeCalendar()}
      </div>
      ${finDayPanel()}
    </section>

    <section class="sec">
      <div class="sec-head"><h3><span class="em">🔁</span>정기구독 관리</h3><span class="sec-count">${subs.filter(s => s.active).length}개 활성</span></div>
      ${subs.length ? `<div class="row-list">${subs.map(s => `
        <div class="drow">
          <button class="switch ${s.active ? 'on' : ''}" data-act="sub-toggle" data-id="${s.id}" aria-label="활성"></button>
          <i class="cat-ico sm" style="background:${categoryColor(s.cat || '정기구독')}" title="${esc(s.cat || '정기구독')}">${categoryIcon(s.cat || '정기구독')}</i>
          <span class="grow"><b>${esc(s.name)}</b> <span class="muted">${esc(subCycleLabel(s))}${s.startDate ? ` · ${subStartLabel(s)}` : ''}</span>${s.memo ? `<span class="cat-memo">💳 ${esc(s.memo)}</span>` : ''}</span>
          <span class="dday-pill">₩${won(s.amount)}${s.cycle === 'yearly' ? '<small> /년</small>' : ''}</span>
          <button class="icon-x" data-act="sub-edit" data-id="${s.id}" title="수정">✏️</button>
          <button class="icon-x" data-act="sub-del" data-id="${s.id}" title="삭제">✕</button>
        </div>`).join('')}</div>` : '<div class="empty">활성 구독은 결제일마다 캘린더에 예정 금액으로 자동 표시돼요</div>'}
      <form class="add-form" data-form="sub">
        ${F_CELL('서비스명', '<input class="in" name="name" placeholder="예: 유튜브 프리미엄" maxlength="40" required>', 'w2')}
        ${F_CELL('금액', '<input class="in num" name="amount" inputmode="numeric" placeholder="0" required>')}
        ${F_CELL('주기', '<select class="in cycle-select" name="cycle"><option value="monthly">매달</option><option value="yearly">매년</option></select>')}
        <div class="fld cat-fld w2"><span>카테고리</span>${catPickerHtml('cat', expenseCatOptions(), '정기구독', 'expense')}</div>
        <label class="fld month"><span>월</span><select class="in sub-month" name="month">${monthOptions(1)}</select></label>
        <label class="fld day"><span>결제일</span><select class="in sub-day" name="day">${dayOptions(1)}</select></label>
        ${F_CELL('결제수단/메모 ' + F_OPT, '<input class="in" name="memo" placeholder="예: 신한 체크, 토스뱅크" maxlength="40" autocomplete="off">', 'full')}
        <button class="btn primary" type="submit">추가</button>
      </form>
      <div class="hint" style="font-size:12px;color:#a2b3c0;line-height:1.6">매달 = 매월 그 날, 매년 = 그 달·그 날. 등록한 날 기준 <b>다음 결제일이 이번 달이면 이번 달부터, 지났으면 다음 달부터</b> 표시되고, 31일처럼 없는 날은 그 달 말일로 맞춰요.</div>
    </section>`;
}
