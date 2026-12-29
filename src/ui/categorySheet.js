/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/categorySheet.js
   카테고리 타일 선택 시트 (토스 가계부 스타일)
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, $$, esc } from '../lib/helpers.js?v=61';
import { catOptionHtml } from '../lib/html.js?v=61';
import { CATEGORY_ICON_CHOICES, CATEGORY_PALETTE, EXPENSE_CATS } from '../config/constants.js?v=61';
import { commit, state } from '../state/store.js?v=61';
import { catOptionsFor, categoryColor, categoryIcon, customCatNames, customCats } from '../domain/categories.js?v=61';
import { toast } from './modal.js?v=61';

/* ───────────── 카테고리 타일 선택 (토스 가계부 스타일) ─────────────
   실제 값은 품 안의 숨은 select가 들고 있고, 보이는 단추·목록은 그 select를 따라간다. */
export function catPickerHtml(name, cats, sel, kind = 'expense') {
  const cur = cats.includes(sel) ? sel : (cats[0] || '기타');
  return `<div class="cat-picker" data-cat-picker data-cat-kind="${esc(kind)}">
      <select class="in money-cat cat-native" name="${esc(name)}" aria-label="카테고리">${catOptionHtml(cats, cur)}</select>
      <button type="button" class="cat-pick-btn" data-cat-open aria-label="카테고리 바꾸기">
        <i class="cat-ico" style="background:${categoryColor(cur)}">${categoryIcon(cur)}</i>
        <span class="cat-name">${esc(cur)}</span>
        <span class="cat-chev">⌄</span>
      </button>
    </div>`;
}
/* 숨은 select 값 → 단추의 아이콘·이름을 맞춘다 */
export function syncCatPicker(picker) {
  if (!picker) return;
  const sel = picker.querySelector('select');
  const btn = picker.querySelector('[data-cat-open]');
  if (!sel || !btn) return;
  const cur = sel.value || '';
  const ico = btn.querySelector('.cat-ico');
  const name = btn.querySelector('.cat-name');
  if (ico) { ico.textContent = categoryIcon(cur); ico.style.background = categoryColor(cur); }
  if (name) name.textContent = cur;
}
/* 새 카테고리를 만든 뒤 페이지에 떠 있는 모든 picker의 목록을 맞춘다 (화면을 다시 그리지 않아 입력 중인 품이 살아 있다) */
export function refreshCatPickers() {
  $$('[data-cat-picker]').forEach(p => {
    const sel = p.querySelector('select');
    if (!sel) return;
    const kind = p.dataset.catKind || 'expense';
    const cats = catOptionsFor(kind);
    const cur = sel.value;
    sel.innerHTML = catOptionHtml(cats, cats.includes(cur) ? cur : (cats[0] || '기타'));
    syncCatPicker(p);
  });
}
export let catSheetEl = null, catSheetPicker = null;
export function closeCatSheet() {
  if (catSheetEl) catSheetEl.remove();
  catSheetEl = null; catSheetPicker = null;
}
export function catSheetRowHtml(cat, on, kind) {
  const own = kind === 'expense' && customCatNames().includes(cat);
  return `<button type="button" class="cat-row${on ? ' on' : ''}" data-cat="${esc(cat)}">
      <i class="cat-ico" style="background:${categoryColor(cat)}">${categoryIcon(cat)}</i>
      <span class="cat-name">${esc(cat)}</span>
      ${own ? '<span class="cat-badge">내 카테고리</span>' : ''}
      ${on ? '<span class="cat-check">✓</span>' : ''}
    </button>`;
}
export function catSheetListHtml(picker, kind) {
  const sel = picker && picker.querySelector('select');
  const cur = sel ? sel.value : '';
  const cats = sel ? Array.from(sel.options).map(o => o.value) : [];
  return cats.map(c => catSheetRowHtml(c, c === cur, kind)).join('')
    + (kind === 'expense' ? `<button type="button" class="cat-row add" data-cat-add>
        <i class="cat-ico add">＋</i><span class="cat-name">새 카테고리 추가</span>
      </button>` : '');
}
export function catSheetAddHtml() {
  return `<form class="cat-new" data-cat-new>
      <div class="cat-new-row">
        <input class="in" name="catName" placeholder="예: 반려동물, 경조사" maxlength="12" autocomplete="off" required>
        <button class="btn primary" type="submit">추가</button>
      </div>
      <div class="cat-emoji-row">${CATEGORY_ICON_CHOICES.map((e, i) => `
        <label class="cat-emoji"><input type="radio" name="catIcon" value="${e}"${i === 0 ? ' checked' : ''}><span>${e}</span></label>`).join('')}</div>
      <div class="cat-new-hint">색은 자동으로 정해져요 · 만든 카테고리는 클라우드에도 함께 저장돼요</div>
      <button type="button" class="cat-new-cancel" data-cat-add-cancel>취소</button>
    </form>`;
}
export function openCatSheet(picker) {
  closeCatSheet();
  if (!picker) return;
  const kind = picker.dataset.catKind || 'expense';
  const wrap = document.createElement('div');
  wrap.className = 'cat-sheet-wrap';
  const label = kind === 'income' ? '수입' : kind === 'saving' ? '저축' : '지출';
  wrap.innerHTML = `
    <div class="cat-sheet-mask" data-cat-close></div>
    <div class="cat-sheet" role="dialog" aria-modal="true" aria-label="카테고리 선택">
      <div class="cat-sheet-grip"></div>
      <div class="cat-sheet-head"><b>변경할 ${label} 카테고리를 선택해주세요</b><button type="button" class="icon-x" data-cat-close aria-label="닫기">✕</button></div>
      <div class="cat-sheet-list">${catSheetListHtml(picker, kind)}</div>
    </div>`;
  document.body.appendChild(wrap);
  catSheetEl = wrap; catSheetPicker = picker;
  wrap.addEventListener('click', ev => {
    if (ev.target.closest('[data-cat-close]')) return closeCatSheet();
    if (ev.target.closest('[data-cat-add]')) {
      const list = wrap.querySelector('.cat-sheet-list');
      if (list) list.innerHTML = catSheetAddHtml();
      const inp = wrap.querySelector('[name="catName"]');
      if (inp) setTimeout(() => inp.focus(), 30);
      return;
    }
    if (ev.target.closest('[data-cat-add-cancel]')) {
      const list = wrap.querySelector('.cat-sheet-list');
      if (list) list.innerHTML = catSheetListHtml(catSheetPicker, catSheetPicker ? (catSheetPicker.dataset.catKind || 'expense') : 'expense');
      return;
    }
    const row = ev.target.closest('[data-cat]');
    if (row) { pickCatValue(catSheetPicker, row.dataset.cat); closeCatSheet(); }
  });
  wrap.addEventListener('submit', ev => {
    if (!ev.target.closest('[data-cat-new]')) return;
    ev.preventDefault();
    addCustomCategoryFromForm(ev.target);
  });
}
/* 고른 카테고리를 picker에 넣고 화면 단추를 맞춘다 */
export function pickCatValue(picker, cat) {
  if (!picker || !cat) return;
  const sel = picker.querySelector('select');
  if (!sel) return;
  if (!Array.from(sel.options).some(o => o.value === cat)) {
    const o = document.createElement('option');
    o.value = cat; o.textContent = cat;
    sel.appendChild(o);
  }
  sel.value = cat;
  sel.dispatchEvent(new Event('change', { bubbles: true }));
  syncCatPicker(picker);
}
/* 새 카테고리 저장 — 화면을 통째로 다시 그리지 않아 입력 중이던 금액·날짜가 남는다 */
export function addCustomCategoryFromForm(form) {
  const picker = catSheetPicker;
  const raw = (form.querySelector('[name="catName"]') || {}).value || '';
  const name = String(raw).trim().replace(/\s+/g, ' ').slice(0, 12);
  if (!name) { toast('카테고리 이름을 적어 주세요'); return; }
  if (EXPENSE_CATS.includes(name) || customCatNames().includes(name)) {
    toast(`‘${name}’은(는) 이미 있는 카테고리예요`);
    return;
  }
  const iconEl = form.querySelector('[name="catIcon"]:checked');
  const icon = (iconEl && iconEl.value) || '🏷️';
  const used = customCats().map(c => c.color).filter(Boolean);
  const color = CATEGORY_PALETTE.find(p => !used.includes(p)) || CATEGORY_PALETTE[customCats().length % CATEGORY_PALETTE.length];
  state.finance.customCategories = (state.finance.customCategories || []).concat([{ name, icon, color }]);
  commit({ soft: true });
  refreshCatPickers();
  pickCatValue(picker, name);
  closeCatSheet();
  toast(`‘${name}’ 카테고리를 추가했어요`);
}
