/* ══════════════════════════════════════════════════════
   가연님 대시보드 — domain/categories.js
   가계부 카테고리 — 사용자 정의 카테고리 · 아이콘 · 색
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $ } from '../lib/helpers.js?v=61';
import { CATEGORY_COLORS, CATEGORY_ICONS, CATEGORY_PALETTE, EXPENSE_CATS, INCOME_CATS, SAVING_FALLBACK_CATS } from '../config/constants.js?v=61';
import { state } from '../state/store.js?v=61';

/* 문자열 → 팔레트 자리 (옛/알 수 없는 카테고리도 매번 같은 색) */
export function catHashOf(str) {
  let h = 0;
  for (const ch of String(str || '')) h = (h * 31 + ch.codePointAt(0)) % 100000;
  return h;
}
/* 사용자 정의 카테고리 — 문자열로 저장된 옛 형태도 {name, icon, color}로 받아 준다 */
export function customCats() {
  const raw = (state && state.finance && state.finance.customCategories) || [];
  return raw.map(c => (typeof c === 'string' ? { name: c } : c) || {})
    .filter(c => c && String(c.name || '').trim())
    .map(c => ({ name: String(c.name).trim(), icon: c.icon || '🏷️', color: c.color || '' }));
}
export function customCatNames() { return customCats().map(c => c.name); }
export function categoryIcon(cat) {
  const own = customCats().find(c => c.name === cat);
  return (own && own.icon) || CATEGORY_ICONS[cat] || '🏷️';
}
export function categoryColor(cat) {
  const own = customCats().find(c => c.name === cat);
  if (own && own.color) return own.color;
  if (CATEGORY_COLORS[cat]) return CATEGORY_COLORS[cat];
  return CATEGORY_PALETTE[catHashOf(cat) % CATEGORY_PALETTE.length];
}
/* 지출 카테고리 = 기본 목록 + 사용자 정의(기타 바로 앞) */
export function expenseCatOptions() {
  const base = EXPENSE_CATS.filter(c => c !== '기타');
  const own = customCatNames().filter(n => !EXPENSE_CATS.includes(n));
  return base.concat(own, ['기타']);
}
/* 저축 카테고리 = 📈 투자 탭의 재무목표·주식투자 항목과 자동 연동 */
export function savingCatOptions() {
  const out = [];
  /* 종료(보관)한 목표는 새 저축 항목 고르기에서 뺀다 — 기존 저축 기록은 그대로 남는다 */
  (state.finance.goals || []).forEach(g => { if (g && g.name && !g.archivedAt) out.push(`[목표] ${g.name}`); });
  (state.finance.invest || []).forEach(v => { if (v && v.name) out.push(`[주식] ${v.name}`); });
  return out.length ? out : SAVING_FALLBACK_CATS.slice();
}
/* 종류별 카테고리 목록 — 지출/수입/저축 */
export function catOptionsFor(type) {
  if (type === 'income') return INCOME_CATS;
  if (type === 'saving') return savingCatOptions();
  return expenseCatOptions();
}
