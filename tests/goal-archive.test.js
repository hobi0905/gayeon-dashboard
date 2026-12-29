/* 재무목표 사용 완료(보관) 테스트 — v=61
   · '사용 완료'는 삭제가 아니라 archivedAt('YYYY-MM-DD')만 적는 보관 — 지출 기록을 만들지 않는다
   · 종료한 달까지(prefix <= 종료월)는 기존 금액·저축·사용 기록이 저축·투자 상세에 그대로 보이고
     그 다음 달(prefix > 종료월)부터 savingCarryover·savingCategoryGroups·상세 내역·상단 합계에서 빠진다
   · 잔액이 0원이 돼도 자동으로 종료되지 않는다
   · '다시 열기'는 archivedAt만 지워 진행 중 목표·이월로 되돌린다
   · 종료된 목표는 새 '모은 돈 사용'·저축 카테고리 고르기에서 빠진다
   실행: NODE_PATH=<repo>/node_modules node tests/goal-archive.test.js */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const { loadAppSource } = require('./harness');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const app = loadAppSource();

let pass = 0, fail = 0;
const results = [];
function ok(cond, name, extra) {
  if (cond) { pass++; results.push(`  ✅ ${name}`); }
  else { fail++; results.push(`  ❌ ${name}${extra !== undefined ? ' — ' + extra : ''}`); }
}

async function makeDom() {
  const dom = new JSDOM(html, {
    url: 'https://hobi0905.github.io/gayeon-dashboard/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const w = dom.window;
  w.HTMLCanvasElement.prototype.getContext = () => null;
  w.TextEncoder = TextEncoder;
  w.TextDecoder = TextDecoder;
  w.fetch = () => Promise.reject(new Error('no network in test'));
  w.scrollTo = () => {};
  w.eval(app);
  return new Promise(res => setTimeout(() => res(w), 80));
}

const pad = n => String(n).padStart(2, '0');

(async () => {
  const w = await makeDom();
  const doc = w.document;
  const $ = s => doc.querySelector(s);
  const $$ = s => Array.from(doc.querySelectorAll(s));
  const click = el => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  const tick = () => new Promise(r => setTimeout(r, 0));
  const fld = (root, name) => root.querySelector(`[name="${name}"]`);
  const GD = w.__GD;
  const st = GD.state;
  const L = GD.GOAL_ARCHIVE_LABEL;
  ok(!!L && typeof L.action === 'string' && typeof L.section === 'string', '라벨 설정 GOAL_ARCHIVE_LABEL 한 곳에서 온다', JSON.stringify(L));

  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth() + 1;
  const cm = `${y}-${pad(m)}`;
  const todayDS = `${cm}-${pad(now.getDate())}`;
  const d1 = new Date(y, m, 1);                        /* 다음 달 */
  const ncm = `${d1.getFullYear()}-${pad(d1.getMonth() + 1)}`;
  const d2 = new Date(y, m + 1, 1);                    /* 2개월 뒤 */
  const fcm = `${d2.getFullYear()}-${pad(d2.getMonth() + 1)}`;
  const d3 = new Date(y, m + 2, 1);                    /* 3개월 뒤 */
  const mcm = `${d3.getFullYear()}-${pad(d3.getMonth() + 1)}`;
  const fmtDot = s => String(s).slice(0, 10).replace(/-/g, '.');
  const archDate = `${ncm}-20`;                        /* 서울 여행 자금 종료일 (다음 달 20일) */

  /* ───────────── 데이터 준비 ───────────── */
  const baseExpenses = [
    { id: 's1', date: `${cm}-05`, type: 'saving', title: '서울 여행 자금', cat: '[목표] 서울 여행 자금', amount: 150000, memo: '' },
    { id: 's2', date: `${cm}-15`, type: 'saving', title: '서울 여행 자금', cat: '[목표] 서울 여행 자금', amount: 100000, memo: '' },
    { id: 's3', date: `${cm}-15`, type: 'saving', title: '고시원 대비금', cat: '[목표] 고시원 대비금', amount: 400000, memo: '' },
    { id: 'u1', date: `${cm}-26`, type: 'expense', title: '마운자로 처방', cat: '의료·건강·피트니스', amount: 310000, fromGoalId: 'g1' },
    { id: 's4', date: `${ncm}-05`, type: 'saving', title: '고시원 대비금', cat: '[목표] 고시원 대비금', amount: 300000, memo: '' },
    { id: 's5', date: `${ncm}-15`, type: 'saving', title: '서울 여행 자금', cat: '[목표] 서울 여행 자금', amount: 50000, memo: '' },
    { id: 'u2', date: `${ncm}-21`, type: 'expense', title: '고시원 입실료', cat: '주거·통신', amount: 610000, fromGoalId: 'g1' },
    { id: 's6', date: `${fcm}-05`, type: 'saving', title: '고시원 대비금', cat: '[목표] 고시원 대비금', amount: 600000, memo: '' },
    /* 종료한 목표(서울 여행 자금)의 다음 달 이후 원장 기록 — 숨겨져야 하는지 확인용 */
    { id: 's7', date: `${fcm}-10`, type: 'saving', title: '서울 여행 자금', cat: '[목표] 서울 여행 자금', amount: 200000, memo: '' },
    { id: 'u3', date: `${fcm}-12`, type: 'expense', title: '서울 여행 사용', cat: '기타', amount: 30000, fromGoalId: 'g2' },
    { id: 'u4', date: `${mcm}-23`, type: 'expense', title: '고시원 입실료', cat: '주거·통신', amount: 460000, fromGoalId: 'g1' },
  ];
  st.finance.goals = [
    { id: 'g1', name: '고시원 대비금', target: 2500000, saved: 300000, deadline: '' },
    { id: 'g2', name: '서울 여행 자금', target: 300000, saved: 55000, deadline: '' },
  ];
  st.finance.expenses = baseExpenses.map(e => Object.assign({}, e));
  GD.ui.finMonth = new Date(y, m - 1, 1);
  GD.ui.finSel = todayDS;
  GD.ui.goalArchOpen = false;
  GD.renderAll();

  /* ───────────── 1. 투자 탭 — 활성 목표 카드의 종료 버튼 ───────────── */
  console.log('▸ 투자 탭 — 목표 종료 버튼·종료 처리 창');
  click($('[data-act="open-invest"]'));
  await tick();
  const goalCards = () => $$('#modalBody .goal-card');
  const cardOf = name => goalCards().find(c => c.textContent.includes(name));
  ok(goalCards().length === 2, '처음엔 활성 목표 2장', goalCards().length);
  const archBtn = cardOf('서울 여행 자금').querySelector('[data-act="fgoal-archive"]');
  ok(!!archBtn && archBtn.textContent.includes(L.action), '활성 목표 카드에 종료 버튼', archBtn && archBtn.textContent);
  ok(!!cardOf('서울 여행 자금').querySelector('[data-act="fgoal-edit"]') && !!cardOf('서울 여행 자금').querySelector('[data-act="fgoal-del"]'),
    '수정·삭제 버튼은 그대로');
  ok(!$('#modalBody .goal-arch'), '종료된 목표가 없으면 종료된 목표 보기 영역 없음');

  const expCount0 = st.finance.expenses.length;
  click(archBtn);
  await tick();
  let pr = doc.querySelector('.prompt');
  ok(!!pr && pr.querySelector('h4').textContent.includes(L.promptTitle) && pr.querySelector('h4').textContent.includes('서울 여행 자금'),
    '종료 처리 창이 목표 이름과 함께 열림', pr && pr.querySelector('h4').textContent);
  const dateInputs = pr.querySelectorAll('input[type="date"]');
  ok(dateInputs.length === 1 && dateInputs[0].name === 'archivedAt', '종료 처리 창에는 날짜 칸 하나만', dateInputs.length);
  ok(dateInputs[0].value === todayDS, '종료(다 쓴) 날짜 기본값은 오늘', dateInputs[0].value);
  ok(dateInputs[0].closest('label').textContent.includes(L.dateLabel), '날짜 칸 라벨 = 종료(다 쓴) 날짜', dateInputs[0].closest('label').textContent);
  ok(pr.querySelectorAll('input[type="radio"],select').length === 0, '정산 방식 선택 없음(그대로 종료만)');
  ok(pr.querySelector('[data-x="ok"]').textContent.trim() === L.confirmText, '확인 버튼 이름', pr.querySelector('[data-x="ok"]').textContent);
  ok(pr.querySelectorAll('.pf').length === 1, '입력 칸은 날짜 1개뿐');
  ok(/지출 기록 없이/.test(pr.querySelector('p').textContent) && /다음 달부터 숨겨/.test(pr.querySelector('p').textContent), '완료 처리 안내 문구 (지출 기록 없이 · 선택한 달까지 보이고 다음 달부터 숨김)', pr.querySelector('p').textContent);

  /* 취소하면 아무 일도 없다 */
  click(pr.querySelector('[data-x="cancel"]'));
  await tick();
  ok(!st.finance.goals.find(g => g.id === 'g2').archivedAt && !doc.querySelector('.prompt'), '취소하면 종료되지 않음');

  /* 날짜를 골라 종료 처리 */
  click(cardOf('서울 여행 자금').querySelector('[data-act="fgoal-archive"]'));
  await tick();
  pr = doc.querySelector('.prompt');
  fld(pr, 'archivedAt').value = archDate;
  click(pr.querySelector('[data-x="ok"]'));
  await tick();
  const g2 = st.finance.goals.find(g => g.id === 'g2');
  ok(g2.archivedAt === archDate, '목표에 archivedAt이 종료 날짜로 저장됨', g2.archivedAt);
  ok(st.finance.expenses.length === expCount0 && !st.finance.expenses.some(e => String(e.date) === archDate || /정산/.test(e.title || '')),
    '종료 처리로 지출 기록을 만들지 않음', st.finance.expenses.length);
  ok(!('settleMode' in g2) && !('settleTxId' in g2), '정산 방식·정산 거래 필드를 남기지 않음', JSON.stringify(g2));
  ok(goalCards().length === 1 && !cardOf('서울 여행 자금') && !!cardOf('고시원 대비금'), '종료한 목표는 활성 목록에서 빠짐');
  const invStats = () => $$('#modalBody .stat-row')[0].querySelectorAll('.stat').length
    ? Array.from($$('#modalBody .stat-row')[0].querySelectorAll('.stat')).map(s => s.querySelector('.v').textContent.trim())
    : [];
  const sAfter = invStats();
  ok(sAfter[0] === '1개', '상단 재무목표 개수는 진행 중인 목표만 (1개)', sAfter.join(' / '));
  ok(sAfter[1] === '₩1,600,000', '상단 모은 금액은 진행 중인 목표만 (고시원 300,000 + 저축 1,300,000)', sAfter[1]);
  ok(sAfter[2] === '64%', '목표 달성률도 진행 중인 목표만 (1,600,000 / 2,500,000 = 64%)', sAfter[2]);
  ok($('#modalBody .sec-head .sec-count').textContent.trim() === '1', '재무목표 머리 개수도 1');
  ok($('#modalBody .sec-head .sec-note').textContent.includes('₩2,500,000'), '머리 목표 합계도 진행 중 목표만', $('#modalBody .sec-head .sec-note').textContent);

  /* ───────────── 2. 접힌 '종료된 목표 보기' — 기본 접힘·펼치기 ───────────── */
  console.log('▸ 종료된 목표 보기 — 기본 접힘 · 펼치면 종료일·기록 요약·다시 열기/완전 삭제');
  const archToggle = () => $('#modalBody .goal-arch-toggle');
  const archList = () => $('#modalBody .goal-arch-list');
  ok(!!archToggle() && archToggle().textContent.includes(L.section) && archToggle().textContent.includes('(1개)'),
    '종료된 목표 보기 (1개) 토글', archToggle() && archToggle().textContent.replace(/\s+/g, ' ').trim());
  ok(archToggle().getAttribute('aria-expanded') === 'false' && archList().hidden === true, '기본은 접힌 상태');
  click(archToggle());
  await tick();
  ok(archToggle().getAttribute('aria-expanded') === 'true' && archList().hidden === false, '누르면 펼쳐짐');
  const archRow = () => $('#modalBody .goal-arch-row');
  ok(!!archRow() && archRow().querySelector('.ga-name').textContent.trim() === '서울 여행 자금', '종료된 목표 이름');
  ok(archRow().querySelector('.ga-meta').textContent.includes(`${L.rowDate}: ${fmtDot(archDate)}`), '사용 완료 날짜 표시', archRow().querySelector('.ga-meta').textContent);
  ok(archRow().querySelector('.ga-meta').textContent.includes('모은 금액 ₩555,000') && archRow().querySelector('.ga-meta').textContent.includes('사용 ₩30,000'),
    '모은 금액·사용 합계 요약 (기존 55,000 + 저축 500,000 = 555,000 · 사용 30,000)', archRow().querySelector('.ga-meta').textContent);
  const unBtn = archRow().querySelector('[data-act="fgoal-unarchive"]');
  const delBtn = archRow().querySelector('[data-act="fgoal-del"]');
  ok(!!unBtn && unBtn.textContent.includes(L.reopen), '다시 열기 버튼', unBtn && unBtn.textContent.trim());
  ok(!!delBtn && delBtn.textContent.includes(L.remove), '완전 삭제 버튼', delBtn && delBtn.textContent.trim());
  ok(!!goalCardScrollOrder(), '종료된 목표 보기는 활성 목표 목록 아래에 위치');
  function goalCardScrollOrder() {
    const cards = goalCards();
    const last = cards[cards.length - 1];
    return !!(last && archToggle() && (last.compareDocumentPosition(archToggle()) & w.Node.DOCUMENT_POSITION_FOLLOWING));
  }

  /* ───────────── 3. 고르기 목록에서 종료된 목표 제외 ───────────── */
  console.log('▸ 종료된 목표는 새 모은 돈 사용·저축 카테고리 고르기에서 빠진다');
  const savingCats = GD.savingCatOptions();
  ok(savingCats.includes('[목표] 고시원 대비금') && !savingCats.includes('[목표] 서울 여행 자금'),
    '저축 카테고리 고르기에서 종료된 목표 제외', savingCats.join(','));
  ok(!GD.catOptionsFor('saving').includes('[목표] 서울 여행 자금'), 'catOptionsFor(saving)에서도 제외');
  click($('[data-act="modal-close"]'));
  await tick();
  GD.ui.finMonth = new Date(y, m - 1, 1);
  GD.ui.finSel = todayDS;
  click($('[data-act="open-finance"]'));
  await tick();
  const goalSel = fld($('#modalBody [data-form="expense"]'), 'fromGoalId');
  ok(!!goalSel, '가계부 지출 폼의 모은 돈 사용 칸');
  const optNames = Array.from(goalSel.options).map(o => o.textContent.trim());
  const optVals = Array.from(goalSel.options).map(o => o.value);
  ok(optNames.length === 2 && optNames[0] === '안 함 (일반 지출)' && optNames[1] === '고시원 대비금' && !optVals.includes('g2'),
    '새 지출의 모은 돈 사용 고르기에서 종료된 목표 제외', optNames.join(','));

  /* 기존 '모은 돈 사용' 기록을 수정할 때는 그 목표가 선택지에 남는다 */
  GD.ui.finMonth = new Date(d2.getFullYear(), d2.getMonth(), 1);
  GD.ui.finSel = `${fcm}-12`;
  GD.renderAll();
  await tick();
  const usedRow = $$('#modalBody .drow').find(r => r.textContent.includes('서울 여행 사용'));
  ok(!!usedRow, '다음 달 패널에 기존 모은 돈 사용 기록 표시');
  click(usedRow.querySelector('[data-act="exp-edit"]'));
  await tick();
  pr = doc.querySelector('.prompt');
  const sel2 = fld(pr, 'fromGoalId');
  ok(!!sel2 && Array.from(sel2.options).some(o => o.value === 'g2') && sel2.value === 'g2', '기존 사용 기록을 수정할 땐 종료된 목표도 선택지에 남음');
  click(pr.querySelector('[data-x="cancel"]'));
  await tick();

  /* ───────────── 4. 저축·투자 상세 — 종료한 달까지 보이고 그 다음 달부터 숨김 ───────────── */
  console.log('▸ 저축·투자 상세 — 종료한 달(2027-01)까지 기록 유지, 다음 달(2027-02)부터 숨김');
  const cOf = (arr, key) => arr.find(x => x.key === key) || null;
  const carNow = GD.savingCarryover(cm);
  const carArchMonth = GD.savingCarryover(ncm);
  const carNext = GD.savingCarryover(fcm);
  const carLast = GD.savingCarryover(mcm);
  ok(cOf(carNow, 'goal:g2') && cOf(carNow, 'goal:g2').base === 55000 && cOf(carNow, 'goal:g2').carry === 0,
    '종료 전 달: 서울 여행 자금 기존 55,000 그대로', JSON.stringify(cOf(carNow, 'goal:g2')));
  ok(cOf(carArchMonth, 'goal:g2') && cOf(carArchMonth, 'goal:g2').base === 55000 && cOf(carArchMonth, 'goal:g2').carry === 250000,
    '종료한 달: 서울 여행 자금 기존 55,000 + 이월 250,000 그대로', JSON.stringify(cOf(carArchMonth, 'goal:g2')));
  ok(!cOf(carNext, 'goal:g2'), '종료 다음 달: savingCarryover에서 서울 여행 자금 제외', JSON.stringify(carNext.map(r => r.key)));
  ok(!cOf(carLast, 'goal:g2'), '그 뒤 달(mcm): 서울 여행 자금 이월(종료월 이후 저축 50,000·다음 달 저축 200,000·사용 30,000)도 통째로 제외', JSON.stringify(carLast.map(r => r.key)));
  ok(cOf(carNext, 'goal:g1').base === 300000 && cOf(carNext, 'goal:g1').carry === -220000,
    '종료 다음 달: 진행 중 목표(고시원) 이월은 그대로 (300,000 + 90,000 − 310,000 = −220,000)', JSON.stringify(cOf(carNext, 'goal:g1')));
  ok(cOf(carLast, 'goal:g1').base === 300000 && cOf(carLast, 'goal:g1').carry === 380000,
    '그 뒤 달: 고시원 이월 380,000 (종료된 목표의 다음 달 기록은 섞이지 않음)', JSON.stringify(cOf(carLast, 'goal:g1')));

  const sumCells = () => $$('#modalBody .fd-sum .fs-cell').map(c => ({
    k: c.querySelector('.fs-k').childNodes[0].textContent.trim(),
    v: c.querySelector('.fs-v').textContent.trim(),
    cls: c.className,
  }));
  const sumCarry = () => { const e = $('#modalBody .fd-sum-carry'); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
  const gRows = () => $$('#modalBody .fd-goal-row').map(r => ({
    name: r.querySelector('.fg-name').textContent.trim(),
    rem: r.querySelector('.fg-rem').textContent.trim(),
    brk: r.querySelector('.fg-break').textContent.trim(),
  }));
  const sRows = () => $$('#modalBody .fd-row');
  const legendLbs = () => $$('#modalBody .chart-legend .lb').map(e => e.textContent.trim());
  const openSavingDetail = async () => { click($('#modalBody .stat.saving')); await tick(); };
  const backToFinance = async () => { click($('[data-act="modal-close"]')); await tick(); };
  const gotoMonth = async target => { /* finance modal 기준 target 'YYYY-MM' */ GD.ui.finMonth = new Date(Number(target.slice(0, 4)), Number(target.slice(5, 7)) - 1, 1); GD.renderAll(); await tick(); };

  /* 2027-02 (fcm) — 종료 다음 달: 서울 여행 자금이 어디에도 없고 합계가 서로 맞는다 */
  await gotoMonth(fcm);
  await openSavingDetail();
  ok(/저축·투자 상세/.test($('#modalTitle').textContent), '저축·투자 상세 열림');
  const cNext = sumCells();
  ok(cNext[0].v === '+₩600,000' && cNext[1].v === '₩0', '종료 다음 달 요약: 저축 +₩600,000 · 모은 돈 사용 ₩0 (숨긴 목표의 사용 30,000도 빠짐)',
    `${cNext[0].v} / ${cNext[1].v}`);
  ok(cNext[2].v === '₩680,000' && !/neg/.test(cNext[2].cls), '종료 다음 달 누적 잔액 = 기존·이월 80,000 + 600,000 = ₩680,000', JSON.stringify(cNext[2]));
  ok(sumCarry() === '기존·이월 ₩80,000 포함', '이월 줄도 고시원 몫만 (기존 300,000 + 이월 −220,000)', sumCarry());
  const gNext = gRows();
  ok(gNext.length === 1 && gNext[0].name === '[목표] 고시원 대비금' && !gNext.some(g => g.name.includes('서울 여행')),
    '목표·카테고리별 남은 금액에서 서울 여행 자금 제외', gNext.map(g => g.name).join(' / '));
  ok(gNext[0].rem === '₩680,000' && gNext[0].brk === '기존·이월 ₩80,000 · 저축 +₩600,000 · 사용 −₩0', '고시원 줄 = 기존·이월 80,000 + 저축 600,000 = ₩680,000', JSON.stringify(gNext[0]));
  ok(sRows().length === 1 && sRows()[0].querySelector('.fd-title').textContent.trim() === '고시원 대비금',
    '상세 내역에서도 숨긴 목표의 저축·사용 행 제외 (고시원 저축 1건만)', sRows().map(r => r.querySelector('.fd-title').textContent.trim()).join(','));
  ok(legendLbs().join(',') === '[목표] 고시원 대비금', '도넛 범례에도 서울 여행 자금 없음', legendLbs().join(','));
  ok(GD.financeMonthItems('saving').length === 1, '가계부 저축 카드 상단 집계용 financeMonthItems에서도 제외');
  ok(GD.financeSavingMonthDetail().savedSum === 600000 && GD.financeSavingMonthDetail().usedSum === 0 && GD.financeSavingMonthDetail().cumulative === 680000,
    'financeSavingMonthDetail 합계도 일관 (600,000 · 0 · 680,000)', JSON.stringify((({ savedSum, usedSum, cumulative }) => ({ savedSum, usedSum, cumulative }))(GD.financeSavingMonthDetail())));
  ok(GD.financeSavingMonthDetail().groups.reduce((s, g) => s + g.remaining, 0) === GD.financeSavingMonthDetail().cumulative,
    '상단 누적 잔액 = 목표별 남은 금액 합계 (합계 불일치 없음)');

  /* 2027-03 (mcm) — 그 뒤 달도 계속 숨김 */
  await backToFinance();
  await gotoMonth(mcm);
  await openSavingDetail();
  const cLast = sumCells();
  ok(cLast[0].v === '₩0' && cLast[1].v === '−₩460,000' && cLast[2].v === '₩220,000', '2027-03 요약: 저축 0 · 사용 −460,000 · 누적 잔액 ₩220,000 (기존·이월 680,000 − 460,000)', `${cLast[0].v} / ${cLast[1].v} / ${cLast[2].v}`);
  ok(sumCarry() === '기존·이월 ₩680,000 포함', '2027-03 이월 줄 = 고시원 몫만', sumCarry());
  const gLast = gRows();
  ok(gLast.length === 1 && gLast[0].name === '[목표] 고시원 대비금' && gLast[0].rem === '₩220,000', '2027-03 목표별 줄도 고시원만', JSON.stringify(gLast));
  ok(sRows().length === 1 && sRows()[0].querySelector('.fd-title').textContent.trim() === '고시원 입실료', '2027-03 상세 1행 (고시원 사용만)');

  /* 2027-01 (ncm) — 종료한 달: 서울 여행 자금 기록이 100% 보인다 */
  await backToFinance();
  await gotoMonth(ncm);
  await openSavingDetail();
  const cArch = sumCells();
  ok(cArch[0].v === '+₩350,000' && cArch[1].v === '−₩610,000', '종료한 달 요약: 저축 +₩350,000 (고시원 300,000 + 서울 50,000) · 모은 돈 사용 −₩610,000', `${cArch[0].v} / ${cArch[1].v}`);
  ok(cArch[2].v === '₩435,000', '종료한 달 누적 잔액 = 기존·이월 695,000 + 350,000 − 610,000 = ₩435,000', cArch[2].v);
  ok(sumCarry() === '기존·이월 ₩695,000 포함', '종료한 달 이월 줄 = 고시원 390,000 + 서울 305,000', sumCarry());
  const gArch = gRows();
  ok(gArch.length === 2 && gArch.some(g => g.name === '[목표] 서울 여행 자금' && g.rem === '₩355,000'),
    '종료한 달 목표별 줄에 서울 여행 자금이 그대로 (기존·이월 305,000 + 저축 50,000 = ₩355,000)', JSON.stringify(gArch));
  ok(gArch.some(g => g.name === '[목표] 고시원 대비금' && g.rem === '₩80,000'), '종료한 달 고시원 줄도 그대로 (390,000 + 300,000 − 610,000 = ₩80,000)', JSON.stringify(gArch[0]));
  ok(sRows().length === 3, '종료한 달 상세 3행 (저축 2 + 사용 1)', sRows().length);
  ok(legendLbs().includes('[목표] 서울 여행 자금'), '종료한 달 도넛 범례에 서울 여행 자금 포함', legendLbs().join(','));
  ok($('#modalBody .fd-sum').nextElementSibling === $('#modalBody .fd-goals'), '요약 → 목표별 카드 순서 그대로');

  /* 종료 전 달(2026-12) — 원래처럼 보임 */
  await backToFinance();
  await gotoMonth(cm);
  await openSavingDetail();
  const cNow = sumCells();
  ok(cNow[0].v === '+₩650,000' && cNow[1].v === '−₩310,000' && cNow[2].v === '₩695,000', '종료 전 달 요약은 그대로 (650,000 · −310,000 · 695,000)');
  const gNow = gRows();
  ok(gNow.length === 2 && gNow.some(g => g.name === '[목표] 서울 여행 자금' && g.rem === '₩305,000'), '종료 전 달에도 서울 여행 자금 그대로 (₩305,000)', JSON.stringify(gNow));
  ok(sRows().length === 4, '종료 전 달 상세 4행 그대로');

  /* 같은 달 안에서 종료해도 그 달까지는 보인다 (archYm === prefix) */
  ok(GD.savingCarryover(cm).some(r => r.key === 'goal:g2'), '종료한 달과 같은 달(prefix === archYm)도 이월에 포함');
  await backToFinance();
  click($('[data-act="modal-close"]'));
  await tick();

  /* ───────────── 5. 다시 열기 ───────────── */
  console.log('▸ 다시 열기 — archivedAt을 지우면 진행 중 목표·이월로 되돌아온다');
  click($('[data-act="open-invest"]'));
  await tick();
  GD.ui.goalArchOpen = true;
  GD.renderAll();
  await tick();
  ok(!!archRow(), '펼친 종료된 목표 보기 유지');
  click(archRow().querySelector('[data-act="fgoal-unarchive"]'));
  await tick();
  ok(!doc.querySelector('.prompt'), '다시 열기는 추가 확인 없이 바로');
  ok(!st.finance.goals.find(g => g.id === 'g2').archivedAt, 'archivedAt이 지워짐');
  ok(goalCards().length === 2 && !!cardOf('서울 여행 자금'), '진행 중 목표 목록에 다시 나타남');
  ok(!$('#modalBody .goal-arch'), '종료된 목표가 없어지면 종료된 목표 보기 영역도 사라짐');
  ok(st.finance.expenses.length === baseExpenses.length, '다시 열어도 가계부 기록 그대로');
  const sReopen = invStats();
  ok(sReopen[0] === '2개' && sReopen[1] === '₩2,155,000' && sReopen[2] === '77%', '다시 열면 상단 요약에도 포함 (2개 · 2,155,000 · 77%)', sReopen.join(' / '));
  ok(cOf(GD.savingCarryover(fcm), 'goal:g2') && cOf(GD.savingCarryover(fcm), 'goal:g2').base === 55000 && cOf(GD.savingCarryover(fcm), 'goal:g2').carry === 300000,
    '다시 열면 종료 다음 달 이월에도 다시 포함 (기존 55,000 + 이월 300,000)', JSON.stringify(cOf(GD.savingCarryover(fcm), 'goal:g2')));
  ok(GD.savingCatOptions().includes('[목표] 서울 여행 자금'), '저축 카테고리 고르기에도 다시 등장');
  click($('[data-act="modal-close"]'));
  await tick();

  /* ───────────── 6. 0원이 돼도 자동 종료되지 않는다 ───────────── */
  console.log('▸ 0원이 돼도 자동으로 종료되지 않는다');
  st.finance.goals.push({ id: 'g3', name: '비상금', target: 100000, saved: 100000, deadline: '' });
  st.finance.expenses.push({ id: 'u-zero', date: `${cm}-27`, type: 'expense', title: '비상금 사용', cat: '기타', amount: 100000, fromGoalId: 'g3' });
  GD.renderAll();
  click($('[data-act="open-invest"]'));
  await tick();
  const g3 = st.finance.goals.find(g => g.id === 'g3');
  ok(!g3.archivedAt && !!cardOf('비상금'), '잔액 0원(100,000 − 100,000)이 돼도 활성 목표로 남음');
  ok(!$('#modalBody .goal-arch'), '자동으로 종료된 목표 없음');
  ok(cardOf('비상금').querySelector('.goal-use').textContent.includes('남은 돈 ₩0'), '카드에는 남은 돈 0원만 표시', cardOf('비상금').querySelector('.goal-use').textContent.replace(/\s+/g, ' ').trim());
  st.finance.goals = st.finance.goals.filter(g => g.id !== 'g3');
  st.finance.expenses = st.finance.expenses.filter(e => e.id !== 'u-zero');
  GD.renderAll();
  await tick();

  /* ───────────── 7. 삭제 확인 — 기록이 있으면 묻고, 가계부 기록은 남긴다 ───────────── */
  console.log('▸ 삭제 — 기록이 연결된 목표는 확인 후 삭제 · 가계부 기록은 보존');
  st.finance.goals.find(g => g.id === 'g2').archivedAt = archDate;
  GD.ui.goalArchOpen = true;
  GD.renderAll();
  await tick();
  click(archRow().querySelector('[data-act="fgoal-del"]'));
  await tick();
  pr = doc.querySelector('.prompt');
  ok(!!pr && pr.querySelector('h4').textContent.includes(L.remove), '완전 삭제 전 확인 창', pr && pr.querySelector('h4').textContent);
  ok(pr.querySelector('p').textContent.includes('가계부'), '확인 문구에 가계부 기록은 남는다고 안내');
  click(pr.querySelector('[data-x="cancel"]'));
  await tick();
  ok(!!st.finance.goals.find(g => g.id === 'g2'), '취소하면 삭제되지 않음');
  click(archRow().querySelector('[data-act="fgoal-del"]'));
  await tick();
  pr = doc.querySelector('.prompt');
  click(pr.querySelector('[data-x="ok"]'));
  await tick();
  ok(!st.finance.goals.find(g => g.id === 'g2'), '확인하면 목표가 지워짐');
  ok(st.finance.expenses.length === baseExpenses.length && st.finance.expenses.some(e => e.id === 's1') && st.finance.expenses.some(e => e.id === 'u3'),
    '목표를 완전히 지워도 가계부 저축·사용 기록은 그대로 남음');
  ok(!$('#modalBody .goal-arch'), '지우면 종료된 목표 보기 영역도 사라짐');

  /* 진행 중 목표 삭제 — 기록이 있으면 종료를 권하는 확인 창 */
  const g1Card = cardOf('고시원 대비금');
  click(g1Card.querySelector('[data-act="fgoal-del"]'));
  await tick();
  pr = doc.querySelector('.prompt');
  ok(!!pr && pr.querySelector('p').textContent.includes(L.action), '진행 중 목표 삭제에도 확인 창 (기록 보관은 종료를 권함)', pr && pr.querySelector('p').textContent);
  click(pr.querySelector('[data-x="cancel"]'));
  await tick();
  ok(!!st.finance.goals.find(g => g.id === 'g1'), '취소하면 진행 중 목표 유지');

  /* 기록이 없는 목표는 기존처럼 바로 삭제 */
  st.finance.goals.push({ id: 'g4', name: '빈 목표', target: 50000, saved: 0, deadline: '' });
  GD.renderAll();
  await tick();
  click(cardOf('빈 목표').querySelector('[data-act="fgoal-del"]'));
  await tick();
  ok(!st.finance.goals.find(g => g.id === 'g4') && !doc.querySelector('.prompt'), '기록 없는 목표는 확인 없이 바로 삭제');

  /* ───────────── 8. 활성 목표가 하나도 없을 때 ───────────── */
  console.log('▸ 진행 중 목표가 없을 때 — 빈 안내 + 종료된 목표 보기');
  st.finance.goals = [
    { id: 'g1', name: '고시원 대비금', target: 2500000, saved: 300000, deadline: '', archivedAt: archDate },
  ];
  GD.ui.goalArchOpen = false;
  GD.renderAll();
  await tick();
  ok(goalCards().length === 0 && !!$('#modalBody .empty') && /목표를 세워보면/.test($('#modalBody').textContent), '활성 목표가 없으면 빈 안내');
  ok(invStats().join(' / ') === '0개 / ₩0 / 0%', '상단 요약 0개 · ₩0 · 0%', invStats().join(' / '));
  ok(!!archToggle() && archToggle().textContent.includes('(1개)') && archList().hidden === true, '종료된 목표 보기 (1개)는 접힌 채로 남음');
  click(archToggle());
  await tick();
  ok(!!archRow() && archList().hidden === false, '펼치면 종료된 목표가 보임');

  /* ───────────── 9. normalize — archivedAt 보존 ───────────── */
  console.log('▸ 저장·동기화 데이터에 archivedAt 보존');
  const norm = GD.normalize({ v: 3, finance: { goals: [
    { id: 'n-a', name: 'a', target: 1, saved: 0, deadline: '', archivedAt: '2027-01-20' },
    { id: 'n-b', name: 'b', target: 1, saved: 0, deadline: '', archivedAt: 'not-a-date' },
    { id: 'n-c', name: 'c', target: 1, saved: 0, deadline: '' },
  ] } });
  ok(norm.finance.goals[0].archivedAt === '2027-01-20', '종료 날짜(archivedAt)를 보존');
  ok(!norm.finance.goals[1].archivedAt, '날짜가 아닌 archivedAt은 버림');
  ok(!('archivedAt' in norm.finance.goals[2]), '종료 안 한 목표에는 빈 필드를 만들지 않음');

  /* ───────────── 10. 모듈 버전 · CSS ───────────── */
  console.log('▸ 캐시 버스터 · 스타일');
  ok(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').includes('src/main.js?v=61'), 'index.html 진입점 ?v=61');
  const mt = fs.readFileSync(path.join(ROOT, 'tests/modules.test.js'), 'utf8');
  ok(/\?v=/.test(mt), 'modules.test 가 캐시 버스터 일치를 검사');
  const cssSrc = fs.readFileSync(path.join(ROOT, 'styles/modals.css'), 'utf8');
  ok(/\.goal-arch-toggle\{/.test(cssSrc) && /\.goal-arch-list\[hidden\]\{display:none;\}/.test(cssSrc) && /\.goal-done-btn\{/.test(cssSrc),
    '종료 버튼·접힌 목록 스타일 존재');
  ok(/body\[data-theme="xmas"\] \.goal-arch-row\{/.test(fs.readFileSync(path.join(ROOT, 'styles/themes.css'), 'utf8')), '크리스마스 테마 스타일도 존재');

  console.log('\n──────────────────────────────');
  console.log(results.join('\n'));
  console.log(`재무목표 종료(보관): ${pass} 통과 · ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
