/* 전달 잔액 ON/OFF 토글 테스트 — 가계부 요약·캘린더·수입 상세가
   누적(이월 포함) ↔ 순수(이월 제외)로 정확히 바뀌는지 확인합니다.
   실행: NODE_PATH=<repo>/node_modules node tests/carry.test.js  */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const app = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');

let pass = 0, fail = 0;
const results = [];
function ok(cond, name, extra) {
  if (cond) { pass++; results.push(`  ✅ ${name}`); }
  else { fail++; results.push(`  ❌ ${name}${extra !== undefined ? ' — ' + extra : ''}`); }
}

async function makeDom(prepare) {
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
  if (prepare) prepare(w);
  w.eval(app);
  return new Promise(res => setTimeout(() => res(w), 80));
}

const num = n => Number(n || 0).toLocaleString('ko-KR');

(async () => {
  let w = await makeDom();
  let doc = w.document;
  const $ = s => doc.querySelector(s);
  const $$ = s => Array.from(doc.querySelectorAll(s));
  const click = el => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  const tick = () => new Promise(r => setTimeout(r, 0));

  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth() + 1;
  const prev = new Date(y, m - 2, 1);
  const pm = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
  const cm = `${y}-${String(m).padStart(2, '0')}`;

  console.log('▸ 준비 — 지난달 수입·지출을 넣어 이월 금액 만들기');
  const st = w.__GD.state;
  st.finance.expenses.push({ id: 't-prev-inc', date: `${pm}-10`, type: 'income', title: '지난달 월급', amount: 1500000, cat: '알바·급여' });
  st.finance.expenses.push({ id: 't-prev-exp', date: `${pm}-20`, type: 'expense', title: '지난달 장보기', amount: 500000, cat: '식비' });
  st.finance.expenses.push({ id: 't-now-inc', date: `${cm}-05`, type: 'income', title: '이번 달 월급', amount: 300000, cat: '알바·급여' });
  w.__GD.renderAll();

  const carry = w.__GD.carryoverAmount(y, m);
  const flow = w.__GD.monthFlow(y, m);
  ok(carry !== 0, '지난달 잔액 이월 금액이 계산됨', carry);
  ok(flow.income === 300000, '이번 달 실제 수입 300,000', flow.income);

  click($('[data-act="open-finance"]'));
  await tick();
  ok($('#modalTitle').textContent.includes('가계부'), '가계부 모달 열림', $('#modalTitle').textContent);

  console.log('▸ 기본값 ON — 누적 금액(이월 포함)');
  let bar = $('#modalBody .carry-bar');
  ok(!!bar, '이번 달 수입 카드 아래 전달 잔액 토글이 있음');
  ok(!!bar && bar.dataset.act === 'carry-toggle', '토글은 carry-toggle 동작');
  ok(!!bar && bar.classList.contains('on') && bar.getAttribute('aria-checked') === 'true', '기본값은 ON');
  ok(!!bar && !!bar.previousElementSibling && bar.previousElementSibling.classList.contains('stat-row'), '토글은 요약 카드 바로 아래에 위치');
  ok(!!bar && !!bar.querySelector('.switch.on'), '토글 스위치가 ON 모양');
  ok(!!bar && bar.textContent.includes('전달 잔액'), '토글에 전달 잔액 라벨');
  ok(!w.localStorage.getItem('gayeon_carry_on'), '저장값이 없으면 기본 ON (localStorage 비어 있음)');

  let stats = w.__GD.financeStats();
  ok(stats.carryShown === true, 'financeStats에 ON 상태 표시');
  ok(stats.income === flow.income + carry, 'ON이면 이번 달 수입 = 실제 수입 + 이월', JSON.stringify(stats));
  ok(stats.balance === stats.income - stats.spendTotal - stats.saved, 'ON이면 남은 돈 = (수입+이월) - 지출 - 저축');
  const incomeCardOn = $('#modalBody .stat.income');
  ok(incomeCardOn.textContent.includes(num(flow.income + carry)), '수입 카드에 누적 금액 표시', incomeCardOn.textContent);
  ok(incomeCardOn.textContent.includes('포함'), '수입 카드에 전달 잔액 포함 안내', incomeCardOn.textContent);
  ok(!!$(`.fcal-day[data-date="${cm}-01"] .cy`), '가계부 캘린더 1일에 잔액(이월) 표시');
  ok($('#modalBody').textContent.includes('잔액=이월'), '캘린더 범례에 잔액=이월');

  console.log('▸ OFF — 순수 잔액(이월 제외)으로 즉시 재계산');
  click(bar);
  await tick();
  ok(w.__GD.carryShown() === false, '토글 OFF 저장');
  ok(w.localStorage.getItem('gayeon_carry_on') === '0', 'OFF 상태가 localStorage에 저장됨');
  ok($('#modalTitle').textContent.includes('가계부'), '토글을 눌러도 수입 상세 모달이 열리지 않음', $('#modalTitle').textContent);
  bar = $('#modalBody .carry-bar');
  ok(!!bar && !bar.classList.contains('on') && bar.getAttribute('aria-checked') === 'false', '토글이 OFF 모양으로 다시 그려짐');
  ok(!!bar && bar.textContent.includes('OFF') && bar.textContent.includes('순수'), '토글에 OFF·순수 금액 안내', bar && bar.textContent);

  stats = w.__GD.financeStats();
  ok(stats.carry === 0 && stats.carryRaw === carry, 'OFF면 carry는 0, 계산된 이월은 carryRaw에 남음', JSON.stringify({ carry: stats.carry, raw: stats.carryRaw }));
  ok(stats.income === flow.income, 'OFF면 이번 달 수입 = 실제 수입만(300,000)', stats.income);
  ok(stats.balance === flow.income - flow.spendTotal - flow.saved, 'OFF면 남은 돈다 이번 달 순수 잔액', stats.balance);
  const incomeCardOff = $('#modalBody .stat.income');
  ok(!incomeCardOff.textContent.includes(num(flow.income + carry)), '수입 카드에 누적 금액이 사라짐', incomeCardOff.textContent);
  ok(incomeCardOff.textContent.includes('전달 잔액 제외'), '수입 카드에 전달 잔액 제외 안내', incomeCardOff.textContent);
  ok(!$(`.fcal-day[data-date="${cm}-01"] .cy`), '가계부 캘린더 1일 잔액 표시가 사라짐');
  ok($('#modalBody').textContent.includes('잔액 OFF'), '캘린더 범례가 잔액 OFF로 바뀜');
  ok(!$('#modalBody').textContent.includes('잔액=이월'), '캘린더 범례에서 잔액=이월 제거');

  const incItems = w.__GD.financeMonthItems('income');
  ok(!incItems.some(i => i.carry), 'OFF면 수입 상세 목록에서 이월 행 제외', incItems.map(i => i.title).join(','));
  ok(incItems.length === 1 && incItems[0].title === '이번 달 월급', 'OFF 수입 상세에는 이번 달 실제 수입만', incItems.map(i => i.title).join(','));

  console.log('▸ OFF — 날짜 패널(1일)도 이월 없이');
  click($(`[data-act="fin-day"][data-date="${cm}-01"]`));
  await tick();
  const dayText = $('#modalBody').textContent.replace(/\s+/g, ' ');
  ok(!dayText.includes('지난달 잔액 이월'), 'OFF면 날짜 패널에 이월 행이 없음');
  ok(dayText.includes('전달 잔액') && dayText.includes('제외'), 'OFF면 날짜 패널에 제외 안내', dayText.slice(0, 160));

  console.log('▸ OFF — 수입 상세 팝업도 일관되게');
  click($('#modalBody .stat.income'));
  await tick();
  ok($('#modalTitle').textContent.includes('수입 상세'), '수입 상세 팝업 열림', $('#modalTitle').textContent);
  const detailText = $('#modalBody').textContent.replace(/\s+/g, ' ');
  ok(!detailText.includes('지난달 잔액 이월'), 'OFF 수입 상세 목록에 이월 행 없음');
  ok(!detailText.includes('잔액 이월 포함'), 'OFF 수입 상세에 이월 포함 안내 없음');
  ok(detailText.includes('전달 잔액 제외'), 'OFF 수입 상세에 전달 잔액 제외 안내');
  ok(detailText.includes(num(300000)), 'OFF 수입 상세 합계는 순수 수입');
  click($('[data-act="modal-close"]'));
  await tick();
  ok($('#modalTitle').textContent.includes('가계부'), '상세를 닫으면 가계부로 돌아옴');

  console.log('▸ 다시 ON — 원래 누적 금액으로 복귀');
  click($('#modalBody .carry-bar'));
  await tick();
  ok(w.__GD.carryShown() === true, '다시 ON');
  ok(w.localStorage.getItem('gayeon_carry_on') === '1', 'ON 상태 저장');
  stats = w.__GD.financeStats();
  ok(stats.income === flow.income + carry, '다시 누적 금액(수입+이월)', JSON.stringify(stats));
  ok(!!$(`.fcal-day[data-date="${cm}-01"] .cy`), '캘린더 1일 잔액 다시 표시');
  ok($('#modalBody .stat.income').textContent.includes(num(flow.income + carry)), '수입 카드 다시 누적 금액');

  console.log('▸ 새로 열어도 저장된 OFF 상태 유지');
  const w2 = await makeDom(win => win.localStorage.setItem('gayeon_carry_on', '0'));
  const d2 = w2.document;
  const $2 = s => d2.querySelector(s);
  ok(w2.__GD.carryShown() === false, '앱을 다시 열어도 OFF 유지');
  $2('[data-act="open-finance"]').dispatchEvent(new w2.MouseEvent('click', { bubbles: true, cancelable: true }));
  await tick();
  const bar2 = $2('#modalBody .carry-bar');
  ok(!!bar2 && !bar2.classList.contains('on'), '다시 열어도 토글이 OFF 모양');

  console.log('\n──────────────────────────────');
  console.log(results.join('\n'));
  console.log(`전달 잔액 ON/OFF 토글: ${pass} 통과 · ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
