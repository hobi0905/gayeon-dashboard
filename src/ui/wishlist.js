/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/wishlist.js
   Wishlist 모달
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, esc, fmtDateShort, won } from '../lib/helpers.js?v=60';
import { F_CELL, F_OPT } from '../lib/html.js?v=60';
import { state } from '../state/store.js?v=60';

/* ───────────── wishlist modal ───────────── */
export function renderWishModal() {
  const want = state.wish.want, need = state.wish.need;
  const wantTotal = want.reduce((s, w) => s + (Number(w.price) || 0), 0);
  const needTotal = need.filter(n => n.status !== '완료').reduce((s, w) => s + (Number(w.price) || 0), 0);
  return `
    <div class="stat-row">
      <div class="stat"><div class="k">사고 싶은 것</div><div class="v">${want.length}<small>개</small></div></div>
      <div class="stat plan"><div class="k">예상 금액</div><div class="v">₩${won(wantTotal)}</div></div>
      <div class="stat spend"><div class="k">사야 하는 것</div><div class="v">₩${won(needTotal)}</div></div>
    </div>

    <section class="sec">
      <div class="sec-head"><h3><span class="em">🎀</span>사고 싶은 것</h3><span class="sec-count">${want.length}</span></div>
      ${want.length ? `<div class="row-list">${want.map(w => `
        <div class="drow">
          <span class="grow"><b>${esc(w.name)}</b>${w.memo ? ` <span class="muted">${esc(w.memo)}</span>` : ''}
            ${w.link ? `<a class="muted" href="${esc(w.link)}" target="_blank" rel="noopener" style="text-decoration:underline">링크</a>` : ''}</span>
          <span class="dday-pill">₩${won(w.price)}</span>
          <button class="btn tiny" data-act="want-to-need" data-id="${w.id}">사야하는 것 →</button>
          <button class="icon-x" data-act="want-edit" data-id="${w.id}">✏️</button>
          <button class="icon-x" data-act="want-del" data-id="${w.id}">✕</button>
        </div>`).join('')}</div>` : '<div class="empty">갖고 싶은 걸 편하게 적어두세요 🤍</div>'}
      <form class="add-form" data-form="want">
        ${F_CELL('품목', '<input class="in" name="name" placeholder="예: 노이즈캔슬링 이어폰" maxlength="50" required>', 'w2')}
        ${F_CELL(`예상 가격 ${F_OPT}`, '<input class="in num" name="price" inputmode="numeric" placeholder="0">')}
        ${F_CELL('메모', '<input class="in" name="memo" placeholder="색상·사이즈" maxlength="80">')}
        ${F_CELL(`링크 ${F_OPT}`, '<input class="in" name="link" placeholder="https://" maxlength="300">', 'w2')}
        <button class="btn primary" type="submit">추가</button>
      </form>
    </section>

    <section class="sec">
      <div class="sec-head">
        <h3><span class="em">🧺</span>사야 하는 것</h3><span class="sec-count">${need.length}</span>
        <span class="sec-note">구매 예정으로 넘기면 가계부 캘린더에 자동 반영</span>
      </div>
      ${need.length ? `<div class="row-list">${need.map(n => `
        <div class="drow">
          <span class="tag ${n.status === '완료' ? 'done' : n.status === '예정' ? 'soon' : ''}">${esc(n.status || '미구매')}</span>
          <span class="grow"><b>${esc(n.name)}</b>${n.plannedDate ? ` <span class="muted">${fmtDateShort(n.plannedDate)} 구매 예정 · ₩${won(n.plannedAmount)}</span>` : ''}${n.boughtDate ? ` <span class="muted">${fmtDateShort(n.boughtDate)} 구매</span>` : ''}</span>
          <span class="dday-pill">₩${won(n.price)}</span>
          ${n.status === '완료'
            ? `<button class="btn tiny" data-act="need-reopen" data-id="${n.id}">되돌리기</button>`
            : `<button class="btn tiny" data-act="need-plan" data-id="${n.id}">구매 예정으로</button>
               <button class="btn tiny" data-act="need-buy" data-id="${n.id}">구매 완료</button>`}
          <button class="icon-x" data-act="need-edit" data-id="${n.id}">✏️</button>
          <button class="icon-x" data-act="need-del" data-id="${n.id}">✕</button>
        </div>`).join('')}</div>` : '<div class="empty">사야 하는 물건을 모아두면 구매 예정일을 잡아 가계부에 바로 넣을 수 있어요</div>'}
      <form class="add-form" data-form="need">
        ${F_CELL('품목', '<input class="in" name="name" placeholder="예: 세탁세제" maxlength="50" required>', 'w2')}
        ${F_CELL(`가격 ${F_OPT}`, '<input class="in num" name="price" inputmode="numeric" placeholder="0">')}
        <button class="btn primary" type="submit">추가</button>
      </form>
    </section>`;
}
