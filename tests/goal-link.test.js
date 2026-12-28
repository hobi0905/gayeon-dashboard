/* 투자 ↔ 가계부 연동 테스트
   · 가계부 저축(카테고리 '[목표] 이름')은 날짜를 가리지 않고 투자 탭 '모은 금액'·'달성률'에 합산
   · 지출의 '모은 돈 사용'(fromGoalId)은 목표 금액을 깎지 않고 사용 메모로만 보이고,
     이번 달 지출·잔액·이월에서는 빠진다
   실행: NODE_PATH=<repo>/node_modules node tests/goal-link.test.js */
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

const num = n => Number(n || 0).toLocaleString('ko-KR');
const pad = n => String(n).padStart(2, '0');

(async () => {
  const w = await makeDom();
  const doc = w.document;
  const $ = s => doc.querySelector(s);
  const $$ = s => Array.from(doc.querySelectorAll(s));
  const click = el => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  const submit = f => f.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  const change = el => el.dispatchEvent(new w.Event('change', { bubbles: true }));
  const tick = () => new Promise(r => setTimeout(r, 0));
  const fld = (form, name) => form.querySelector(`[name="${name}"]`);
  const GD = w.__GD;
  const st = GD.state;

  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth() + 1;
  const cm = `${y}-${pad(m)}`;
  const todayDS = `${cm}-${pad(now.getDate())}`;
  /* 미래 날짜 — 오늘보다 확실히 뒤인 해로 잡아 언제 돌려도 '미래'가 되게 한다 */
  const futureDS = `${y + 2}-01-08`;
  ok(new Date(futureDS) > now, '준비 — 미래 날짜가 오늘보다 뒤', futureDS);

  /* ───────────── 1. 재무목표 + 미래 날짜 저축 합산 ───────────── */
  console.log('▸ 미래 날짜 저축 → 투자 탭 모은 금액·달성률');
  st.finance.goals.push({ id: 'g-test', name: '백수 대비금', target: 1000000, saved: 200000, deadline: '' });
  GD.renderAll();
  click($('[data-act="open-invest"]'));
  await tick();
  const goalCard = () => $$('#modalBody .goal-card').find(c => c.textContent.includes('백수 대비금'));
  ok(!!goalCard(), '투자 탭에 재무목표 카드');
  ok(/₩200,000 \/ ₩1,000,000/.test(goalCard().textContent), '가계부 저축이 없으면 직접 적은 모은 금액 그대로', goalCard().textContent.replace(/\s+/g, ' ').slice(0, 80));
  ok(goalCard().querySelector('.goal-pct').textContent.trim() === '20%', '달성률 20%', goalCard().querySelector('.goal-pct').textContent);

  st.finance.expenses.push({ id: 's-future', date: futureDS, type: 'saving', title: '1월 저축', cat: '[목표] 백수 대비금', amount: 700000, memo: '' });
  GD.renderAll();
  ok(!!goalCard(), '미래 저축을 넣어도 카드 유지');
  ok(/₩900,000 \/ ₩1,000,000/.test(goalCard().textContent), '미래 날짜 저축 700,000이 모은 금액에 바로 합산', goalCard().textContent.replace(/\s+/g, ' ').slice(0, 90));
  ok(goalCard().querySelector('.goal-pct').textContent.trim() === '90%', '미래 날짜 저축이 달성률에도 반영(90%)', goalCard().querySelector('.goal-pct').textContent);
  ok(goalCard().textContent.includes('가계부 저축') && goalCard().textContent.includes('700,000'), '카드에 가계부 저축 포함 안내', goalCard().textContent.replace(/\s+/g, ' ').slice(0, 120));
  const invStats = $$('#modalBody .stat-row .stat');
  ok(invStats[1].querySelector('.v').textContent.includes('900,000'), '상단 요약 모은 금액도 합산 기준', invStats[1].querySelector('.v').textContent);
  ok(invStats[2].querySelector('.v').textContent.includes('90'), '상단 요약 목표 달성률도 합산 기준', invStats[2].querySelector('.v').textContent);

  /* 미래 날짜 저축을 고치면 금액도 따라 바뀐다 */
  st.finance.expenses.find(e => e.id === 's-future').amount = 500000;
  GD.renderAll();
  ok(/₩700,000 \/ ₩1,000,000/.test(goalCard().textContent) && goalCard().querySelector('.goal-pct').textContent.trim() === '70%',
    '저축 금액을 고치면 모은 금액·달성률도 갱신', goalCard().textContent.replace(/\s+/g, ' ').slice(0, 80));
  st.finance.expenses.find(e => e.id === 's-future').amount = 700000;
  GD.renderAll();

  /* 다른 이름의 저축은 이 목표에 들어가지 않는다 */
  st.finance.expenses.push({ id: 's-other', date: cm + '-02', type: 'saving', title: '다른 목표', cat: '[목표] 다른 목표', amount: 90000, memo: '' });
  GD.renderAll();
  ok(/₩900,000 \/ ₩1,000,000/.test(goalCard().textContent), '다른 목표 이름의 저축은 섞이지 않음', goalCard().textContent.replace(/\s+/g, ' ').slice(0, 80));
  st.finance.expenses = st.finance.expenses.filter(e => e.id !== 's-other');

  /* ───────────── 2. 지출 폼의 '모은 돈 사용' ───────────── */
  console.log('▸ 가계부 지출 폼 — 모은 돈 사용 칸');
  click($('[data-act="modal-close"]'));
  click($('[data-act="open-finance"]'));
  await tick();
  click($('[data-act="fin-today"]'));
  await tick();
  const moneyForm = () => $('#modalBody [data-form="expense"]');
  const goalSel0 = fld(moneyForm(), 'fromGoalId');
  ok(!!goalSel0, '지출 추가 폼에 모은 돈 사용 선택 칸');
  ok(goalSel0.value === '', '기본값은 안 함(일반 지출)', goalSel0.value);
  const optNames = Array.from(goalSel0.options).map(o => o.textContent.trim());
  const optVals = Array.from(goalSel0.options).map(o => o.value);
  ok(optNames[0] === '안 함 (일반 지출)' && optNames.includes('백수 대비금'), '선택지 = 안 함 + 재무목표 이름', optNames.join(','));
  ok(optVals.includes('g-test'), '선택지 값은 재무목표 id', optVals.join(','));

  /* 종류를 수입으로 바꾸면 칸이 숨고 값도 비워진다 */
  const typeSel = fld(moneyForm(), 'type');
  goalSel0.value = 'g-test';
  typeSel.value = 'income';
  change(typeSel);
  await tick();
  ok(moneyForm().classList.contains('is-income'), '수입으로 바꾸면 is-income 표시(칸 숨김)');
  ok(fld(moneyForm(), 'fromGoalId').value === '', '수입으로 바꾸면 모은 돈 사용 값이 비워짐');
  typeSel.value = 'saving';
  change(typeSel);
  await tick();
  ok(moneyForm().classList.contains('is-saving'), '저축으로 바꾸면 is-saving 표시(칸 숨김)');
  const incForm = moneyForm();
  fld(incForm, 'title').value = '테스트 이자';
  fld(incForm, 'amount').value = '1000';
  fld(incForm, 'cat').value = Array.from(fld(incForm, 'cat').options).map(o => o.value)[0];
  submit(incForm);
  await tick();
  const incEntry = st.finance.expenses.find(e => e.title === '테스트 이자');
  ok(!!incEntry && incEntry.type === 'saving' && !incEntry.fromGoalId, '저축으로 저장하면 fromGoalId를 저장하지 않음', incEntry && JSON.stringify(incEntry));
  st.finance.expenses = st.finance.expenses.filter(e => e.id !== incEntry.id);
  GD.renderAll();

  /* ───────────── 3. 모은 돈 사용 지출 등록 ───────────── */
  console.log('▸ 모은 돈 사용 지출 — 목표 금액 유지 · 잔액 미차감');
  const statsBefore = GD.financeStats();
  const flowBefore = GD.monthFlow(y, m);
  const spendForm = moneyForm();
  fld(spendForm, 'title').value = '고시원 예약금';
  fld(spendForm, 'amount').value = '100000';
  fld(spendForm, 'fromGoalId').value = 'g-test';
  submit(spendForm);
  await tick();
  const usedEntry = st.finance.expenses.find(e => e.title === '고시원 예약금');
  ok(!!usedEntry && usedEntry.type === 'expense' && usedEntry.fromGoalId === 'g-test', '지출에 fromGoalId 저장', usedEntry && JSON.stringify(usedEntry));

  const statsAfter = GD.financeStats();
  const flowAfter = GD.monthFlow(y, m);
  ok(flowAfter.goalUsed === 100000, 'monthFlow.goalUsed에 따로 잡힘', flowAfter.goalUsed);
  ok(flowAfter.spent === flowBefore.spent, '생활비 지출(spent)은 늘지 않음', `${flowBefore.spent} → ${flowAfter.spent}`);
  ok(flowAfter.spendTotal === flowBefore.spendTotal, '이번 달 지출 합계(spendTotal)도 늘지 않음', `${flowBefore.spendTotal} → ${flowAfter.spendTotal}`);
  ok(statsAfter.balance === statsBefore.balance, '남은 돈이 줄지 않음', `${statsBefore.balance} → ${statsAfter.balance}`);

  const dayText = $('#modalBody').textContent.replace(/\s+/g, ' ');
  ok(/모은 돈 -?−?₩100,000/.test(dayText) || dayText.includes('모은 돈 −₩100,000'), '날짜 패널 요약에 모은 돈 사용 금액', dayText.slice(0, 200));
  const usedRow = () => $$('#modalBody .drow').find(r => r.textContent.includes('고시원 예약금'));
  ok(!!usedRow(), '날짜 패널 목록에 지출 행이 보임');
  ok(!!usedRow() && usedRow().querySelector('.gu-tag') && usedRow().textContent.includes('🏦 백수 대비금에서 사용'), '🏦 목표이름에서 사용 표시', usedRow() && usedRow().textContent.replace(/\s+/g, ' '));
  ok(!!usedRow() && usedRow().textContent.includes('100,000'), '금액 표시 유지');

  /* 투자 탭 — 금액·달성률은 그대로, 사용 메모가 붙는다 */
  click($('[data-act="modal-close"]'));
  click($('[data-act="open-invest"]'));
  await tick();
  ok(/₩900,000 \/ ₩1,000,000/.test(goalCard().textContent), '모은 돈을 써도 목표 모은 금액은 깎지 않음', goalCard().textContent.replace(/\s+/g, ' ').slice(0, 90));
  ok(goalCard().querySelector('.goal-pct').textContent.trim() === '90%', '모은 돈을 써도 달성률 유지(90%)', goalCard().querySelector('.goal-pct').textContent);
  const useBox = goalCard().querySelector('.goal-use');
  ok(!!useBox, '목표 카드 아래 사용 메모 영역');
  ok(!!useBox && useBox.textContent.includes('💸 모은 돈 사용') && useBox.textContent.includes('총 −₩100,000'), '사용 메모에 총액', useBox && useBox.textContent.replace(/\s+/g, ' '));
  ok(!!useBox && useBox.textContent.includes('고시원 예약금') && useBox.textContent.includes(`${now.getMonth() + 1}/${now.getDate()}`), '사용 메모에 날짜·내역', useBox && useBox.textContent.replace(/\s+/g, ' '));
  const leftAmt = () => useBox && useBox.querySelector('.gu-left');
  ok(!!leftAmt() && leftAmt().textContent.includes('남은 돈 ₩800,000'), '사용 메모 헤더에 남은 돈(모은 900,000 − 사용 100,000, 가계부 저축 포함)', leftAmt() && leftAmt().textContent);
  ok(!!leftAmt() && !leftAmt().classList.contains('neg'), '남은 돈이 플러스면 경고 표시 없음', leftAmt() && leftAmt().className);
  ok(!!useBox && useBox.querySelector('.gu-head .gu-sum').textContent.includes('💸 모은 돈 사용 · 총 −₩100,000'), '헤더 왼쪽 총액 표시 유지', useBox && useBox.querySelector('.gu-sum').textContent);

  /* 다른 목표에서 쓴 지출은 이 목표의 메모에 섞이지 않는다 */
  st.finance.goals.push({ id: 'g-other', name: '서울 여행 자금', target: 300000, saved: 0, deadline: '' });
  st.finance.expenses.push({ id: 'u-other', date: todayDS, type: 'expense', title: '다른 목표 사용', amount: 30000, cat: '여행·숙박', fromGoalId: 'g-other' });
  GD.renderAll();
  const otherCard = () => $$('#modalBody .goal-card').find(c => c.textContent.includes('서울 여행 자금'));
  ok(!!goalCard().querySelector('.goal-use') && !goalCard().querySelector('.goal-use').textContent.includes('다른 목표 사용'),
    '사용 메모는 그 목표에 연결된 지출만 (다른 목표 사용 제외)', goalCard().querySelector('.goal-use').textContent.replace(/\s+/g, ' '));
  ok(goalCard().querySelector('.goal-use').textContent.includes('총 −₩100,000'), '다른 목표 지출이 총액에 섞이지 않음');
  ok(!!otherCard() && !!otherCard().querySelector('.goal-use') && otherCard().querySelector('.goal-use').textContent.includes('다른 목표 사용'), '다른 목표 카드에는 그 지출만');
  st.finance.goals = st.finance.goals.filter(g => g.id !== 'g-other');
  st.finance.expenses = st.finance.expenses.filter(e => e.id !== 'u-other');
  GD.renderAll();

  /* ───────────── 4. 수정 — 사용 메모가 즉시 바뀐다 ───────────── */
  console.log('▸ 모은 돈 사용 지출 수정');
  click($('[data-act="modal-close"]'));
  click($('[data-act="open-finance"]'));
  await tick();
  click($(`.fcal-day[data-date="${todayDS}"]`));
  await tick();
  click(usedRow().querySelector('[data-act="exp-edit"]'));
  await tick();
  let pr = doc.querySelector('.prompt');
  ok(!!pr && pr.textContent.includes('내역 수정'), '수정 창 열림');
  const prGoal = fld(pr, 'fromGoalId');
  ok(!!prGoal && prGoal.value === 'g-test', '수정 창에 원래 모은 돈 사용 목표', prGoal && prGoal.value);
  ok(!!prGoal && prGoal.closest('.pf') && !prGoal.closest('.pf').hidden, '지출일 때는 모은 돈 사용 칸이 보임');
  const prType = fld(pr, 'type');
  prType.value = '수입';
  change(prType);
  await tick();
  ok(!!fld(pr, 'fromGoalId').closest('.pf') && fld(pr, 'fromGoalId').closest('.pf').hidden, '수입으로 바꾸면 모은 돈 사용 칸 숨김');
  ok(fld(pr, 'fromGoalId').value === '', '수입으로 바꾸면 값도 비움');
  prType.value = '지출';
  change(prType);
  await tick();
  ok(!fld(pr, 'fromGoalId').closest('.pf').hidden, '지출로 돌아오면 다시 보임');
  fld(pr, 'fromGoalId').value = 'g-test';
  fld(pr, 'amount').value = '120000';
  click(pr.querySelector('[data-x="ok"]'));
  await tick();
  const usedNow = st.finance.expenses.find(e => e.title === '고시원 예약금');
  ok(!!usedNow && usedNow.amount === 120000, '금액 수정 반영', usedNow && usedNow.amount);
  ok(GD.monthFlow(y, m).goalUsed === 120000, '이번 달 모은 돈 사용 합계도 120,000으로 갱신', GD.monthFlow(y, m).goalUsed);

  click($('[data-act="modal-close"]'));
  click($('[data-act="open-invest"]'));
  await tick();
  ok(goalCard().textContent.includes('총 −₩120,000'), '사용 메모 총액이 120,000으로 바뀜', goalCard().querySelector('.goal-use') && goalCard().querySelector('.goal-use').textContent.replace(/\s+/g, ' '));
  ok(goalCard().querySelector('.gu-left').textContent.includes('남은 돈 ₩780,000'), '수정하면 남은 돈도 780,000으로 갱신', goalCard().querySelector('.gu-left').textContent);
  ok(/₩900,000 \/ ₩1,000,000/.test(goalCard().textContent), '수정 후에도 목표 모은 금액 그대로');

  /* 남은 돈이 마이너스면 −₩로 강조(경고 색) */
  st.finance.expenses.push({ id: 'u-neg', date: todayDS, type: 'expense', title: '초과 사용', amount: 900000, cat: '기타', fromGoalId: 'g-test' });
  GD.renderAll();
  const negLeft = goalCard().querySelector('.gu-left');
  ok(!!negLeft && negLeft.classList.contains('neg'), '모은 돈보다 많이 쓰면 남은 돈이 경고 표시', negLeft && negLeft.className);
  ok(!!negLeft && negLeft.textContent.replace(/\s+/g, ' ').trim() === '남은 돈 −₩120,000', '남은 돈이 음수면 −₩로 표시', negLeft && negLeft.textContent.replace(/\s+/g, ' '));
  ok(/₩900,000 \/ ₩1,000,000/.test(goalCard().textContent) && goalCard().querySelector('.goal-pct').textContent.trim() === '90%',
    '초과 사용해도 목표 모은 금액·달성률은 그대로', goalCard().textContent.replace(/\s+/g, ' ').slice(0, 90));
  const invTop = $$('#modalBody .stat-row .stat');
  ok(invTop[1].querySelector('.v').textContent.includes('900,000') && invTop[2].querySelector('.v').textContent.includes('90'),
    '상단 총 모은 금액·달성률도 그대로', `${invTop[1].querySelector('.v').textContent} / ${invTop[2].querySelector('.v').textContent}`);
  st.finance.expenses = st.finance.expenses.filter(e => e.id !== 'u-neg');
  GD.renderAll();
  ok(goalCard().querySelector('.gu-left').textContent.includes('남은 돈 ₩780,000'), '초과 사용을 지우면 남은 돈 원래대로', goalCard().querySelector('.gu-left').textContent);

  /* ───────────── 5. 수정 창에서 목표 연결 해제 → 일반 지출 ───────────── */
  console.log('▸ 모은 돈 사용 해제');
  click($('[data-act="modal-close"]'));
  click($('[data-act="open-finance"]'));
  await tick();
  click($(`.fcal-day[data-date="${todayDS}"]`));
  await tick();
  const spentBeforeRelease = GD.financeStats().spent;
  click(usedRow().querySelector('[data-act="exp-edit"]'));
  await tick();
  pr = doc.querySelector('.prompt');
  fld(pr, 'fromGoalId').value = '';
  click(pr.querySelector('[data-x="ok"]'));
  await tick();
  const plain = st.finance.expenses.find(e => e.title === '고시원 예약금');
  ok(!!plain && !plain.fromGoalId, '안 함으로 저장하면 fromGoalId 제거', plain && JSON.stringify(plain));
  ok(GD.financeStats().spent === spentBeforeRelease + 120000, '일반 지출로 돌아오면 생활비 지출에 잡힘', `${spentBeforeRelease} → ${GD.financeStats().spent}`);
  ok(GD.monthFlow(y, m).goalUsed === 0, '이번 달 모은 돈 사용 합계 0');

  /* 다시 연결해 두고 삭제 테스트 */
  click(usedRow().querySelector('[data-act="exp-edit"]'));
  await tick();
  pr = doc.querySelector('.prompt');
  fld(pr, 'fromGoalId').value = 'g-test';
  click(pr.querySelector('[data-x="ok"]'));
  await tick();
  ok(st.finance.expenses.find(e => e.title === '고시원 예약금').fromGoalId === 'g-test', '다시 목표 연결');

  /* ───────────── 6. 삭제하면 사용 메모도 사라진다 ───────────── */
  console.log('▸ 모은 돈 사용 지출 삭제');
  click(usedRow().querySelector('[data-act="exp-del"]'));
  await tick();
  ok(!st.finance.expenses.some(e => e.title === '고시원 예약금'), '지출 삭제');
  click($('[data-act="modal-close"]'));
  click($('[data-act="open-invest"]'));
  await tick();
  ok(!goalCard().querySelector('.goal-use'), '투자 탭 사용 메모가 사라짐');
  ok(/₩900,000 \/ ₩1,000,000/.test(goalCard().textContent), '삭제해도 모은 금액 그대로');

  /* ───────────── 7. 전달 잔액 이월에서 빠진다 ───────────── */
  console.log('▸ 전달 잔액 이월 — 모은 돈 사용은 차감 없음');
  const prev = new Date(y, m - 2, 1);
  const py = prev.getFullYear(), pmn = prev.getMonth() + 1;
  const prem = `${py}-${pad(pmn)}`;
  st.finance.expenses.push({ id: 'b-inc', date: `${prem}-10`, type: 'income', title: '지난달 월급', amount: 1000000, cat: '알바·급여' });
  st.finance.expenses.push({ id: 'b-exp', date: `${prem}-20`, type: 'expense', title: '지난달 장보기', amount: 100000, cat: '식비' });
  const carryNormal = GD.carryoverAmount(y, m);
  ok(carryNormal === 900000, '지난달 이월 = 1,000,000 − 100,000', carryNormal);
  st.finance.expenses.push({ id: 'b-goal', date: `${prem}-21`, type: 'expense', title: '지난달 목표 사용', amount: 200000, cat: '기타', fromGoalId: 'g-test' });
  const carryGoal = GD.carryoverAmount(y, m);
  ok(carryGoal === carryNormal, '모은 돈 사용 지출은 이월에서 차감되지 않음', `${carryNormal} → ${carryGoal}`);
  ok(GD.monthFlow(py, pmn).goalUsed === 200000, '지난달 모은 돈 사용 합계 따로', GD.monthFlow(py, pmn).goalUsed);
  st.finance.expenses = st.finance.expenses.filter(e => !['b-inc', 'b-exp', 'b-goal'].includes(e.id));

  /* ───────────── 8. 지출 상세/통계에서도 일관되게 ───────────── */
  console.log('▸ 지출 상세 — 모은 돈 사용은 별도');
  click($('[data-act="modal-close"]'));
  click($('[data-act="open-finance"]'));
  await tick();
  /* 오늘 지출이 보이는 달로 돌아와 목표 사용 지출을 다시 하나 넣는다 */
  click($('[data-act="fin-today"]'));
  await tick();
  st.finance.expenses.push({ id: 'x-use', date: todayDS, type: 'expense', title: '모은 돈 사용 예시', amount: 50000, cat: '기타', fromGoalId: 'g-test' });
  GD.renderAll();
  click($('#modalBody .stat.spend'));
  await tick();
  ok(/지출 상세/.test($('#modalTitle').textContent), '지출 상세 팝업', $('#modalTitle').textContent);
  const detail = $('#modalBody').textContent.replace(/\s+/g, ' ');
  ok(!detail.includes('모은 돈 사용 예시'), '지출 상세 목록에는 생활비 지출만');
  ok(detail.includes('모은 돈 사용 1건') && detail.includes('50,000'), '모은 돈 사용은 별도 안내로만', detail.slice(0, 260));
  click($('[data-act="modal-close"]'));
  await tick();

  /* ───────────── 9. normalize — fromGoalId 보존 ───────────── */
  console.log('▸ 저장·동기화 데이터에 fromGoalId 보존');
  const norm = GD.normalize({ v: 3, finance: { expenses: [
    { id: 'n1', date: '2026-12-01', type: 'expense', title: 'a', amount: 100, cat: '기타', fromGoalId: 'g1' },
    { id: 'n2', date: '2026-12-01', type: 'income', title: 'b', amount: 100, cat: '기타', fromGoalId: 'g1' },
    { id: 'n3', date: '2026-12-01', type: 'expense', title: 'c', amount: 100, cat: '기타' },
  ] } });
  ok(norm.finance.expenses[0].fromGoalId === 'g1', '지출의 fromGoalId를 보존');
  ok(!norm.finance.expenses[1].fromGoalId, '수입에는 fromGoalId를 남기지 않음');
  ok(!('fromGoalId' in norm.finance.expenses[2]), '없던 지출에는 빈 필드를 만들지 않음');
  ok(JSON.parse(w.localStorage.getItem('gayeon_dashboard_v3')).finance !== undefined, 'localStorage 직렬화 정상');

  /* ───────────── 10. 목표 이름을 바꾸면 저축 연결도 따라온다 ───────────── */
  console.log('▸ 재무목표 이름 변경 — 가계부 저축 연결 유지');
  click($('[data-act="modal-close"]'));
  click($('[data-act="open-invest"]'));
  await tick();
  click(goalCard().querySelector('[data-act="fgoal-edit"]'));
  await tick();
  pr = doc.querySelector('.prompt');
  ok(!!pr && fld(pr, 'name').value === '백수 대비금', '목표 수정 창 열림');
  fld(pr, 'name').value = '백수 대비금 140만';
  click(pr.querySelector('[data-x="ok"]'));
  await tick();
  ok(st.finance.goals.find(g => g.id === 'g-test').name === '백수 대비금 140만', '목표 이름 변경');
  ok(st.finance.expenses.find(e => e.id === 's-future').cat === '[목표] 백수 대비금 140만', '기존 가계부 저축 카테고리도 새 이름으로 이어짐', st.finance.expenses.find(e => e.id === 's-future').cat);
  const renamedCard = $$('#modalBody .goal-card').find(c => c.textContent.includes('백수 대비금 140만'));
  ok(!!renamedCard && /₩900,000 \/ ₩1,000,000/.test(renamedCard.textContent), '이름을 바꿔도 모은 금액 900,000 유지', renamedCard && renamedCard.textContent.replace(/\s+/g, ' ').slice(0, 90));
  click($('[data-act="modal-close"]'));

  /* ───────────── 11. 모은 돈 사용 내역은 3건 제한 없이 전부 보인다 ───────────── */
  console.log('▸ 모은 돈 사용 — 4건 이상도 전부 표시(외 N건 더 없음)');
  const dsAgo = n => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  st.finance.goals.push({ id: 'g-many', name: '제주 여행 자금', target: 2000000, saved: 500000, deadline: '' });
  const manyUseRows = [
    { id: 'm1', day: 0, title: '숙소 예약금', amount: 120000 },
    { id: 'm2', day: 1, title: '렌터카 예약', amount: 60000 },
    { id: 'm3', day: 2, title: '기차표', amount: 48000 },
    { id: 'm4', day: 3, title: '여행 가방', amount: 39000 },
    { id: 'm5', day: 4, title: '맛집 예약금', amount: 30000 },
  ];
  const pushUse = x => st.finance.expenses.push({ id: x.id, date: dsAgo(x.day), type: 'expense', title: x.title, amount: x.amount, cat: '여행·숙박', fromGoalId: 'g-many' });
  manyUseRows.forEach(pushUse);
  GD.renderAll();
  click($('[data-act="open-invest"]'));
  await tick();
  const manyCard = () => $$('#modalBody .goal-card').find(c => c.textContent.includes('제주 여행 자금'));
  const manyUse = () => manyCard() && manyCard().querySelector('.goal-use');
  const manyText = () => manyUse().textContent.replace(/\s+/g, ' ');
  const manyRowEls = () => manyUse() ? Array.from(manyUse().querySelectorAll('.gu-row')) : [];
  ok(!!manyUse(), '5건짜리 목표에도 사용 메모 영역');
  ok(!/외\s?\d+건\s?더/.test(manyText()), '5건일 때 "외 N건 더" 문구 없음', manyText());
  ok(manyRowEls().length === 5, '5건 모두 행으로 렌더(3건에서 자르지 않음)', `${manyRowEls().length}행`);
  ok(manyUseRows.every(x => manyText().includes(x.title)), '5건 내역이 하나도 빠지지 않고 모두 표시', manyText());
  ok(manyText().includes('총 −₩297,000'), '총액은 5건 합계(297,000)', manyText());
  ok(manyCard().querySelector('.gu-left').textContent.includes('남은 돈 ₩203,000'), '남은 돈 = 500,000 − 297,000', manyCard().querySelector('.gu-left').textContent);
  const rowNames = manyRowEls().map(r => r.querySelector('.gu-name').textContent.trim());
  ok(rowNames[0] === '맛집 예약금' && rowNames[rowNames.length - 1] === '숙소 예약금', '가장 오래된 날짜가 위로 정렬(시간순)', rowNames.join(' / '));
  ok(manyRowEls().every(r => r.querySelector('.gu-date') && r.querySelector('.gu-amt')), '각 행에 날짜·금액 유지');

  /* 4건 — 경계값에서도 자르지 않는다 */
  st.finance.expenses = st.finance.expenses.filter(e => e.id !== 'm5');
  GD.renderAll();
  ok(!/외\s?\d+건\s?더/.test(manyText()) && manyRowEls().length === 4, '4건일 때도 "외 N건 더" 없이 4건 전부', `${manyRowEls().length}행 · ${manyText()}`);
  ok(manyText().includes('총 −₩267,000'), '4건 총액 267,000', manyText());

  /* 2건 — 적을 때도 그대로 전부 */
  st.finance.expenses = st.finance.expenses.filter(e => !['m3', 'm4'].includes(e.id));
  GD.renderAll();
  ok(!/외\s?\d+건\s?더/.test(manyText()) && manyRowEls().length === 2 && manyText().includes('기차표') === false, '2건일 때 2건만 표시', `${manyRowEls().length}행 · ${manyText()}`);

  /* 연도를 넘어가는 날짜(작년 12/26 → 올해 1/9 → 1/23 → 2/23 → 3/23)도 오래된 날짜가 위로 */
  st.finance.goals.push({ id: 'g-year', name: '고시원 입주/백수 대비금/다이어트', target: 2500000, saved: 2200000, deadline: '' });
  [
    { id: 'y03', date: '2027-03-23', title: '고시원 입실료', amount: 460000 },
    { id: 'y02', date: '2027-02-23', title: '고시원 입실료', amount: 460000 },
    { id: 'y01', date: '2027-01-23', title: '고시원 입실료', amount: 610000 },
    { id: 'y00', date: '2027-01-09', title: '이사비용(G car 예약하기)', amount: 85000 },
    { id: 'yp', date: '2026-12-26', title: '마운자로 처방', amount: 310000 },
  ].forEach(x => st.finance.expenses.push({ type: 'expense', cat: '기타', fromGoalId: 'g-year', ...x }));
  GD.renderAll();
  const yearCard = () => $$('#modalBody .goal-card').find(c => c.textContent.includes('고시원 입주/백수 대비금/다이어트'));
  const yearRows = () => Array.from(yearCard().querySelectorAll('.gu-row'));
  const yearDates = yearRows().map(r => r.querySelector('.gu-date').textContent.trim());
  const yearNames = yearRows().map(r => r.querySelector('.gu-name').textContent.trim());
  ok(yearDates.join(',') === '12/26,1/9,1/23,2/23,3/23', '연도가 넘어가도 시간순(12/26→1/9→1/23→2/23→3/23)', yearDates.join(','));
  ok(yearNames.join(',') === '마운자로 처방,이사비용(G car 예약하기),고시원 입실료,고시원 입실료,고시원 입실료', '날짜순으로 내역 이름 정렬', yearNames.join(','));
  ok(yearCard().querySelector('.gu-sum').textContent.includes('총 −₩1,925,000') && yearCard().querySelector('.gu-left').textContent.includes('남은 돈 ₩275,000'), '총액·남은 돈 유지', yearCard().textContent.replace(/\s+/g, ' ').slice(0, 160));
  st.finance.goals = st.finance.goals.filter(g => g.id !== 'g-year');
  st.finance.expenses = st.finance.expenses.filter(e => !['y03', 'y02', 'y01', 'y00', 'yp'].includes(e.id));
  GD.renderAll();

  /* 정리 */
  st.finance.goals = st.finance.goals.filter(g => g.id !== 'g-many');
  st.finance.expenses = st.finance.expenses.filter(e => !['m1', 'm2'].includes(e.id));
  GD.renderAll();
  ok(!$$('#modalBody .goal-card').some(c => c.textContent.includes('제주 여행 자금')), '정리 후 테스트 목표 카드 사라짐');
  click($('[data-act="modal-close"]'));

  /* ───────────── 12. 저축·투자 상세 — 기존(모은 금액)·전월 이월 반영 · 모은 돈 사용 함께 보기 ───────────── */
  console.log('▸ 저축·투자 상세 — 기존(모은 금액)·전월 이월 · 모은 돈 사용 함께');
  const cssSrc = fs.readFileSync(path.join(ROOT, 'styles/modals.css'), 'utf8');
  ok(/\.fd-row\{[^}]*display:grid[^}]*grid-template-areas/.test(cssSrc), '상세 행은 그리드(날짜·내역·금액 윗줄 / 카테고리 아랫줄)');
  ok(/\.fd-cat\{[^}]*white-space:normal[^}]*overflow-wrap:anywhere/.test(cssSrc), '카테고리 알약은 줄바꿈 허용(가로 넘침 방지)');
  ok(/\.fd-amt\{[^}]*white-space:nowrap/.test(cssSrc), '금액은 한 줄 고정');
  ok(/\.chart-legend \.lb\{[^}]*white-space:normal/.test(cssSrc) && !/\.chart-legend \.lb\{[^}]*text-overflow:ellipsis/.test(cssSrc), '범례의 긴 목표 이름도 잘리지 않고 접힘');
  ok(/\.fd-sum-grid\{[^}]*repeat\(3,minmax\(0,1fr\)\)/.test(cssSrc), '요약 3칸 그리드');
  ok(/\.fs-k small\{[^}]*display:block/.test(cssSrc) && /\.fd-sum-carry\{/.test(cssSrc) && /\.fg-break \.fg-carry\{/.test(cssSrc) && /\.fg-break \.fg-carry\.neg\{/.test(cssSrc), '기존·이월 전용 스타일(요약 줄·목표 내역 강조)');

  const savedExpensesBak = st.finance.expenses;
  const savedGoalsBak = st.finance.goals;
  const nextD = new Date(y, m, 1);   /* 다음 달 1일 */
  const ny = nextD.getFullYear(), nm = nextD.getMonth() + 1;
  const ncm = `${ny}-${pad(nm)}`;
  const d2 = new Date(y, m + 1, 1), d3 = new Date(y, m + 2, 1);
  const fcm = `${d2.getFullYear()}-${pad(d2.getMonth() + 1)}`;   /* 2개월 뒤 (2027-02) */
  const mcm = `${d3.getFullYear()}-${pad(d3.getMonth() + 1)}`;   /* 3개월 뒤 (2027-03) */
  st.finance.goals = [
    { id: 'sg1', name: '고시원 입주/백수 대비금/다이어트', target: 2500000, saved: 300000, deadline: '' },
    { id: 'sg2', name: '서울 여행 자금', target: 300000, saved: 55000, deadline: '' },
  ];
  st.finance.expenses = [
    { id: 'sd1', date: `${cm}-05`, type: 'saving', title: '서울 여행 자금', cat: '[목표] 서울 여행 자금', amount: 150000, memo: '' },
    { id: 'sd2', date: `${cm}-15`, type: 'saving', title: '저축 - 고시원', cat: '[목표] 고시원 입주/백수 대비금/다이어트', amount: 400000, memo: '' },
    { id: 'sd3', date: `${cm}-15`, type: 'saving', title: '서울여행 자금', cat: '[목표] 서울 여행 자금', amount: 100000, memo: '' },
    { id: 'su1', date: `${cm}-26`, type: 'expense', title: '마운자로 처방', cat: '의료·건강·피트니스', amount: 310000, fromGoalId: 'sg1' },
    { id: 'sn1', date: `${ncm}-05`, type: 'saving', title: '고시원 대비금', cat: '[목표] 고시원 입주/백수 대비금/다이어트', amount: 300000, memo: '' },
    { id: 'sn2', date: `${ncm}-09`, type: 'expense', title: '이사비용', cat: '주거·통신', amount: 85000, fromGoalId: 'sg1' },
    { id: 'sn3', date: `${ncm}-21`, type: 'expense', title: '고시원 입실료', cat: '주거·통신', amount: 610000, fromGoalId: 'sg1' },
    { id: 'sf1', date: `${fcm}-05`, type: 'saving', title: '백수대비금', cat: '[목표] 고시원 입주/백수 대비금/다이어트', amount: 600000, memo: '' },
    { id: 'sf2', date: `${fcm}-23`, type: 'expense', title: '고시원 입실료', cat: '주거·통신', amount: 460000, fromGoalId: 'sg1' },
    { id: 'sf3', date: `${fcm}-25`, type: 'saving', title: '백수대비금', cat: '[목표] 고시원 입주/백수 대비금/다이어트', amount: 600000, memo: '' },
    { id: 'sm1', date: `${mcm}-23`, type: 'expense', title: '고시원 입실료', cat: '주거·통신', amount: 460000, fromGoalId: 'sg1' },
  ];
  GD.renderAll();
  click($('[data-act="open-finance"]'));
  await tick();
  click($('[data-act="fin-today"]'));
  await tick();
  click($('#modalBody .stat.saving'));
  await tick();
  ok(/저축·투자 상세/.test($('#modalTitle').textContent), '저축·투자 카드 → 저축·투자 상세', $('#modalTitle').textContent);

  const sumCells = () => $$('#modalBody .fd-sum .fs-cell').map(c => ({
    k: c.querySelector('.fs-k').childNodes[0].textContent.trim(),
    sub: ((c.querySelector('.fs-k small') || {}).textContent || '').trim(),
    v: c.querySelector('.fs-v').textContent.trim(),
    cls: c.className,
  }));
  const sumCarry = () => { const e = $('#modalBody .fd-sum-carry'); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };

  /* savingCarryover 단위 확인 — 기존(g.saved)은 한 번만, 선택한 달보다 앞선 달만 */
  const carNow = GD.savingCarryover(cm);
  const carJan = GD.savingCarryover(ncm);
  const carMar = GD.savingCarryover(mcm);
  const cOf = (arr, key) => arr.find(x => x.key === key) || {};
  ok(cOf(carNow, 'goal:sg1').base === 300000 && cOf(carNow, 'goal:sg1').carry === 0 && cOf(carNow, 'goal:sg2').base === 55000 && cOf(carNow, 'goal:sg2').carry === 0, '2026-12 기존: 고시원 300,000 · 서울 여행 자금 55,000 (앞선 달 원장 없음 → 이월 0)', JSON.stringify(carNow));
  ok(cOf(carJan, 'goal:sg1').base === 300000 && cOf(carJan, 'goal:sg1').carry === 90000 && cOf(carJan, 'goal:sg2').base === 55000 && cOf(carJan, 'goal:sg2').carry === 250000, '2027-01 기존·이월: 고시원 300,000 + 12월 90,000 · 서울 55,000 + 250,000 (1·2·3월 원장은 제외)', JSON.stringify(carJan));
  ok(cOf(carMar, 'goal:sg1').base === 300000 && cOf(carMar, 'goal:sg1').carry === 435000 && cOf(carMar, 'goal:sg2').carry === 250000, '2027-03 기존·이월: 고시원 300,000 + (12월 90,000 − 1월 395,000 + 2월 740,000) = 435,000 · 서울 250,000 (3월 원장 제외)', JSON.stringify(carMar));

  const cNow = sumCells();
  ok(cNow.length === 3 && cNow[0].k === '저축·투자' && cNow[0].v === '+₩650,000', '요약 1칸 = 그 달 저축·투자 +₩650,000', JSON.stringify(cNow[0]));
  ok(!!cNow[1] && cNow[1].k === '모은 돈 사용' && cNow[1].v === '−₩310,000', '요약 2칸 = 그 달 모은 돈 사용 −₩310,000', JSON.stringify(cNow[1]));
  ok(!!cNow[2] && cNow[2].k === '누적 잔액' && cNow[2].sub === '기존·이월 포함' && cNow[2].v === '₩695,000' && !/neg/.test(cNow[2].cls), '요약 3칸 = 누적 잔액 ₩695,000 (기존 355,000 + 650,000 − 310,000)', JSON.stringify(cNow[2]));
  ok(sumCarry() === '기존 ₩355,000 포함', '요약 아래 기존 금액 줄 = 기존 ₩355,000 포함 (30만 + 5.5만)', sumCarry());
  ok(!$('#modalBody .fd-sum-warn'), '누적 잔액이 플러스면 경고 문구 없음');

  /* 목표·카테고리별 남은 금액 — 같은 목표의 저축과 모은 돈 사용을 한 줄로 묶는다 */
  ok(/\.fd-goal-row\{[^}]*display:grid[^}]*grid-template-areas/.test(cssSrc), '목표별 남은 금액 행은 그리드(이름·남은 금액 윗줄 / 내역 아랫줄)');
  ok(/\.fg-rem\{[^}]*white-space:nowrap/.test(cssSrc) && /\.fg-name\{[^}]*overflow-wrap:anywhere/.test(cssSrc), '목표별 남은 금액은 한 줄 고정 · 긴 이름은 줄바꿈');
  const gCards = () => $$('#modalBody .fd-goals');
  ok(gCards().length === 1 && gCards()[0].querySelector('.fg-title').textContent.trim() === '목표·카테고리별 남은 금액', '요약 바로 아래 목표·카테고리별 남은 금액 카드', gCards()[0] && gCards()[0].querySelector('.fg-title').textContent);
  ok($('#modalBody .fd-sum').nextElementSibling === gCards()[0], '카드는 요약 카드 바로 다음(차트보다 위)');
  const gRows = () => $$('#modalBody .fd-goal-row').map(r => ({
    name: r.querySelector('.fg-name').textContent.trim(),
    rem: r.querySelector('.fg-rem').textContent.trim(),
    remCls: r.querySelector('.fg-rem').className,
    brk: r.querySelector('.fg-break').textContent.trim(),
    carry: ((r.querySelector('.fg-carry') || {}).textContent || '').trim(),
    carryCls: (r.querySelector('.fg-carry') || {}).className || '',
    dot: !!r.querySelector('.fg-dot'),
    dotBg: (r.querySelector('.fg-dot') || {}).style ? r.querySelector('.fg-dot').style.background : '',
  }));
  const gNow = gRows();
  ok(gNow.length === 2, '이번 달 목표별 행 2개 (고시원 · 서울 여행 자금)', gNow.map(g => g.name).join(' / '));
  ok(!!gNow[0] && gNow[0].name === '[목표] 고시원 입주/백수 대비금/다이어트' && gNow[0].rem === '₩390,000' && !/neg/.test(gNow[0].remCls), '2026-12 고시원: 기존 300,000 + 저축 400,000 − 사용 310,000 = ₩390,000', JSON.stringify(gNow[0]));
  ok(!!gNow[0] && gNow[0].brk === '기존 ₩300,000 · 저축 +₩400,000 · 사용 −₩310,000' && gNow[0].carry === '기존 ₩300,000' && gNow[0].dot, '2026-12 고시원 내역 = 기존 ₩300,000 · 저축 +₩400,000 · 사용 −₩310,000', gNow[0] && gNow[0].brk);
  ok(!!gNow[1] && gNow[1].name === '[목표] 서울 여행 자금' && gNow[1].rem === '₩305,000' && gNow[1].brk === '기존 ₩55,000 · 저축 +₩250,000 · 사용 −₩0', '2026-12 서울 여행 자금: 기존 55,000 + 저축 250,000 = ₩305,000', JSON.stringify(gNow[1]));
  ok(gNow.every(g => g.dot && g.dotBg) && gNow[0].dotBg !== gNow[1].dotBg, '목표마다 색 점이 서로 다른 색으로 표시', gNow.map(g => g.dotBg).join(' / '));
  ok($$('#modalBody .fg-break .fg-carry').length === 2 && $$('#modalBody .fg-break .fg-carry.neg').length === 0 && $$('#modalBody .fg-break .fg-in').length === 2 && $$('#modalBody .fg-break .fg-out').length === 2, '기존 금액은 전용 클래스(.fg-carry, 양수) · 저축/사용 강조는 .fg-in/.fg-out');
  ok(!$('#modalBody .fg-break .in') && $$('#modalBody .fg-break .fg-in').length === 2, '내역 강조는 입력칸 클래스(.in)와 겹치지 않음');

  const sRows = () => $$('#modalBody .fd-row');
  ok(sRows().length === 4, '상세 내역 = 그 달 저축 3건 + 모은 돈 사용 1건 = 4행 (다른 달 사용은 제외)', sRows().length);
  ok($('#modalBody .sec-head .sec-count').textContent.trim() === '4건', '머리 건수 4건(저축+사용)', $('#modalBody .sec-head .sec-count').textContent);
  ok($('#modalBody .sec-head .sec-note').textContent.includes('저축 3건') && $('#modalBody .sec-head .sec-note').textContent.includes('모은 돈 사용 1건'), '머리 메모에 저축 3건 · 모은 돈 사용 1건', $('#modalBody .sec-head .sec-note').textContent);
  const shorts = d => `${m}/${d}`;
  ok(sRows().map(r => r.querySelector('.fd-date').textContent.trim()).join(',') === [shorts(5), shorts(15), shorts(15), shorts(26)].join(','), '상세 내역 날짜 오름차순 (5일 → 15일 → 15일 → 26일)', sRows().map(r => r.querySelector('.fd-date').textContent.trim()).join(','));
  ok(sRows().map(r => r.querySelector('.fd-amt').textContent.trim()).join(',') === '↗₩150,000,↗₩400,000,↗₩100,000,−₩310,000', '금액 부호: 저축 ↗ / 모은 돈 사용 −', sRows().map(r => r.querySelector('.fd-amt').textContent.trim()).join(','));
  ok(sRows().map(r => r.querySelector('.fd-title').textContent.trim()).join(',') === '서울 여행 자금,저축 - 고시원,서울여행 자금,마운자로 처방', '내역 이름이 날짜순', sRows().map(r => r.querySelector('.fd-title').textContent.trim()).join(','));
  ok(sRows().slice(0, 3).every(r => r.querySelector('.fd-amt').classList.contains('saving') && !r.querySelector('.fd-cat').classList.contains('used')), '저축 3행은 ↗ 초록 금액 + [목표] 카테고리 알약');
  const usedRowEl = sRows()[3];
  ok(usedRowEl.classList.contains('is-used') && usedRowEl.querySelector('.fd-amt').classList.contains('used'), '모은 돈 사용 행은 전용 표시(색·클래스)');
  ok(usedRowEl.querySelector('.fd-cat.used') && usedRowEl.querySelector('.fd-cat.used').textContent.includes('💸 모은 돈 사용 · 고시원 입주/백수 대비금/다이어트'), '모은 돈 사용 행 알약에 💸 모은 돈 사용 · 출처 목표 이름', usedRowEl.querySelector('.fd-cat').textContent);
  ok(sRows()[1].querySelector('.fd-cat').textContent.trim() === '[목표] 고시원 입주/백수 대비금/다이어트', '긴 목표 카테고리 이름 전체 표시(잘라내지 않음)', sRows()[1].querySelector('.fd-cat').textContent.trim());
  ok(!!sRows().every(r => r.querySelector('.fd-meta') && r.querySelector('.fd-meta').contains(r.querySelector('.fd-cat'))), '카테고리 알약은 아랫줄(.fd-meta) 안에 배치');

  const legendLbs = $$('#modalBody .chart-legend .lb').map(e => e.textContent.trim());
  ok(legendLbs.length === 2 && legendLbs.includes('[목표] 고시원 입주/백수 대비금/다이어트') && legendLbs.includes('[목표] 서울 여행 자금') && !legendLbs.includes('의료·건강·피트니스'), '도넛·범례는 저축·투자만 (모은 돈 사용·기존 금액 제외)', legendLbs.join(','));
  ok($$('#modalBody .donut .dseg').length === 2, '도넛 조각 2개 (그 달 저축 목표 2개)', $$('#modalBody .donut .dseg').length);
  const legendPct = $$('#modalBody .chart-legend .pc').map(e => parseInt(e.textContent, 10));
  ok(legendPct.join(',') === '62,38', '도넛 비중 62% · 38% (그 달 저축 400,000 / 250,000)', legendPct.join(','));

  /* 다음 달(2027-01) — 기존·전월 이월이 넘어온다 · 활동 없는 서울 여행 자금도 이월로 남는다 */
  click($('[data-act="modal-close"]'));
  await tick();
  click($('[data-act="fin-next"]'));
  await tick();
  click($('#modalBody .stat.saving'));
  await tick();
  const cNext = sumCells();
  ok(cNext[0].v === '+₩300,000' && cNext[1].v === '−₩695,000', '2027-01 요약 1·2칸: 저축 +₩300,000 · 모은 돈 사용 −₩695,000', `${cNext[0].v} / ${cNext[1].v}`);
  ok(cNext[2].v === '₩300,000' && !/neg/.test(cNext[2].cls), '2027-01 누적 잔액 = 기존·이월 695,000 + 300,000 − 695,000 = ₩300,000 (빨간 음수 아님)', JSON.stringify(cNext[2]));
  ok(sumCarry() === '기존·이월 ₩695,000 포함', '2027-01 이월 줄 = 기존·이월 ₩695,000 포함 (기존 355,000 + 12월 340,000)', sumCarry());
  ok(!$('#modalBody .fd-sum-warn'), '이번 달만 −395,000이지만 누적 잔액이 플러스라 경고 없음');
  const gNext = gRows();
  ok(gNext.length === 2, '2027-01 목표별 2줄 (활동 있는 고시원 + 활동 없는 서울 여행 자금)', gNext.map(g => g.name).join(' / '));
  ok(gNext[0].name === '[목표] 고시원 입주/백수 대비금/다이어트' && gNext[0].rem === '−₩5,000' && /neg/.test(gNext[0].remCls), '2027-01 고시원: 기존·이월 390,000 + 300,000 − 695,000 = −₩5,000 (빨간 음수)', JSON.stringify(gNext[0]));
  ok(gNext[0].brk === '기존·이월 ₩390,000 · 저축 +₩300,000 · 사용 −₩695,000' && /fg-carry/.test(gNext[0].carryCls) && !/neg/.test(gNext[0].carryCls), '2027-01 고시원 내역 = 기존·이월 ₩390,000 · 저축 +₩300,000 · 사용 −₩695,000', gNext[0].brk);
  ok(gNext[1].name === '[목표] 서울 여행 자금' && gNext[1].rem === '₩305,000' && !/neg/.test(gNext[1].remCls) && gNext[1].brk === '기존·이월 ₩305,000 · 저축 +₩0 · 사용 −₩0', '2027-01 서울 여행 자금: 활동 없어도 기존·이월 305,000 그대로 보임', JSON.stringify(gNext[1]));
  ok(sRows().length === 3 && sRows().map(r => r.querySelector('.fd-amt').textContent.trim()).join(',') === '↗₩300,000,−₩85,000,−₩610,000', '2027-01 상세 3행: 그 달 저축 1 + 사용 2 (날짜순, 이월은 상세 목록에 없음)', sRows().map(r => r.querySelector('.fd-amt').textContent.trim()).join(','));
  ok(sRows()[1].querySelector('.fd-cat.used').textContent.includes('💸 모은 돈 사용 · 고시원 입주/백수 대비금/다이어트'), '2027-01 모은 돈 사용 행도 출처 목표 표시');

  /* 3개월 뒤(2027-03) — 2월 저축이 쌓여 이월이 커진 뒤 사용만 있는 달 */
  click($('[data-act="modal-close"]'));
  await tick();
  click($('[data-act="fin-next"]'));
  await tick();
  click($('[data-act="fin-next"]'));
  await tick();
  click($('#modalBody .stat.saving'));
  await tick();
  const cMar = sumCells();
  ok(cMar[0].v === '₩0' && cMar[1].v === '−₩460,000', '2027-03 요약 1·2칸: 저축 ₩0 · 모은 돈 사용 −₩460,000', `${cMar[0].v} / ${cMar[1].v}`);
  ok(cMar[2].v === '₩580,000' && !/neg/.test(cMar[2].cls), '2027-03 누적 잔액 = 기존·이월 1,040,000 − 460,000 = ₩580,000', JSON.stringify(cMar[2]));
  ok(sumCarry() === '기존·이월 ₩1,040,000 포함', '2027-03 이월 줄 = 기존·이월 ₩1,040,000 포함 (2월 저축 1,200,000 반영)', sumCarry());
  const gMar = gRows();
  ok(gMar.length === 2 && gMar[0].name === '[목표] 고시원 입주/백수 대비금/다이어트' && gMar[0].rem === '₩275,000' && gMar[0].brk === '기존·이월 ₩735,000 · 저축 +₩0 · 사용 −₩460,000', '2027-03 고시원: 기존·이월 735,000 − 460,000 = ₩275,000', JSON.stringify(gMar[0]));
  ok(gMar[1].name === '[목표] 서울 여행 자금' && gMar[1].rem === '₩305,000' && gMar[1].brk === '기존·이월 ₩305,000 · 저축 +₩0 · 사용 −₩0', '2027-03 서울 여행 자금 이월 유지 ₩305,000', JSON.stringify(gMar[1]));
  ok(sRows().length === 1 && sRows()[0].querySelector('.fd-amt').textContent.trim() === '−₩460,000', '2027-03 상세 1행(모은 돈 사용만, 그 달 것만)', sRows().map(r => r.querySelector('.fd-amt').textContent.trim()).join(','));
  ok($$('#modalBody .chart-empty').length === 1 && /비율이 없어요/.test($('#modalBody .chart-empty').textContent), '2027-03 저축 없음 → 도넛 자리에 빈 안내');

  /* 이번 달 — 모은 돈 사용이 없으면 ₩0 · 누적 잔액 = 기존 + 저축 그대로 */
  click($('[data-act="modal-close"]'));
  await tick();
  click($('[data-act="fin-today"]'));
  await tick();
  st.finance.expenses = st.finance.expenses.filter(e => e.id !== 'su1');
  GD.renderAll();
  click($('#modalBody .stat.saving'));
  await tick();
  const cNoUse = sumCells();
  ok(cNoUse[1].v === '₩0' && cNoUse[2].v === '₩1,005,000' && !/neg/.test(cNoUse[2].cls), '모은 돈 사용 0건이면 ₩0 · 누적 잔액 = 기존 355,000 + 저축 650,000 = ₩1,005,000', `${cNoUse[1].v} / ${cNoUse[2].v}`);
  ok(sRows().length === 3 && $$('#modalBody .fd-cat.used').length === 0 && !$('#modalBody .is-used'), '모은 돈 사용 0건이면 저축 3행만');
  const gNoUse = gRows();
  ok(gNoUse.length === 2 && gNoUse[0].rem === '₩700,000' && gNoUse[1].rem === '₩305,000' && gNoUse.every(g => g.brk.includes('사용 −₩0') && g.brk.includes('기존 ₩')), '모은 돈 사용 0건이면 목표별 남은 금액 = 기존 + 저축 그대로', JSON.stringify(gNoUse));

  /* 직접 호출 — 목표 아닌 저축 카테고리 · 지워진 목표의 사용 · 기존·이월(음수 포함) */
  const gEdge = GD.savingCategoryGroups(
    [{ date: '2026-12-01', cat: '[주식] ETF', amount: 50000 }, { date: '2026-12-02', cat: '[목표] 서울 여행 자금', amount: 10000 }],
    [{ date: '2026-12-03', fromGoalId: 'ghost', amount: 5000 }, { date: '2026-12-04', fromGoalId: 'sg2', amount: 4000 }],
  );
  ok(gEdge.length === 3 && gEdge.map(g => g.label).join(',') === '[주식] ETF,[목표] 서울 여행 자금,모은 돈', '목표 아닌 저축 카테고리·지워진 목표의 사용도 각자 한 줄', gEdge.map(g => g.label).join(','));
  ok(gEdge[1].saved === 10000 && gEdge[1].used === 4000 && gEdge[1].remaining === 6000, '같은 목표(이름·id)로 저축과 사용이 한 줄에 합쳐짐 (기존·이월 없으면 저축 − 사용)', JSON.stringify(gEdge[1]));
  ok(gEdge[2].remaining === -5000, '지워진 목표의 사용은 남은 금액 음수', JSON.stringify(gEdge[2]));
  const gCarry = GD.savingCategoryGroups(
    [{ date: '2027-01-05', cat: '[목표] 고시원 입주/백수 대비금/다이어트', amount: 300000 }],
    [{ date: '2027-01-21', fromGoalId: 'sg1', amount: 610000 }],
    [
      { key: 'goal:sg1', label: '[목표] 고시원 입주/백수 대비금/다이어트', name: '고시원 입주/백수 대비금/다이어트', isGoal: true, base: 300000, carry: 90000 },
      { key: 'goal:sg2', label: '[목표] 서울 여행 자금', name: '서울 여행 자금', isGoal: true, base: 55000, carry: 250000 },
      { key: 'cat:[주식] ETF', label: '[주식] ETF', name: '[주식] ETF', isGoal: false, base: 0, carry: -50000 },
    ],
  );
  const cOfG = (key) => gCarry.find(g => g.key === key) || {};
  ok(gCarry.length === 3, '기존·이월이 있으면 그 달 활동이 없는 목표·카테고리도 줄로 남음', gCarry.map(g => g.key).join(','));
  ok(cOfG('goal:sg1').base === 300000 && cOfG('goal:sg1').carry === 90000 && cOfG('goal:sg1').opening === 390000 && cOfG('goal:sg1').remaining === 80000, '고시원 기존 300,000 + 이월 90,000 + 저축 300,000 − 사용 610,000 = 80,000', JSON.stringify(cOfG('goal:sg1')));
  ok(cOfG('goal:sg2').saved === 0 && cOfG('goal:sg2').used === 0 && cOfG('goal:sg2').opening === 305000 && cOfG('goal:sg2').remaining === 305000, '활동 없는 서울 여행 자금 = 기존 55,000 + 이월 250,000 = 305,000', JSON.stringify(cOfG('goal:sg2')));
  ok(cOfG('cat:[주식] ETF').opening === -50000 && cOfG('cat:[주식] ETF').remaining === -50000, '음수 이월(−50,000) 카테고리도 그대로', JSON.stringify(cOfG('cat:[주식] ETF')));

  /* 기존·이월도 저축·사용도 없으면 0 · 빈 상태 */
  st.finance.expenses = [];
  st.finance.goals = st.finance.goals.map(g => Object.assign({}, g, { saved: 0 }));
  GD.renderAll();
  const cEmpty = sumCells();
  ok(cEmpty.every(c => c.v === '₩0'), '내역·기존 금액 없는 달은 요약 3칸 모두 ₩0', cEmpty.map(c => c.v).join(','));
  ok(cEmpty[2].k === '누적 잔액', '3칸 이름은 누적 잔액', cEmpty[2].k);
  ok(!sumCarry(), '기존·이월 0이면 요약 아래 이월 줄 없음', sumCarry());
  ok(sRows().length === 0 && $('#modalBody .empty') && /내역이 아직 없어요/.test($('#modalBody').textContent), '내역 없는 달은 빈 상태 안내');
  ok(gCards().length === 0, '기존·이월도 내역도 없는 달은 목표별 남은 금액 카드도 없음');

  /* 누적 잔액이 음수일 때만 빨간 누적 잔액 + 경고 (기존 금액이 있어도 초과 사용이면) */
  st.finance.goals = [
    { id: 'sg1', name: '고시원 입주/백수 대비금/다이어트', target: 2500000, saved: 300000, deadline: '' },
    { id: 'sg2', name: '서울 여행 자금', target: 300000, saved: 55000, deadline: '' },
  ];
  st.finance.expenses = [
    { id: 'nx1', date: `${cm}-10`, type: 'expense', title: '큰 지출', cat: '기타', amount: 2000000, fromGoalId: 'sg1' },
  ];
  GD.renderAll();
  const cNeg = sumCells();
  ok(cNeg[2].v === '−₩1,645,000' && /neg/.test(cNeg[2].cls), '누적 잔액이 음수면 빨간 −₩1,645,000 (기존 355,000 − 2,000,000)', JSON.stringify(cNeg[2]));
  ok(sumCarry() === '기존 ₩355,000 포함', '음수여도 기존·이월 줄은 그대로 보임', sumCarry());
  ok(!!$('#modalBody .fd-sum-warn') && $('#modalBody .fd-sum-warn').textContent.includes('₩1,645,000'), '누적 잔액이 정말 음수일 때만 경고 문구', $('#modalBody .fd-sum-warn') && $('#modalBody .fd-sum-warn').textContent);
  const gNeg = gRows();
  ok(gNeg.length === 2 && gNeg[0].rem === '−₩1,700,000' && /neg/.test(gNeg[0].remCls) && gNeg[0].brk === '기존 ₩300,000 · 저축 +₩0 · 사용 −₩2,000,000', '음수 목표: 고시원 기존 300,000 − 2,000,000 = −₩1,700,000', JSON.stringify(gNeg[0]));
  ok(gNeg[1].rem === '₩55,000' && gNeg[1].brk === '기존 ₩55,000 · 저축 +₩0 · 사용 −₩0', '서울 여행 자금 기존 55,000은 그대로', JSON.stringify(gNeg[1]));

  /* 정리 — 원래 배열·목표 그대로 되돌림 */
  st.finance.expenses = savedExpensesBak;
  st.finance.goals = savedGoalsBak;
  GD.renderAll();
  click($('[data-act="modal-close"]'));
  await tick();
  click($('[data-act="modal-close"]'));
  await tick();

  console.log('\n──────────────────────────────');
  console.log(results.join('\n'));
  console.log(`투자 ↔ 가계부 연동: ${pass} 통과 · ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
