/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/actions.js
   클릭 액션 위임 · 폼 제출 라우팅
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, $$, clampNum, fmtDateKo, isYM, parseTags, tagText, todayISO, uid, won, ymAdd } from '../lib/helpers.js?v=61';
import { catOptionHtml } from '../lib/html.js?v=61';
import { GOAL_ARCHIVE_LABEL, LOAN_RATE, THEMES, TYPE_LABEL, seedState, themeOf, typeKeyOf } from '../config/constants.js?v=61';
import { ui } from '../state/uiState.js?v=61';
import { LS_KEY, commit, setState, state } from '../state/store.js?v=61';
import { catOptionsFor, expenseCatOptions } from '../domain/categories.js?v=61';
import { amtOf, goalById, goalCatOf, goalSavedTotal, goalSavingEntries, goalUsedEntries, goalUsedSum, isIncome, isSaving } from '../domain/finance.js?v=61';
import { nextSubDate, subStartLabel } from '../domain/subs.js?v=61';
import { loanMonths } from '../domain/loans.js?v=61';
import { carryShown, setCarryShown } from '../domain/carryover.js?v=61';
import { applyRemote, cloudPull, cloudPush, setSync, started, subscribeRealtime } from '../services/sync.js?v=61';
import { openWeather, wxRefresh } from '../services/weather.js?v=61';
import { applyImgAdjust, clearImgAdjust, saveImgAdjust, setImgAdjust } from '../services/images.js?v=61';
import { askPrompt, closeModal, openModal, renderModal, toast } from './modal.js?v=61';
import { openCatSheet, syncCatPicker } from './categorySheet.js?v=61';
import { renderCalendar, switchTheme, themeCover } from './home.js?v=61';
import { EXAM_TYPES, GOAL_META, ensureStudyDay, studyDayOf } from './study.js?v=61';
import { MOODS } from './memo.js?v=61';
import { openCalendarModal } from './calendarModal.js?v=61';

/* ───────────── forms ───────────── */
/* form.name 같은 이름 충돌을 피하려고 항상 name 속성으로 직접 찾는다 */
export const F = (form, name) => form.querySelector(`[name="${name}"]`);
export const fv = (form, name) => { const el = F(form, name); return el ? String(el.value || '').trim() : ''; };

export const FORMS = {
  goal(form) {
    const scope = form.dataset.scope;
    const text = fv(form, 'text'); if (!text) return;
    state.study[scope].push({ id: uid(), text, done: false });
    form.reset(); commit();
  },
  /* STUDY 캘린더 — 그날의 할 일 추가 */
  studitem(form) {
    const ds = form.dataset.date;
    const text = fv(form, 'text'); if (!ds || !text) return;
    ensureStudyDay(ds).items.push({ id: uid(), text, done: false });
    form.reset(); commit();
  },
  exam(form) {
    const name = fv(form, 'name'), date = fv(form, 'date'), type = fv(form, 'type') || '시험', memo = fv(form, 'memo');
    if (!name || !date) return toast('이름과 날짜를 채워주세요');
    state.study.exams.push({ id: uid(), name, date, type, memo });
    commit(); toast('시험·지원 일정을 추가했어요 · D-DAY에 반영됐어요');
  },
  expense(form) {
    const title = fv(form, 'title'); const amount = clampNum(fv(form, 'amount'));
    if (!title || !amount) return toast('내역과 금액을 채워주세요');
    const sel = fv(form, 'type');
    const type = sel === 'income' ? 'income' : sel === 'saving' ? 'saving' : 'expense';
    const cats = catOptionsFor(type);
    let cat = fv(form, 'cat');
    if (!cats.includes(cat)) cat = type === 'saving' ? (cats[0] || '기타') : '기타';
    const entry = { id: uid(), date: form.dataset.date, title, amount: Math.abs(amount), cat, type, memo: '' };
    /* '모은 돈 사용'은 종류가 지출일 때만, 실제 재무목표 id일 때만 붙인다 */
    if (type === 'expense') {
      const g = goalById(fv(form, 'fromGoalId'));
      if (g) entry.fromGoalId = String(g.id);
    }
    state.finance.expenses.push(entry);
    commit();
  },
  fgoal(form) {
    const name = fv(form, 'name'); if (!name) return;
    state.finance.goals.push({ id: uid(), name, target: clampNum(fv(form, 'target')), saved: clampNum(fv(form, 'saved')), deadline: fv(form, 'deadline') });
    commit();
  },
  invest(form) {
    const name = fv(form, 'name'); if (!name) return;
    state.finance.invest.push({ id: uid(), name, stance: fv(form, 'stance') || '관망', memo: fv(form, 'memo') });
    commit();
  },
  sub(form) {
    const name = fv(form, 'name'); const amount = clampNum(fv(form, 'amount'));
    let day = clampNum(fv(form, 'day'));
    if (!name || !amount || !day) return toast('서비스명·금액·결제일을 채워주세요');
    if (day < 1) day = 1; if (day > 31) day = 31;
    const cycle = fv(form, 'cycle') === 'yearly' ? 'yearly' : 'monthly';
    const month = Math.min(12, Math.max(1, clampNum(fv(form, 'month')) || 1));
    const cat = fv(form, 'cat') || '정기구독';
    const memo = fv(form, 'memo');
    const sub = { id: uid(), name, amount, day, cycle, month, active: true, cat, memo, createdAt: todayISO() };
    /* 등록일 기준 다음 결제일 → 이번 달 결제일이 지났으면 다음 달부터 */
    sub.startDate = nextSubDate(sub, todayISO());
    state.finance.subs.push(sub);
    commit(); toast(`${cycle === 'yearly' ? '매년' : '매달'} 정기구독으로 추가했어요 · ${subStartLabel(sub)} 표시`);
  },
  want(form) {
    const name = fv(form, 'name'); if (!name) return;
    state.wish.want.push({ id: uid(), name, price: clampNum(fv(form, 'price')), link: fv(form, 'link'), memo: fv(form, 'memo') });
    commit();
  },
  need(form) {
    const name = fv(form, 'name'); if (!name) return;
    state.wish.need.push({ id: uid(), name, price: clampNum(fv(form, 'price')), status: '미구매' });
    commit();
  },
  diary(form) {
    const text = fv(form, 'text'); if (!text) return;
    const date = todayISO();
    const entry = state.memo.diary.find(d => d.date === date);
    if (entry) { entry.text = text; entry.mood = state._moodDraft || entry.mood || '🤍'; }
    else state.memo.diary.push({ id: uid(), date, mood: state._moodDraft || '🤍', text });
    commit(); toast('한줄일기 저장 🤍');
  },
  habit(form) {
    const name = fv(form, 'name'); if (!name) return;
    state.memo.habits.push({ id: uid(), name, log: {} });
    form.reset(); commit();
  },
  note(form) {
    const title = fv(form, 'title'), body = fv(form, 'body');
    if (!title && !body) return;
    state.memo.notes.push({ id: uid(), title: title || '제목 없음', body, tags: parseTags(fv(form, 'tags')), updated: Date.now() });
    commit();
  },
  event(form) {
    const title = fv(form, 'title'); if (!title) return;
    state.events.push({ id: uid(), title, date: form.dataset.date, end: null, start: fv(form, 'start') || null, endTime: null, category: fv(form, 'category') || 'personal' });
    commit();
  },
};

document.addEventListener('submit', ev => {
  const form = ev.target.closest('[data-form]');
  if (!form) return;
  ev.preventDefault();
  const fn = FORMS[form.dataset.form];
  if (fn) fn(form);
});

/* 정기구독 주기 선택 → 매년일 때만 월 선택지 보이기 */
document.addEventListener('change', ev => {
  const sel = ev.target.closest('[data-form="sub"] select[name="cycle"]');
  if (!sel) return;
  const form = sel.closest('[data-form="sub"]');
  if (form) form.classList.toggle('yearly', sel.value === 'yearly');
});

/* 내역 종류(지출/수입/저축) → 알맞은 카테고리 목록으로 바꾸기 */
document.addEventListener('change', ev => {
  const sel = ev.target.closest('[data-form="expense"] select[name="type"]');
  if (!sel) return;
  const form = sel.closest('[data-form="expense"]');
  const picker = form && form.querySelector('[data-cat-picker]');
  const catSel = picker && picker.querySelector('select');
  if (!catSel) return;
  const type = sel.value === 'income' ? 'income' : sel.value === 'saving' ? 'saving' : 'expense';
  catSel.innerHTML = catOptionHtml(catOptionsFor(type));
  picker.dataset.catKind = type;
  syncCatPicker(picker);
  form.classList.toggle('is-income', type === 'income');
  form.classList.toggle('is-saving', type === 'saving');
  /* 수입·저축으로 바꾸면 '모은 돈 사용' 칸을 숨기고 고른 값도 비운다 */
  const goalSel = form.querySelector('select[name="fromGoalId"]');
  if (goalSel && type !== 'expense') goalSel.value = '';
});

/* 카테고리 타일 단추 → 목록 열기 */
document.addEventListener('click', ev => {
  const btn = ev.target.closest && ev.target.closest('[data-cat-open]');
  if (!btn) return;
  ev.preventDefault();
  const picker = btn.closest('[data-cat-picker]');
  if (picker) openCatSheet(picker);
});

/* 빈 날짜 칸 안내 문구 — 값이 생길거나 지워지면 바로 반영 */
document.addEventListener('input', ev => {
  const s = ev.target.closest && ev.target.closest('.date-shell');
  if (!s) return;
  const i = s.querySelector('input');
  s.classList.toggle('is-empty', !(i && i.value));
}, true);
document.addEventListener('change', ev => {
  const s = ev.target.closest && ev.target.closest('.date-shell');
  if (!s) return;
  const i = s.querySelector('input');
  s.classList.toggle('is-empty', !(i && i.value));
}, true);

/* 사진 크기·위치 슬라이더 — 움직이는 동안은 화면에만 바로 반영하고,
   손을 떼면(change) 저장·동기화해서 모달이 다시 그려져도 슬라이더가 튀지 않게 한다 */
document.addEventListener('input', ev => {
  const t = ev.target.closest && ev.target.closest('[data-adjust]');
  if (!t) return;
  const kind = t.dataset.adjust, axis = t.dataset.axis;
  const a = setImgAdjust(kind, axis, t.value);
  if (!a) return;
  applyImgAdjust(document.getElementById(`paPv-${kind}`), kind);
  applyImgAdjust(kind === 'cover' ? $('#coverImg') : kind === 'cat' ? $('#catImg') : $('#avatarImg'), kind);
  const txt = document.getElementById(`pa${axis === 'zoom' ? 'Zoom' : axis === 'x' ? 'X' : 'Y'}-${kind}`);
  if (txt) txt.textContent = `${a[axis]}%`;
  const st = document.getElementById(`paState-${kind}`);
  if (st) st.textContent = '조정됨';
});
document.addEventListener('change', ev => {
  const t = ev.target.closest && ev.target.closest('[data-adjust]');
  if (!t) return;
  /* 저장만 하고 모달은다시 그리지 않는다 — 슬라이더가 튀지 않고 드래그가 끈기지 않게 */
  saveImgAdjust();
}, true);

/* ───────────── click actions ───────────── */
document.addEventListener('click', async ev => {
  const t = ev.target.closest('[data-act]');
  if (!t) return;
  const act = t.dataset.act;
  const id = t.dataset.id;

  switch (act) {
    /* modal open/close */
    case 'open-study': openModal('study'); break;
    case 'open-finance': openModal('finance'); break;
    case 'open-invest': openModal('invest'); break;
    case 'open-finalgoal': openModal('finalgoal'); break;
    /* 🎯 최종재무목표 — 단계 카드 접기/펼치기 */
    case 'fg-fold': $$('#modalBody .fg-stage').forEach(d => { d.open = false; }); break;
    case 'fg-unfold': $$('#modalBody .fg-stage').forEach(d => { d.open = true; }); break;
    case 'open-wishlist': openModal('wishlist'); break;
    case 'open-memo': openModal('memo'); break;
    case 'open-settings': openModal('settings'); break;
    case 'open-weather': openWeather(); break;
    case 'wx-relocate': wxRefresh(true); break;
    case 'modal-close': closeModal(); break;
    case 'open-day': openModal('day', t.dataset.date); break;
    case 'open-calendar': openCalendarModal(t.dataset.date || null); break;

    /* 큰 캘린더 모달 */
    case 'calx-prev': ui.calxMonth = new Date(ui.calxMonth.getFullYear(), ui.calxMonth.getMonth() - 1, 1); ui.calxSel = null; renderModal(); break;
    case 'calx-next': ui.calxMonth = new Date(ui.calxMonth.getFullYear(), ui.calxMonth.getMonth() + 1, 1); ui.calxSel = null; renderModal(); break;
    case 'calx-today': ui.calxMonth = new Date(); ui.calxMonth.setDate(1); ui.calxSel = todayISO(); renderModal(); break;
    case 'calx-day': ui.calxSel = t.dataset.date; renderModal(); break;
    case 'calx-cat': {
      /* 범례 분류 단추 — 누른 분류만 보기 / 같은 것을 다시 누르면 전체 보기로 돌아간다 */
      const cat = t.dataset.cat || '';
      if (!cat) ui.calxCats = [];
      else if (ui.calxCats.includes(cat)) ui.calxCats = ui.calxCats.filter(c => c !== cat);
      else ui.calxCats = [...ui.calxCats, cat];
      renderModal();
      break;
    }
    case 'calx-open-day': ui.calxReturn = true; openModal('day', t.dataset.date); break;

    /* calendar */
    case 'cal-prev': ui.viewMonth.setMonth(ui.viewMonth.getMonth() - 1); renderCalendar(); break;
    case 'cal-next': ui.viewMonth.setMonth(ui.viewMonth.getMonth() + 1); renderCalendar(); break;
    case 'cal-today': ui.viewMonth = new Date(); ui.viewMonth.setDate(1); renderCalendar(); break;
    case 'fin-prev': ui.finMonth.setMonth(ui.finMonth.getMonth() - 1); renderFinanceModalAndKeep(); break;
    case 'fin-next': ui.finMonth.setMonth(ui.finMonth.getMonth() + 1); renderFinanceModalAndKeep(); break;
    case 'fin-today': ui.finMonth = new Date(); ui.finMonth.setDate(1); renderFinanceModalAndKeep(); break;
    case 'fin-day': ui.finSel = t.dataset.date; renderFinanceModalAndKeep(); break;
    case 'carry-toggle': setCarryShown(!carryShown()); renderFinanceModalAndKeep(); break;
    case 'fin-detail': ui.finDetailReturn = true; openModal('fin-detail', t.dataset.kind); break;

    /* STUDY 캘린더 · 일별 목표 */
    case 'stud-prev': ui.studyMonth = new Date(ui.studyMonth.getFullYear(), ui.studyMonth.getMonth() - 1, 1); ui.studySel = null; renderModal(); break;
    case 'stud-next': ui.studyMonth = new Date(ui.studyMonth.getFullYear(), ui.studyMonth.getMonth() + 1, 1); ui.studySel = null; renderModal(); break;
    case 'stud-today': ui.studyMonth = new Date(); ui.studyMonth.setDate(1); ui.studySel = todayISO(); renderModal(); break;
    case 'stud-day': ui.studySel = t.dataset.date; renderModal(); break;
    case 'stud-title-edit': {
      const ds = t.dataset.date;
      const day = ensureStudyDay(ds);
      const r = await askPrompt({
        title: `${fmtDateKo(ds)} 목표`,
        message: '그날 하루의 목표를 한 줄로 적어두면 캘린더와 진행률 위에 함께 보여요.',
        fields: [{ key: 'title', label: '목표 한 줄', value: day.title || '', full: true, placeholder: '예: 1과목 1~7강 / 교재 1~2장' }],
        confirmText: '저장',
      });
      if (!r) break;
      day.title = (r.title || '').trim();
      commit(); break;
    }
    case 'stud-item-toggle': {
      const day = studyDayOf(t.dataset.date);
      const it = day && day.items.find(x => x.id === id);
      if (it) { it.done = !it.done; commit(); } break;
    }
    case 'stud-item-del': {
      const ds = t.dataset.date;
      const day = studyDayOf(ds);
      if (!day) break;
      day.items = day.items.filter(x => x.id !== id);
      commit(); break;
    }
    case 'stud-item-edit': {
      const ds = t.dataset.date;
      const day = studyDayOf(ds);
      const it = day && day.items.find(x => x.id === id); if (!it) break;
      const r = await askPrompt({
        title: '할 일 수정',
        fields: [{ key: 'text', label: '할 일', value: it.text, full: true }],
        confirmText: '저장',
      });
      if (!r) break;
      const text = (r.text || '').trim();
      if (!text) { toast('할 일을 채워주세요'); break; }
      it.text = text; commit(); break;
    }

    /* study goals */
    case 'goal-toggle': {
      const scope = t.dataset.scope; const it = state.study[scope].find(x => x.id === id);
      if (it) { it.done = !it.done; commit(); } break;
    }
    case 'goal-del': {
      const scope = t.dataset.scope;
      state.study[scope] = state.study[scope].filter(x => x.id !== id); commit(); break;
    }
    case 'goal-edit': {
      const scope = t.dataset.scope;
      const it = (state.study[scope] || []).find(x => x.id === id); if (!it) break;
      const r = await askPrompt({
        title: `${GOAL_META[scope].label} 수정`,
        fields: [{ key: 'text', label: '목표', value: it.text, full: true }],
        confirmText: '저장',
      });
      if (!r) break;
      const text = (r.text || '').trim();
      if (!text) { toast('목표를 채워주세요'); break; }
      it.text = text; commit(); break;
    }
    case 'exam-del': state.study.exams = state.study.exams.filter(x => x.id !== id); commit(); break;
    case 'exam-edit': {
      const x = state.study.exams.find(e => e.id === id); if (!x) break;
      const r = await askPrompt({
        title: '시험·지원 수정',
        fields: [
          { key: 'name', label: '이름', value: x.name },
          { key: 'date', label: '날짜', type: 'date', value: x.date },
          { key: 'type', label: '구분', type: 'select', options: EXAM_TYPES, value: x.type },
          { key: 'memo', label: '메모', value: x.memo || '' },
        ],
        confirmText: '저장',
      });
      if (!r) break;
      Object.assign(x, { name: r.name.trim() || x.name, date: r.date || x.date, type: r.type, memo: r.memo.trim() });
      commit(); break;
    }

    /* finance */
    case 'exp-del': state.finance.expenses = state.finance.expenses.filter(x => x.id !== id); commit(); break;
    case 'exp-edit': {
      const e = state.finance.expenses.find(x => x.id === id); if (!e) break;
      const type0 = isIncome(e) ? 'income' : isSaving(e) ? 'saving' : 'expense';
      const cats0 = catOptionsFor(type0);
      /* '모은 돈 사용' — 재무목표가 있을 때만 칸을 만들고, 종류가 지출일 때만 보인다.
         종료(보관)한 목표는 새로 고를 수 없게 빼되, 이 내역이 이미 쓰던 목표는 남겨 둔다(수정이 풀리지 않게) */
      const goalList = (state.finance.goals || []).filter(g => g && g.name && (!g.archivedAt || String(e.fromGoalId || '') === String(g.id)));
      const goalOpts = [{ value: '', label: '안 함 (일반 지출)' }].concat(goalList.map(g => ({ value: g.id, label: g.archivedAt ? `${g.name} (종료됨)` : g.name })));
      const showGoal = type0 === 'expense' && goalList.length > 0;
      /* 종료된 목표의 저축을 수정할 때도 카테고리가 풀리지 않게 지금 값은 목록에 남긴다 */
      if (type0 === 'saving' && e.cat && !cats0.includes(e.cat)) cats0.push(e.cat);
      const fields0 = [
        { key: 'date', label: '날짜', type: 'date', value: e.date },
        { key: 'type', label: '종류', type: 'select', options: ['지출', '수입', '저축'], value: TYPE_LABEL[type0] },
        { key: 'cat', label: '카테고리', type: 'category', kind: type0, options: cats0, value: cats0.includes(e.cat) ? e.cat : cats0[0] },
        { key: 'title', label: '내역', value: e.title, full: true },
        { key: 'amount', label: '금액', value: amtOf(e), inputmode: 'numeric' },
      ];
      if (goalList.length) fields0.push({
        key: 'fromGoalId', label: '모은 돈 사용', type: 'select', options: goalOpts,
        value: type0 === 'expense' ? String(e.fromGoalId || '') : '', hidden: !showGoal,
      });
      fields0.push({ key: 'memo', label: '메모 (선택)', value: e.memo || '' });
      const r = await askPrompt({
        title: '내역 수정',
        fields: fields0,
        confirmText: '저장',
        /* 지출 ↔ 수입 ↔ 저축을 바꾸면 카테고리 목록과 '모은 돈 사용' 칸이 함께 바뀐다 */
        onChange: (key, val, wrap) => {
          if (key !== 'type') return;
          const picker = wrap.querySelector('[data-cat-picker]');
          const catSel = picker && picker.querySelector('select');
          const t = typeKeyOf(val);
          if (catSel) {
            const cats = catOptionsFor(t);
            const cur = catSel.value;
            catSel.innerHTML = catOptionHtml(cats, cats.includes(cur) ? cur : cats[0]);
            picker.dataset.catKind = t;
            syncCatPicker(picker);
          }
          wrap.classList.toggle('is-income', t === 'income');
          wrap.classList.toggle('is-saving', t === 'saving');
          const goalSel = wrap.querySelector('[name="fromGoalId"]');
          if (goalSel) {
            const box = goalSel.closest('.pf');
            const show = t === 'expense' && !!goalSel.options.length;
            if (box) box.hidden = !show;
            if (!show) goalSel.value = '';
          }
        },
      });
      if (!r) break;
      const type = typeKeyOf(r.type);
      const cats = catOptionsFor(type);
      const cat = cats.includes(r.cat) ? r.cat : (type === 'saving' ? (cats[0] || '기타') : '기타');
      const amount = clampNum(r.amount);
      const usedGoal = type === 'expense' ? goalById(r.fromGoalId) : null;
      Object.assign(e, {
        date: r.date || e.date,
        type,
        title: (r.title || '').trim() || e.title,
        amount: amount || amtOf(e),
        cat,
        memo: (r.memo || '').trim(),
      });
      /* 종류가 수입·저축이면 fromGoalId는 저장하지 않는다 */
      if (usedGoal) e.fromGoalId = String(usedGoal.id); else delete e.fromGoalId;
      commit(); toast('내역을 수정했어요');
      break;
    }
    case 'sub-toggle': { const s = state.finance.subs.find(x => x.id === id); if (s) { s.active = !s.active; commit(); } break; }
    case 'sub-del': state.finance.subs = state.finance.subs.filter(x => x.id !== id); commit(); break;
    case 'sub-edit': {
      const s = state.finance.subs.find(x => x.id === id); if (!s) break;
      const r = await askPrompt({
        title: '정기구독 수정',
        fields: [
          { key: 'name', label: '서비스명', value: s.name },
          { key: 'amount', label: '금액', value: s.amount, inputmode: 'numeric' },
          { key: 'cycle', label: '주기', type: 'select', options: ['매달', '매년'], value: s.cycle === 'yearly' ? '매년' : '매달' },
          { key: 'month', label: '월 (매년일 때)', type: 'select', options: Array.from({ length: 12 }, (_, i) => `${i + 1}월`), value: `${s.month || 1}월` },
          { key: 'day', label: '일', type: 'select', options: Array.from({ length: 31 }, (_, i) => `${i + 1}일`), value: `${s.day || 1}일` },
          { key: 'cat', label: '카테고리', type: 'category', kind: 'expense', options: expenseCatOptions(), value: expenseCatOptions().includes(s.cat) ? s.cat : '정기구독' },
          { key: 'memo', label: '결제수단/메모 (선택)', value: s.memo || '', full: true, placeholder: '예: 신한 체크, 토스뱅크' },
        ], confirmText: '저장',
      });
      if (!r) break;
      const nextCycle = r.cycle === '매년' ? 'yearly' : 'monthly';
      const nextMonth = Math.min(12, Math.max(1, parseInt(r.month, 10) || s.month || 1));
      const nextDay = Math.min(31, Math.max(1, parseInt(r.day, 10) || s.day || 1));
      const scheduleChanged = nextCycle !== s.cycle || nextMonth !== Number(s.month) || nextDay !== Number(s.day);
      Object.assign(s, {
        name: r.name.trim() || s.name,
        amount: clampNum(r.amount),
        cycle: nextCycle,
        month: nextMonth,
        day: nextDay,
        cat: r.cat || s.cat || '정기구독',
        memo: String(r.memo || '').trim(),
      });
      /* 결제일·주기를 바꾸면 오늘 기준 다음 결제일로 다시 잡는다 (금액만 고칠 땐 그대로) */
      if (scheduleChanged) s.startDate = nextSubDate(s, todayISO());
      commit(); break;
    }
    case 'fgoal-del': {
      const g = state.finance.goals.find(x => x.id === id); if (!g) break;
      /* 가계부 저축·사용 기록이 연결된 목표는 지우기 전에 한 번 묻는다 — 기록은 가계부에 남지만 목표 연결이 사라진다.
         기록을 지우지 않고 보관만 하고 싶으면 '종료'를 쓰면 된다. 기록이 없는 목표는 기존처럼 바로 삭제 */
      const linked = goalSavingEntries(g).length + goalUsedEntries(g).length + ((Number(g.saved) || 0) > 0 ? 1 : 0);
      if (linked) {
        const r = await askPrompt({
          title: g.archivedAt ? `${GOAL_ARCHIVE_LABEL.remove} · ${g.name}` : '재무목표 삭제',
          message: g.archivedAt
            ? `'${g.name}' 목표를 완전히 지워요. 목표와 연결된 가계부 저축·사용 기록은 가계부에 남아 있지만 '${g.name}' 이름의 목표 표시는 사라져요.`
            : `'${g.name}'에는 가계부 기록이 ${linked}건 연결돼 있어요. 지워도 가계부 기록은 남지만 투자 탭 목표가 사라져요. 기록을 그대로 보관하고 싶으면 삭제 대신 '${GOAL_ARCHIVE_LABEL.action}' 버튼을 써 주세요.`,
          fields: [], confirmText: g.archivedAt ? GOAL_ARCHIVE_LABEL.remove : '삭제',
        });
        if (!r) break;
      }
      state.finance.goals = state.finance.goals.filter(x => x.id !== id);
      commit(); toast(g.archivedAt ? `${GOAL_ARCHIVE_LABEL.remove}했어요 · 가계부 기록은 남아 있어요` : '목표를 삭제했어요');
      break;
    }
    /* 재무목표 사용 완료(보관) — 삭제가 아니라 archivedAt 날짜만 적는다. 지출 기록은 만들지 않는다 */
    case 'fgoal-archive': {
      const g = state.finance.goals.find(x => x.id === id); if (!g || g.archivedAt) break;
      const L = GOAL_ARCHIVE_LABEL;
      const r = await askPrompt({
        title: `${L.promptTitle} · ${g.name}`,
        message: '지출 기록 없이 완료 처리돼요. 고른 달까지는 과거 저축·사용 내역이 가계부 저축·투자 상세에 그대로 보이고, 그 다음 달부터 숨겨져요. 지난 기록은 지워지지 않아요.',
        fields: [{ key: 'archivedAt', label: L.dateLabel, type: 'date', value: todayISO() }],
        confirmText: L.confirmText,
      });
      if (!r) break;
      const date = /^\d{4}-\d{2}-\d{2}$/.test(String(r.archivedAt || '')) ? String(r.archivedAt) : todayISO();
      g.archivedAt = date;
      commit(); toast(`'${g.name}' ${L.action} · ${date.replace(/-/g, '.')} 기록은 그대로 보관돼요`);
      break;
    }
    /* 사용 완료한 목표 다시 열기 — archivedAt만 지우면 진행 중인 목표와 이월에 다시 나타난다 */
    case 'fgoal-unarchive': {
      const g = state.finance.goals.find(x => x.id === id); if (!g || !g.archivedAt) break;
      delete g.archivedAt;
      commit(); toast(`'${g.name}' 목표를 다시 열었어요`);
      break;
    }
    case 'fgoal-arch-toggle': ui.goalArchOpen = !ui.goalArchOpen; renderModal(); break;
    case 'fgoal-edit': {
      const g = state.finance.goals.find(x => x.id === id); if (!g) break;
      const r = await askPrompt({
        title: '재무목표 수정',
        fields: [
          { key: 'name', label: '목표명', value: g.name },
          { key: 'target', label: '목표금액', value: g.target, inputmode: 'numeric' },
          { key: 'saved', label: '현재 모은 금액', value: g.saved, inputmode: 'numeric' },
          { key: 'deadline', label: '기한', type: 'date', value: g.deadline || '' },
        ], confirmText: '저장',
      });
      if (!r) break;
      const oldName = g.name;
      Object.assign(g, { name: r.name.trim() || g.name, target: clampNum(r.target), saved: clampNum(r.saved), deadline: r.deadline || '' });
      /* 목표 이름을 바꾸면 '[목표] 옛이름'으로 넣어 둔 가계부 저축도 새 이름으로 이어 준다 */
      if (g.name !== oldName) {
        const from = goalCatOf(oldName), to = goalCatOf(g.name);
        (state.finance.expenses || []).forEach(e => {
          if (e && e.type === 'saving' && String(e.cat || '') === from) e.cat = to;
        });
      }
      commit(); break;
    }
    case 'invest-del': state.finance.invest = state.finance.invest.filter(x => x.id !== id); commit(); break;
    case 'invest-edit': {
      const v = state.finance.invest.find(x => x.id === id); if (!v) break;
      const r = await askPrompt({
        title: '투자 메모 수정',
        fields: [
          { key: 'name', label: '종목·주제', value: v.name },
          { key: 'stance', label: '판단', type: 'select', options: ['관망', '매수검토', '보유'], value: v.stance },
          { key: 'memo', label: '메모', value: v.memo || '' },
        ], confirmText: '저장',
      });
      if (!r) break;
      Object.assign(v, { name: r.name.trim() || v.name, stance: r.stance, memo: r.memo.trim() });
      commit(); break;
    }

    /* 🏦 부채현황 (햇살론유스) */
    case 'loan-del': {
      const L = state.finance.loans;
      L.rounds = (L.rounds || []).filter(x => x.id !== id);
      commit(); toast('대출을 목록에서 지웠어요');
      break;
    }
    case 'loan-edit': {
      const L = state.finance.loans;
      const l = (L.rounds || []).find(x => x.id === id); if (!l) break;
      const r = await askPrompt({
        title: `${l.round}회차 대출 수정`,
        fields: [
          { key: 'principal', label: '원금', value: l.principal, inputmode: 'numeric' },
          { key: 'rate', label: '금리 (%)', value: String(Number(((Number(l.rate) || LOAN_RATE) * 100).toFixed(1))) },
          { key: 'startDate', label: '대출일', type: 'date', value: l.startDate || '' },
          { key: 'deferEnd', label: '거치 종료일', type: 'date', value: l.deferEnd || '' },
          { key: 'repayStart', label: '원금상환 시작 (YYYY-MM)', value: l.repayStart || '' },
          { key: 'months', label: '상환 개월', value: String(loanMonths(l)), inputmode: 'numeric' },
        ],
        confirmText: '저장',
      });
      if (!r) break;
      const principal = clampNum(r.principal);
      const months = Math.max(1, Math.min(600, clampNum(r.months) || loanMonths(l) || 1));
      const repayStart = isYM(String(r.repayStart || '').trim()) ? String(r.repayStart).trim() : l.repayStart;
      const rateNum = Number(String(r.rate || '').replace(/[^\d.]/g, ''));
      Object.assign(l, {
        principal: principal || l.principal,
        rate: (rateNum > 0 ? rateNum : (Number(l.rate) || LOAN_RATE) * 100) / 100,
        startDate: r.startDate || l.startDate,
        deferEnd: r.deferEnd || l.deferEnd,
        repayStart,
        months,
        repayEnd: ymAdd(repayStart, months - 1),
      });
      commit(); toast('대출 정보를 수정했어요 · 납부 금액이 다시 계산됐어요');
      break;
    }
    case 'loan-defer-edit': {
      const L = state.finance.loans;
      const c = (L.deferCharges || []).find(x => x.id === id); if (!c) break;
      const r = await askPrompt({
        title: '거치기간 이자 수정',
        fields: [
          { key: 'name', label: '이름', value: c.name, full: true },
          { key: 'amount', label: '월 이자', value: c.amount, inputmode: 'numeric' },
        ],
        confirmText: '저장',
      });
      if (!r) break;
      c.name = (r.name || '').trim() || c.name;
      c.amount = Math.abs(clampNum(r.amount)) || c.amount;
      commit(); break;
    }

    /* wishlist */
    case 'want-del': state.wish.want = state.wish.want.filter(x => x.id !== id); commit(); break;
    case 'want-edit': {
      const w = state.wish.want.find(x => x.id === id); if (!w) break;
      const r = await askPrompt({
        title: '사고 싶은 것 수정',
        fields: [
          { key: 'name', label: '품목', value: w.name },
          { key: 'price', label: '예상 가격', value: w.price, inputmode: 'numeric' },
          { key: 'link', label: '링크', value: w.link || '' },
          { key: 'memo', label: '메모', value: w.memo || '' },
        ], confirmText: '저장',
      });
      if (!r) break;
      Object.assign(w, { name: r.name.trim() || w.name, price: clampNum(r.price), link: r.link.trim(), memo: r.memo.trim() });
      commit(); break;
    }
    case 'want-to-need': {
      const w = state.wish.want.find(x => x.id === id); if (!w) break;
      state.wish.need.push({ id: uid(), name: w.name, price: Number(w.price) || 0, status: '미구매' });
      state.wish.want = state.wish.want.filter(x => x.id !== id);
      commit(); toast('사야 하는 것에 담았어요');
      break;
    }
    case 'need-del': state.wish.need = state.wish.need.filter(x => x.id !== id); commit(); break;
    case 'need-edit': {
      const n = state.wish.need.find(x => x.id === id); if (!n) break;
      const r = await askPrompt({
        title: '사야 하는 것 수정',
        fields: [
          { key: 'name', label: '품목', value: n.name },
          { key: 'price', label: '가격', value: n.price, inputmode: 'numeric' },
        ], confirmText: '저장',
      });
      if (!r) break;
      Object.assign(n, { name: r.name.trim() || n.name, price: clampNum(r.price) });
      commit(); break;
    }
    case 'need-plan': {
      const n = state.wish.need.find(x => x.id === id); if (!n) break;
      const r = await askPrompt({
        title: '구매 예정으로 넘기기',
        message: '구매 예정일과 금액을 정하면 가계부 캘린더에 예정 지출로 자동 표시돼요.',
        fields: [
          { key: 'date', label: '구매 예정일', type: 'date', value: todayISO() },
          { key: 'amount', label: '금액', value: n.price || '', inputmode: 'numeric' },
          { key: 'cat', label: '카테고리', type: 'category', kind: 'expense', options: ['구매예정'].concat(expenseCatOptions()), value: n.plannedCat || '구매예정' },
        ], confirmText: '넘기기',
      });
      if (!r || !r.date) break;
      const amount = clampNum(r.amount) || Number(n.price) || 0;
      n.status = '예정'; n.plannedDate = r.date; n.plannedAmount = amount; n.plannedCat = r.cat || '구매예정';
      state.finance.planned = state.finance.planned.filter(p => p.needId !== n.id);
      state.finance.planned.push({ id: uid(), needId: n.id, name: n.name, date: r.date, amount, cat: n.plannedCat });
      n.price = n.price || amount;
      commit(); toast('가계부 캘린더에 예정 지출로 넣었어요');
      break;
    }
    case 'need-buy': {
      const n = state.wish.need.find(x => x.id === id); if (!n) break;
      const r = await askPrompt({
        title: '구매 완료',
        message: '구매한 날짜와 금액을 기록하면 가계부에 실제 지출로 들어가요.',
        fields: [
          { key: 'date', label: '구매일', type: 'date', value: n.plannedDate || todayISO() },
          { key: 'amount', label: '금액', value: n.plannedAmount || n.price || '', inputmode: 'numeric' },
          { key: 'cat', label: '카테고리', type: 'category', kind: 'expense', options: expenseCatOptions(), value: (n.plannedCat && n.plannedCat !== '구매예정') ? n.plannedCat : '쇼핑' },
        ], confirmText: '완료',
      });
      if (!r || !r.date) break;
      const amount = clampNum(r.amount) || Number(n.price) || 0;
      n.status = '완료'; n.boughtDate = r.date; n.boughtAmount = amount;
      state.finance.planned = state.finance.planned.filter(p => p.needId !== n.id);
      state.finance.expenses.push({ id: uid(), date: r.date, title: n.name, amount, cat: r.cat || '쇼핑', type: 'expense', memo: 'Wishlist 구매' });
      commit(); toast('구매 완료 · 가계부에 지출로 기록했어요');
      break;
    }
    case 'need-reopen': {
      const n = state.wish.need.find(x => x.id === id); if (!n) break;
      n.status = '미구매'; delete n.boughtDate; delete n.boughtAmount;
      commit(); break;
    }

    /* memo */
    case 'mood': {
      state._moodDraft = t.dataset.mood;
      $$('.mood-btn').forEach(b => b.classList.toggle('on', b.dataset.mood === state._moodDraft));
      break;
    }
    case 'diary-del': state.memo.diary = state.memo.diary.filter(x => x.id !== id); commit(); break;
    case 'diary-edit': {
      const d = state.memo.diary.find(x => x.id === id); if (!d) break;
      const r = await askPrompt({
        title: '한줄일기 수정',
        fields: [
          { key: 'date', label: '날짜', type: 'date', value: d.date },
          { key: 'mood', label: '기분', type: 'select', options: MOODS, value: d.mood || '🤍' },
          { key: 'text', label: '내용', type: 'textarea', rows: 3, value: d.text, maxlength: 140 },
        ],
        confirmText: '저장',
      });
      if (!r) break;
      const text = (r.text || '').trim();
      if (!text) { toast('내용을 채워주세요'); break; }
      const date = r.date || d.date;
      /* 하루에 한 줄 — 다른 날짜로 옴기려는 날에 이미 일기가 있으면 덮어쓰지 않고 알려준다 */
      if (state.memo.diary.some(x => x.id !== d.id && x.date === date)) {
        toast('그 날짜에 이미 한줄일기가 있어요 · 다른 날로 골라주세요'); break;
      }
      Object.assign(d, { date, mood: r.mood || '🤍', text });
      commit(); break;
    }
    case 'habit-toggle': {
      const h = state.memo.habits.find(x => x.id === id); if (!h) break;
      h.log = h.log || {};
      const d = t.dataset.date;
      if (h.log[d]) delete h.log[d]; else h.log[d] = true;
      commit(); break;
    }
    case 'habit-del': state.memo.habits = state.memo.habits.filter(x => x.id !== id); commit(); break;
    case 'habit-edit': {
      const h = state.memo.habits.find(x => x.id === id); if (!h) break;
      const r = await askPrompt({
        title: '습관·루틴 수정',
        fields: [{ key: 'name', label: '이름', value: h.name, full: true }],
        confirmText: '저장',
      });
      if (!r) break;
      const name = (r.name || '').trim();
      if (!name) { toast('이름을 채워주세요'); break; }
      /* 이름만 바꾸고 지난 체크 기록(h.log)은 그대로 둔다 */
      h.name = name; commit(); break;
    }
    case 'note-del': state.memo.notes = state.memo.notes.filter(x => x.id !== id); commit(); break;
    case 'note-edit': {
      const n = state.memo.notes.find(x => x.id === id); if (!n) break;
      const r = await askPrompt({
        title: '메모 수정',
        fields: [
          { key: 'title', label: '제목', value: n.title, full: true },
          { key: 'tags', label: '태그 (쉼표로 구분)', value: tagText(n.tags), full: true },
          { key: 'body', label: '내용', type: 'textarea', rows: 5, value: n.body, maxlength: 2000 },
        ], confirmText: '저장',
      });
      if (!r) break;
      const title = (r.title || '').trim();
      Object.assign(n, { title: title || '제목 없음', body: (r.body || '').trim(), tags: parseTags(r.tags), updated: Date.now() });
      commit(); break;
    }

    /* events */
    case 'event-del': state.events = state.events.filter(x => x.id !== id); commit(); break;

    /* settings */
    case 'theme-toggle': switchTheme(t.dataset.next || (themeOf(state) === 'xmas' ? 'sky' : 'xmas')); break;
    case 'set-theme': switchTheme(t.dataset.theme); break;
    case 'set-cover': state.cover = t.dataset.src === themeCover(themeOf(state)) ? null : t.dataset.src; commit(); break;
    case 'set-cat': state.cat = t.dataset.src === (THEMES[themeOf(state)] || THEMES.sky).cat ? null : t.dataset.src; commit(); break;
    case 'pick-cover': $('#coverFile').click(); break;
    case 'pick-cat': $('#catFile').click(); break;
    case 'pick-avatar': $('#avatarFile').click(); break;
    case 'reset-cover': state.cover = null; clearImgAdjust('cover'); commit(); toast('기본 커버로 돌아왔어요'); break;
    case 'reset-cat': state.cat = null; clearImgAdjust('cat'); commit(); toast('기본 고양이로 돌아왔어요'); break;
    case 'reset-avatar': state.avatar = null; clearImgAdjust('avatar'); commit(); toast('기본 프로필 사진으로 돌아왔어요'); break;
    case 'img-reset': clearImgAdjust(t.dataset.kind); commit(); toast('사진을 기본 크기·위치로 되돌렸어요'); break;
    case 'save-hero-text': {
      state.title = ($('#setTitle').value || 'My Dashboard').trim();
      state.quote = $('#setQuote').value.trim();
      commit(); toast('저장했어요'); break;
    }
    case 'copy-code': {
      try { await navigator.clipboard.writeText(state.sync.code); toast('동기화 코드를 복사했어요'); }
      catch (e) { toast('복사가 막혔어요 · 코드를 길게 눌러 복사해 주세요'); }
      break;
    }
    case 'new-code': {
      const r = await askPrompt({
        title: '새 동기화 코드',
        message: '나만의 코드를 정하면 그 코드를 넣은 기기끼리만 내용이 보여요. 다른 기기에서도 새 코드를 입력해야 이어져요.',
        fields: [{ key: 'code', label: '새 코드', value: state.sync.code, placeholder: '예: MYSKY-0417' }],
        confirmText: '이 코드로 변경',
      });
      if (!r || !r.code.trim()) break;
      state.sync.code = r.code.trim();
      state.sync.enabled = true;
      commit({ push: false });
      started = true;
      await cloudPush();
      subscribeRealtime();
      toast('새 코드로 동기화를 시작했어요');
      break;
    }
    case 'join-code': {
      const r = await askPrompt({
        title: '다른 기기 코드 입력',
        message: '아이패드에 있는 동기화 코드를 넣으면 이 기기로 내용을 그대로 불러와요.',
        fields: [{ key: 'code', label: '동기화 코드', value: '', placeholder: '이전 기기의 코드' }],
        confirmText: '불러오기',
      });
      if (!r || !r.code.trim()) break;
      state.sync.code = r.code.trim();
      state.sync.enabled = true;
      state.meta = { pristine: true };
      try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {}
      let remote = null;
      try { remote = await cloudPull(); } catch (e) {}
      if (remote) { applyRemote(remote); toast('다른 기기 내용을 불러왔어요'); }
      else { commit({ push: true }); toast('이 기기 내용을 올렸어요'); }
      subscribeRealtime();
      break;
    }
    case 'sync-now': {
      setSync('', '동기화 중…');
      try {
        const remote = await cloudPull();
        if (remote && (remote.updatedAt || 0) > (state.updatedAt || 0)) { applyRemote(remote); setSync('ok', '최신 내용으로 맞춤'); }
        else { await cloudPush(); }
        toast('동기화했어요');
      } catch (e) { setSync('warn', '지금은 동기화할 수 없어요'); }
      break;
    }
    case 'export-json': {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `gayeon-dashboard-${todayISO()}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      toast('JSON으로 내보냈어요'); break;
    }
    case 'import-json': $('#importFile').click(); break;
    case 'reset-all': {
      const r = await askPrompt({
        title: '전체 초기화',
        message: '이 기기의 대시보드 내용이 모두 지워지고 처음 상태로 돌아가요. 되돌릴 수 없어요.',
        fields: [{ key: 'ok', label: '계속하려면 "초기화"를 입력', placeholder: '초기화' }],
        confirmText: '초기화',
      });
      if (!r || (r.ok || '').trim() !== '초기화') { if (r) toast('입력이 달라서 취소했어요'); break; }
      const code = state.sync.code;
      setState(seedState());
      state.sync.code = code;
      state.meta = { pristine: false };
      commit(); toast('초기화했어요'); break;
    }
  }
});

export function renderFinanceModalAndKeep() {
  if (ui.openModalType === 'finance' || ui.openModalType === 'invest') renderModal();
}
