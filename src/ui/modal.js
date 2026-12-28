/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/modal.js
   모달 프레임워크 · prompt 카드 · toast
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, esc, fmtDateKo } from '../lib/helpers.js?v=60';
import { syncDateShells } from '../lib/html.js?v=60';
import { ui } from '../state/uiState.js?v=60';
import { expenseCatOptions } from '../domain/categories.js?v=60';
import { catPickerHtml } from './categorySheet.js?v=60';
import { renderStudyModal } from './study.js?v=60';
import { renderFinanceModal } from './finance.js?v=60';
import { renderInvestModal } from './invest.js?v=60';
import { FIN_DETAIL, renderFinanceDetailModal } from './financeDetailModal.js?v=60';
import { renderWishModal } from './wishlist.js?v=60';
import { renderMemoModal } from './memo.js?v=60';
import { renderDayModal } from './dayModal.js?v=60';
import { renderSettingsModal } from './settings.js?v=60';
import { renderCalendarModal } from './calendarModal.js?v=60';
import { renderWeatherModal } from './weatherModal.js?v=60';
import { renderFinalGoalModal } from './finalGoal.js?v=60';

/* ───────────── modal framework ───────────── */
export const MODALS = {
  calendar: { title: '🗓 캘린더 · 전체 일정', render: renderCalendarModal },
  study: { title: '📖 STUDY', render: renderStudyModal },
  finance: { title: '🪙 가계부', render: renderFinanceModal },
  invest: { title: '📈 투자', render: renderInvestModal },
  finalgoal: { title: '🎯 최종재무목표', render: renderFinalGoalModal },
  'fin-detail': { title: '재무 상세', render: renderFinanceDetailModal },
  wishlist: { title: '🎀 Wishlist', render: renderWishModal },
  memo: { title: '🕯️ 메모', render: renderMemoModal },
  settings: { title: '🎨 꾸미기 설정', render: renderSettingsModal },
  day: { title: '', render: renderDayModal },
  weather: { title: '🌤️ 날씨 · 10일 예보', render: renderWeatherModal },
};

export function openModal(type, arg) {
  ui.openModalType = type; ui.openModalArg = arg || null;
  const box = $('#modalBox');
  if (box) box.classList.toggle('wide', type === 'calendar');
  $('#modalRoot').hidden = false;
  document.body.style.overflow = 'hidden';
  renderModal();
  $('#modalBox').scrollTop = 0;
  const body = $('#modalBody'); if (body) body.scrollTop = 0;
}
export function closeModal() {
  const back = ui.calxReturn; ui.calxReturn = false;
  const backFin = ui.finDetailReturn; ui.finDetailReturn = false;
  ui.openModalType = null; ui.openModalArg = null;
  $('#modalRoot').hidden = true;
  document.body.style.overflow = '';
  if (back) openModal('calendar');
  else if (backFin) openModal('finance');
}
export function renderModal() {
  if (!ui.openModalType) return;
  const cfg = MODALS[ui.openModalType];
  if (!cfg) return;
  if (ui.openModalType === 'day') $('#modalTitle').textContent = `🗓 ${fmtDateKo(ui.openModalArg)}`;
  else if (ui.openModalType === 'fin-detail') {
    const meta = FIN_DETAIL[ui.openModalArg] || FIN_DETAIL.spend;
    $('#modalTitle').textContent = `${meta.em} ${meta.short} 상세`;
  }
  else $('#modalTitle').textContent = cfg.title;
  const body = $('#modalBody');
  const scroll = body.scrollTop;
  body.innerHTML = cfg.render(ui.openModalArg);
  syncDateShells(body);
  body.scrollTop = scroll;
}

export function askPrompt(opts) {
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.className = 'prompt';
    const control = f => {
      const attrs = `name="${esc(f.key)}" ${f.inputmode ? `inputmode="${esc(f.inputmode)}"` : ''}`;
      if (f.type === 'category') return catPickerHtml(f.key, f.options || expenseCatOptions(), f.value, f.kind || 'expense');
      if (f.type === 'select') return `<select class="in" ${attrs}>${(f.options || []).map(o => {
        /* '{value, label}' 로 넘기면 저장값과 보이는 이름을 따로 둘 수 있다 (예: 재무목표 id ↔ 이름) */
        const val = o && typeof o === 'object' ? String(o.value == null ? '' : o.value) : String(o == null ? '' : o);
        const label = o && typeof o === 'object' ? (o.label == null ? val : o.label) : val;
        return `<option value="${esc(val)}" ${val === String(f.value == null ? '' : f.value) ? 'selected' : ''}>${esc(label)}</option>`;
      }).join('')}</select>`;
      if (f.type === 'date') return `<span class="date-shell is-empty" data-ph="날짜 선택"><input class="in" type="date" ${attrs} value="${esc(f.value == null ? '' : f.value)}"></span>`;
      if (f.type === 'textarea') return `<textarea class="in" ${attrs} rows="${Number(f.rows) || 3}" placeholder="${esc(f.placeholder || '')}" maxlength="${Number(f.maxlength) || 2000}">${esc(f.value == null ? '' : f.value)}</textarea>`;
      return `<input class="in" ${attrs} type="${esc(f.type || 'text')}" value="${esc(f.value == null ? '' : f.value)}" placeholder="${esc(f.placeholder || '')}">`;
    };
    /* 날짜·소태그·본문은 폭을 다 잡고, 나머지는 두 칸 그리드에 놓는다 */
    const fieldHtml = f => {
      const wide = f.full || f.type === 'date' || f.type === 'textarea';
      const cls = `pf${f.type === 'date' ? ' date' : ''}${wide ? ' full' : ''}`;
      const hid = f.hidden ? ' hidden' : '';
      /* 카테고리 타일은 단추를 품으므로 label 대신 div로 감싼다 (label 클릭이 숨은 select를 건드리지 않도록) */
      if (f.type === 'category') return `<div class="${cls}"${hid}><span>${esc(f.label || '')}</span>${control(f)}</div>`;
      return `<label class="${cls}"${hid}>
        <span>${esc(f.label || '')}</span>
        ${control(f)}
      </label>`;
    };
    wrap.innerHTML = `<div class="prompt-box">
      <h4>${esc(opts.title || '')}</h4>
      ${opts.message ? `<p>${esc(opts.message)}</p>` : ''}
      <div class="pf-grid">${(opts.fields || []).map(fieldHtml).join('')}</div>
      <div class="row">
        <button class="btn flat" data-x="cancel">취소</button>
        <button class="btn primary" data-x="ok">${esc(opts.confirmText || '확인')}</button>
      </div>
    </div>`;
    document.body.appendChild(wrap);
    syncDateShells(wrap);
    const done = val => { wrap.remove(); resolve(val); };
    wrap.addEventListener('click', ev => {
      if (ev.target === wrap) return done(null);
      const b = ev.target.closest('[data-x]');
      if (!b) return;
      if (b.dataset.x === 'cancel') return done(null);
      const out = {};
      (opts.fields || []).forEach(f => { const el = wrap.querySelector(`[name="${f.key}"]`); out[f.key] = el ? el.value : ''; });
      done(out);
    });
    /* 다른 칸 값에 따라 목록·안내가 바뀔 때 (예: 지출/수입 → 카테고리) */
    wrap.addEventListener('change', ev => {
      const el = ev.target.closest && ev.target.closest('[name]');
      if (!el || !opts.onChange) return;
      opts.onChange(el.name, el.value, wrap);
    });
    wrap.addEventListener('keydown', ev => {
      if (ev.key !== 'Enter') return;
      /* 여러 줄 본문에서는 Enter가 줄바꿈이어야 한다 */
      if (ev.target && ev.target.tagName === 'TEXTAREA' && !ev.ctrlKey && !ev.metaKey) return;
      const ok = wrap.querySelector('[data-x="ok"]'); if (ok) ok.click();
    });
    /* 날짜 칸이 먼저 있어도 자동으로 달력이 열리지 않게 날짜가 아닌 칸을 먼저 잡는다 */
    const first = wrap.querySelector('input:not([type="date"]),select,textarea') || wrap.querySelector('input');
    if (first) setTimeout(() => first.focus(), 60);
  });
}

/* ───────────── toast ───────────── */
export let toastTimer = null;
export function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
}
