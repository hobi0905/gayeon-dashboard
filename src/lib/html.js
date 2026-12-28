/* ══════════════════════════════════════════════════════
   가연님 대시보드 — lib/html.js
   공통 HTML 조각 — 폼 칸 · 프리셋 줄 · 옵션 목록
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, $$, esc, won } from './helpers.js?v=60';

/* ───────────── form cells ───────────── */
/* 칸 하나 = 위에 작은 라벨 + 아래 입력. 폭은 폼 그리드가 나눠 갖고,
   날짜 칸은 값이 비어 있을 때 '날짜 선택' 같은 안내를 칸 안에 보여준다(iOS는 빈 date가 그냥 흰 네모). */
export const F_CELL = (label, control, cls = '') =>
  `<label class="fld${cls ? ' ' + cls : ''}"><span>${label}</span>${control}</label>`;
export const F_DATE = (label, attrs, cls = '', ph = '날짜 선택') =>
  `<label class="fld date${cls ? ' ' + cls : ''}"><span>${label}</span>` +
  `<span class="date-shell is-empty" data-ph="${esc(ph)}"><input class="in" type="date" ${attrs}></span></label>`;
export const F_OPT = '<small>(선택)</small>';
/* 빈 날짜 칸 안내 문구를 값에 맞춰 켜고 끈다 */
export function syncDateShells(root) {
  $$('.date-shell', root || document).forEach(s => {
    const i = s.querySelector('input');
    if (i) s.classList.toggle('is-empty', !i.value);
  });
}

export function presetRow(kind, presets, current) {
  const cur = current || presets[0].src;
  return `<div class="preset-row">${presets.map(p => `
    <button class="preset ${cur === p.src ? 'on' : ''}" data-act="${kind === 'cover' ? 'set-cover' : 'set-cat'}" data-src="${esc(p.src)}" title="${esc(p.label)}">
      <img src="${esc(p.thumb || p.src)}" alt="${esc(p.label)}" loading="lazy"><span>${esc(p.label)}</span>
    </button>`).join('')}</div>`;
}

/* 기본 시드에서 빠진 남자친구 편입 일정 — 기존 localStorage·클라우드 값도 앱에서 한 번 정리한다 */

export const catOptionHtml = (cats, sel) => cats.map(c => `<option${c === sel ? ' selected' : ''}>${esc(c)}</option>`).join('');

export function compactWon(n) {
  const v = Math.abs(Number(n) || 0);
  if (v >= 100000000) return `₩${String(Number((v / 100000000).toFixed(2)))}억`;
  if (v >= 10000) return `₩${Math.round(v / 10000).toLocaleString('ko-KR')}만`;
  return `₩${won(v)}`;
}

/* 그 달의 상세 내역
   · 수입  = 실제 수입 + 1일 '잔액' 이월(전달 잔액 ON일 때만)
   · 지출  = 실제 지출 + 정기구독·구매예정(예정 포함)
   · 저축  = 저축·투자 내역만 */
