/* ══════════════════════════════════════════════════════
   가연님 대시보드 — lib/helpers.js
   공통 헬퍼 — DOM 선택 · 날짜 · 숫자 · 문자열 유틸
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */

/* ───────────── tiny helpers ───────────── */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const pad2 = n => String(n).padStart(2, '0');
export const isoOf = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
export const todayISO = () => isoOf(new Date());
export const parseISO = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const won = n => Number(n || 0).toLocaleString('ko-KR');
export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
export const WEEK_KO = ['일', '월', '화', '수', '목', '금', '토'];
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const clampNum = v => { const n = Number(String(v).replace(/[^\d.-]/g, '')); return isFinite(n) ? Math.round(n) : 0; };
/* 메모 태그 — "12월, 할일" 또는 "#12월 #할일" 어느 쪽으로 써도 알아서 나눈다 */
export const parseTags = v => String(v == null ? '' : v).split(/[,，#]/).map(t => t.trim()).filter(Boolean).slice(0, 8);
export const tagText = tags => (Array.isArray(tags) ? tags : []).join(', ');
export const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
export const fmtDateShort = s => { const d = parseISO(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
export const fmtDateKo = s => { const d = parseISO(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEK_KO[d.getDay()]})`; };
export const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();

/* 빈 날짜 칸 안내 문구는 iOS 사파리에서만 쓴다 — 다른 브라우저는 자체 placeholder가 있다 */
export const IS_IOS = /iP(hone|ad|od)/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (IS_IOS) document.body.classList.add('ios');

export const isYM = v => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(v == null ? '' : v));
export const ymIndex = ym => { const [y, m] = String(ym).split('-').map(Number); return y * 12 + (m - 1); };
export const ymAdd = (ym, n) => { const i = ymIndex(ym) + n; return `${Math.floor(i / 12)}-${pad2(i % 12 + 1)}`; };
export const fmtDot = v => (/^\d{4}-\d{2}/.test(String(v == null ? '' : v)) ? String(v).slice(0, 10).replace(/-/g, '.') : '—');

export function clampRange(v, lo, hi, dflt) {
  if (v === null || v === undefined || v === '') return dflt;
  const n = Number(v);
  if (!Number.isFinite(n)) return dflt;
  return Math.min(hi, Math.max(lo, Math.round(n)));
}

export function dateOnly(v) {
  if (v == null || v === '') return '';
  if (typeof v === 'number') { const d = new Date(v); return isFinite(d.getTime()) ? isoOf(d) : ''; }
  const s = String(v);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  return isFinite(d.getTime()) ? isoOf(d) : '';
}
