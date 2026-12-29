/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/invest.js
   투자 모달 · 부채현황
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, daysBetween, esc, fmtDateShort, fmtDot, isYM, todayISO, won } from '../lib/helpers.js?v=61';
import { F_CELL, F_DATE, F_OPT } from '../lib/html.js?v=61';
import { GOAL_ARCHIVE_LABEL, LOAN_RATE } from '../config/constants.js?v=61';
import { state } from '../state/store.js?v=61';
import { ui } from '../state/uiState.js?v=61';
import { amtOf, goalSavedTotal, goalSavingSum, goalUsedEntries, goalUsedSum, loanTotalPrincipal } from '../domain/finance.js?v=61';
import { loanChargeAt, loanDateIn, loanMonths, loanPayDay, loanRemainingTotal, loanRepayEnd, loanRowsOn, loansOf } from '../domain/loans.js?v=61';

/* ───────────── 🏦 부채현황 (📈 투자 안 · 주식투자 아래) ───────────── */
export function loanStatusOf(l, ym) {
  const end = loanRepayEnd(l);
  const c = loanChargeAt(l, ym);
  if (end && ym > end) return { key: 'done', label: '완납', pill: 'past', pct: 100, month: 0, charge: null };
  if (c && c.status === 'repay') {
    return { key: 'repay', label: `상환 ${c.idx + 1}/${c.months}개월`, pill: 'saving', pct: Math.round((c.idx + 1) / c.months * 100), month: c.principal + c.interest, charge: c };
  }
  return { key: 'defer', label: '거치 중', pill: 'plan', pct: 0, month: (c && c.interest) || 0, charge: c };
}
/* 원금상환 첫 달·마지막 달에 실제로 나가는 금액(원금+이자) — 카드에 '월 ₩60,000 → ₩50,167'로 보여준다
   값은 저장하지 않고 회차의 원금·금리·개월수를 고칠 때마다 다음 그리기에서 다시 계산한다 */
export function loanPayRange(l) {
  if (!l || !isYM(l.repayStart)) return null;
  const first = loanChargeAt(l, l.repayStart);
  if (!first || first.status !== 'repay' || first.months < 1) return null;
  const end = loanRepayEnd(l);
  const lastCharge = end ? loanChargeAt(l, end) : null;
  const last = lastCharge && lastCharge.status === 'repay' ? lastCharge : first;
  return {
    first, last, end,
    firstTotal: first.principal + first.interest,
    lastTotal: last.principal + last.interest,
    months: first.months,
  };
}
export function loanRoundHtml(l, thisYm, bankDefer) {
  const s = loanStatusOf(l, thisYm);
  const n = loanMonths(l);
  const pay = loanPayRange(l);
  const payRow = pay ? `<div class="loan-pay">
        <dt>월 상환액${pay.months > 1 ? ' <span>첫 달 → 마지막 달</span>' : ''}</dt>
        <dd>
          <b>₩${won(pay.firstTotal)}</b>${pay.months > 1 ? `<i class="lp-arrow">→</i><b>₩${won(pay.lastTotal)}</b>` : ''}
          <span class="lp-note">원금 ₩${won(pay.first.principal)} + 이자 · ${pay.months}개월</span>
        </dd>
      </div>` : '';
  return `<div class="loan-card" data-loan="${esc(l.id)}">
    <div class="loan-top">
      <b class="loan-round">${esc(l.round)}회차</b>
      <span class="loan-amt">₩${won(l.principal)}</span>
      <span class="loan-rate">연 ${(Number(l.rate || LOAN_RATE) * 100).toFixed(1)}%</span>
      <span class="dday-pill ${s.pill}">${s.label}</span>
      <span class="loan-acts">
        <button class="icon-x" data-act="loan-edit" data-id="${esc(l.id)}" title="수정">✏️</button>
        <button class="icon-x" data-act="loan-del" data-id="${esc(l.id)}" title="삭제">✕</button>
      </span>
    </div>
    <dl class="loan-meta">
      <div><dt>대출일</dt><dd>${fmtDot(l.startDate)}</dd></div>
      <div><dt>거치 종료</dt><dd>${fmtDot(l.deferEnd)}</dd></div>
      <div><dt>원금상환 시작</dt><dd>${fmtDot(l.repayStart)}</dd></div>
      <div><dt>만기(완납)</dt><dd>${fmtDot(loanRepayEnd(l))}</dd></div>
      ${payRow}
    </dl>
    <div class="loan-bar">
      <div class="progress"><i style="width:${s.pct}%"></i></div>
      <span>${s.key === 'done' ? '완납' : s.key === 'repay' ? `${s.pct}% · ${n}개월 중` : `거치 중 · ${n}개월 상환 예정`}</span>
    </div>
    ${!bankDefer && s.month ? `<div class="loan-month">이번 달 ₩${won(s.month)} <span class="muted">${s.key === 'repay' ? '원금+이자' : '이자만'}</span></div>` : ''}
  </div>`;
}
export function debtSectionHtml() {
  const L = loansOf();
  const rounds = (L && L.rounds) || [];
  const charges = (L && L.deferCharges) || [];
  if (!rounds.length && !charges.length) return '';
  const thisYm = todayISO().slice(0, 7);
  const bankDefer = !!(L.deferEnd && isYM(L.deferEnd) && thisYm <= L.deferEnd);
  const total = loanTotalPrincipal();
  const remaining = loanRemainingTotal(thisYm);
  const payDate = loanDateIn(thisYm);
  const monthRows = loanRowsOn(payDate);
  const monthTotal = monthRows.reduce((s, r) => s + r.amount, 0);
  const nextStart = rounds.map(l => l.repayStart).filter(isYM).sort().find(v => v > thisYm) || '';
  const deferSum = charges.reduce((s, c) => s + (Number(c.amount) || 0), 0);
  const sorted = rounds.slice().sort((a, b) => (Number(a.round) || 0) - (Number(b.round) || 0));
  const paySub = !monthRows.length
    ? (L.startMonth && thisYm < L.startMonth ? `${fmtDot(L.startMonth)}부터 시작` : '이번 달 납부 없음')
    : `${fmtDot(payDate)} · ${monthRows.length}건 ${bankDefer ? '거치기간 이자' : '(원금+이자)'}`;
  /* 이번 달(11월)처럼 아직 시작 전이면 ₩0 대신 다음 납부를 보여준다 */
  const upcomingYm = (!monthRows.length && L.startMonth && isYM(L.startMonth) && thisYm < L.startMonth) ? L.startMonth : '';
  const upcomingRows = upcomingYm ? loanRowsOn(loanDateIn(upcomingYm)) : [];
  const upcomingTotal = upcomingRows.reduce((s, r) => s + r.amount, 0);
  const payLabel = upcomingYm ? `다음 납부 (${Number(upcomingYm.slice(5, 7))}월)` : '이번 달 납부';
  const payValue = upcomingYm ? upcomingTotal : monthTotal;
  const payNote = upcomingYm
    ? `${fmtDot(loanDateIn(upcomingYm))} · ${upcomingRows.length}건 거치기간 이자`
    : paySub;
  return `
    <section class="sec">
      <div class="sec-head">
        <h3><span class="em">🏦</span>부채현황</h3>
        <span class="sec-count">${sorted.length}건</span>
        <span class="sec-note">햇살론유스 · 총 원금 ₩${won(total)}</span>
      </div>
      <div class="stat-row debt">
        <div class="stat plan"><div class="k">${payLabel}</div><div class="v">₩${won(payValue)}</div><div class="stat-sub">${payNote}</div></div>
        <div class="stat"><div class="k">남은 원금</div><div class="v">₩${won(remaining)}</div><div class="stat-sub">${fmtDot(thisYm)} 기준 · 총 원금 ₩${won(total)}</div></div>
        <div class="stat income"><div class="k">첫 원금상환</div><div class="v">${nextStart ? fmtDot(nextStart) : '상환 중'}</div><div class="stat-sub">거치 끝나고 다음 달부터</div></div>
      </div>
      <div class="row-list">${sorted.map(l => loanRoundHtml(l, thisYm, bankDefer)).join('')}</div>
      ${charges.length ? `<div class="loan-card loan-defer-card">
        <div class="loan-top">
          <b class="loan-round">거치기간 이자</b>
          <span class="loan-amt">₩${won(deferSum)}<small> /월</small></span>
          <span class="loan-rate">${fmtDot(L.startMonth)} ~ ${fmtDot(L.deferEnd)}</span>
        </div>
        <div class="row-list">${charges.map(c => `<div class="drow">
          <span class="grow">${esc(c.name)}</span>
          <span class="dday-pill plan">₩${won(c.amount)}</span>
          <button class="icon-x" data-act="loan-defer-edit" data-id="${esc(c.id)}" title="수정">✏️</button>
        </div>`).join('')}</div>
      </div>` : ''}
      <div class="hint" style="font-size:12px;color:#a2b3c0;line-height:1.6">매달 <b>${loanPayDay()}일</b> 납부액이 가계부에 자동으로 잡혀요(지출 상세 도넛 ‘대출·이자’). 거치기간에는 은행별 이자만, 거치가 끝난 다음 달부터는 <b>원금균등분할상환</b>으로 원금+이자가 함께 나가요. 금액은 저장하지 않고 열어볼 때마다 계산해요.</div>
    </section>`;
}

/* ───────────── 📈 투자 modal (재무목표 · 주식투자) ───────────── */
/* 재무목표 카드 아래 작은 '모은 돈 사용' 메모 — 금액은 깎지 않고, 꺼내 쓴 내역을 하나도 빠짐없이 보여준다
   헤더 오른쪽에는 이 목표에 남은 돈(모은 금액 − 사용 합계)을 함께 적는다. 모은 금액·달성률은 그대로 둔다 */
export function goalUseNoteHtml(list, sum, saved) {
  const rows = (list || []);
  const remaining = (Number(saved) || 0) - (Number(sum) || 0);
  return `<div class="goal-use">
    <div class="gu-head">
      <span class="gu-sum">💸 모은 돈 사용 · 총 −₩${won(sum)}</span>
      <span class="gu-left${remaining < 0 ? ' neg' : ''}">남은 돈 ${remaining < 0 ? '−' : ''}₩${won(Math.abs(remaining))}</span>
    </div>
    ${rows.map(e => `<div class="gu-row">
      <span class="gu-date">${fmtDateShort(e.date)}</span>
      <span class="gu-name">${esc(e.title || '지출')}</span>
      <span class="gu-amt">−₩${won(amtOf(e))}</span>
    </div>`).join('')}
  </div>`;
}
export function renderInvestModal() {
  const allGoals = (state.finance.goals || []).filter(Boolean);
  /* 진행 중인 목표 / 종료(보관)한 목표 — 종료는 삭제가 아니라서 기록(g.saved·저축·사용)은 그대로 남는다 */
  const goals = allGoals.filter(g => !g.archivedAt);
  const archived = allGoals.filter(g => !!g.archivedAt);
  const L = GOAL_ARCHIVE_LABEL;
  const invest = state.finance.invest;
  /* 모은 금액 = 직접 적은 saved + 가계부 '[목표] 이름' 저축 전부(오늘·과거·미래 날짜 모두)
     상단 요약·달성률은 진행 중인 목표만 센다 (종료한 목표는 완료된 자금이라 빠진다) */
  const savedSum = goals.reduce((s, g) => s + goalSavedTotal(g), 0);
  const targetSum = goals.reduce((s, g) => s + (Number(g.target) || 0), 0);
  const goalPct = targetSum > 0 ? Math.min(100, Math.round(savedSum / targetSum * 100)) : 0;
  const archivedHtml = archived.length ? `<div class="goal-arch">
      <button class="goal-arch-toggle" data-act="fgoal-arch-toggle" aria-expanded="${ui.goalArchOpen ? 'true' : 'false'}">
        <span class="ga-title">🗂 ${esc(L.section)} <b>(${archived.length}개)</b></span>
        <span class="ga-arrow">${ui.goalArchOpen ? '▴' : '▾'}</span>
      </button>
      <div class="goal-arch-list"${ui.goalArchOpen ? '' : ' hidden'}>
        ${archived.map(g => {
          const total = goalSavedTotal(g), usedSum = goalUsedSum(g);
          return `<div class="goal-arch-row" data-id="${esc(g.id)}">
            <div class="ga-top"><span class="ga-name">${esc(g.name)}</span></div>
            <div class="ga-meta">${esc(L.rowDate)}: ${fmtDot(g.archivedAt)} · 모은 금액 ₩${won(total)} · 사용 ₩${won(usedSum)}</div>
            <div class="ga-note">지난 저축·사용 기록은 그대로 보관 · 사용 완료한 달 다음 달부터 저축·투자 상세에서 숨겨요</div>
            <div class="ga-acts">
              <button class="mini-btn wide" data-act="fgoal-unarchive" data-id="${esc(g.id)}">↩ ${esc(L.reopen)}</button>
              <button class="mini-btn wide danger" data-act="fgoal-del" data-id="${esc(g.id)}">🗑 ${esc(L.remove)}</button>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>` : '';
  return `
    <div class="stat-row">
      <div class="stat"><div class="k">재무목표</div><div class="v">${goals.length}<small>개</small></div></div>
      <div class="stat plan"><div class="k">모은 금액</div><div class="v">₩${won(savedSum)}</div></div>
      <div class="stat income"><div class="k">목표 달성률</div><div class="v">${goalPct}<small>%</small></div></div>
    </div>

    <section class="sec">
      <div class="sec-head"><h3><span class="em">🏦</span>재무목표</h3><span class="sec-count">${goals.length}</span><span class="sec-note">목표 ₩${won(targetSum)}</span></div>
      ${goals.length ? goals.map(g => {
        const target = Number(g.target) || 0, fromBook = goalSavingSum(g), saved = goalSavedTotal(g);
        const pct = target > 0 ? Math.min(100, Math.round(saved / target * 100)) : 0;
        const left = g.deadline ? daysBetween(todayISO(), g.deadline) : null;
        /* 모은 돈 사용은 시간순 — 가장 오래된 날짜가 맨 위(과거 날짜도 그대로). 같은 날짜는 id 순으로 안정 유지 */
        const used = goalUsedEntries(g).slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.id || '').localeCompare(String(b.id || '')));
        const usedSum = used.reduce((s, e) => s + amtOf(e), 0);
        return `<div class="goal-card">
          <div class="goal-top">
            <span class="goal-name">${esc(g.name)}</span>
            <span class="goal-amt">₩${won(saved)} / ₩${won(target)}</span>
            <span class="goal-pct">${pct}%</span>
          </div>
          <div class="progress"><i style="width:${pct}%"></i></div>
          ${fromBook ? `<div class="goal-from">🏦 가계부 저축 ＋₩${won(fromBook)} 포함</div>` : ''}
          <div class="goal-bot">
            <span>${g.deadline ? `기한 ${fmtDateShort(g.deadline)}${left != null ? ` · ${left >= 0 ? left + '일 남음' : Math.abs(left) + '일 지남'}` : ''}` : '기한 없음'}</span>
            <span class="goal-acts">
              <button class="goal-done-btn" data-act="fgoal-archive" data-id="${esc(g.id)}">✓ ${esc(L.action)}</button>
              <button class="icon-x" data-act="fgoal-edit" data-id="${esc(g.id)}">✏️</button>
              <button class="icon-x" data-act="fgoal-del" data-id="${esc(g.id)}">✕</button>
            </span>
          </div>
          ${usedSum ? goalUseNoteHtml(used, usedSum, saved) : ''}
        </div>`;
      }).join('') : '<div class="empty">목표를 세워보면 진행률이 여기에 차곡차곡 쌓여요</div>'}
      ${archivedHtml}
      <form class="add-form" data-form="fgoal">
        ${F_CELL('목표 이름', '<input class="in" name="name" placeholder="예: 비상금 300만" maxlength="40" required>', 'w2')}
        ${F_CELL('목표 금액', '<input class="in num" name="target" inputmode="numeric" placeholder="0" required>')}
        ${F_CELL(`현재 모은 금액 ${F_OPT}`, '<input class="in num" name="saved" inputmode="numeric" placeholder="0">')}
        ${F_DATE(`기한 ${F_OPT}`, 'name="deadline"')}
        <button class="btn primary" type="submit">추가</button>
      </form>
    </section>

    <section class="sec">
      <div class="sec-head"><h3><span class="em">📈</span>주식투자</h3><span class="sec-count">${invest.length}</span><span class="sec-note">종목·주제 메모</span></div>
      ${invest.length ? `<div class="row-list">${invest.map(v => `
        <div class="drow">
          <span class="tag ${v.stance === '매수검토' ? 'soon' : ''}">${esc(v.stance)}</span>
          <span class="grow"><b>${esc(v.name)}</b>${v.memo ? ` <span class="muted">${esc(v.memo)}</span>` : ''}</span>
          <button class="icon-x" data-act="invest-edit" data-id="${v.id}">✏️</button>
          <button class="icon-x" data-act="invest-del" data-id="${v.id}">✕</button>
        </div>`).join('')}</div>` : '<div class="empty">관심 종목·주제를 메모처럼 모아둘 수 있어요</div>'}
      <form class="add-form" data-form="invest">
        ${F_CELL('종목·주제', '<input class="in" name="name" placeholder="예: 배당주 ETF" maxlength="40" required>', 'w2')}
        ${F_CELL('판단', '<select class="in" name="stance"><option>관망</option><option>매수검토</option><option>보유</option></select>')}
        ${F_CELL(`메모 ${F_OPT}`, '<input class="in" name="memo" placeholder="왜 관심을 갖게 됐는지" maxlength="80">', 'full')}
        <button class="btn primary" type="submit">추가</button>
      </form>
    </section>
    ${debtSectionHtml()}`;
}
