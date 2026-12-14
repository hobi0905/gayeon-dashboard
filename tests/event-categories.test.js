/* 🗂 생활•행정 카테고리 테스트 (2026-12-14 신설)
   - constants: EVENT_CATS 순서·라벨(생활•행정)
   - 일정 추가 폼의 구분 선택지에 생활•행정이 있고, 고른 값이 state에 저장되는지
   - 큰 캘린더 달력 칩·범례 점·하루 패널 배지에 노란색 생활•행정이 붙는지
   - 범례 분류 단추로 거르기(생활•행정만 보기 / 전체 보기)
   - 두 테마(파스텔 하늘·크리스마스)의 chip·dotc·tag 색 규칙이 있는지
   실행: NODE_PATH=<repo>/node_modules node tests/event-categories.test.js  */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const { loadAppSource, loadCss } = require('./harness');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const app = loadAppSource();
const css = loadCss();

let pass = 0, fail = 0;
const results = [];
function ok(cond, name, extra) {
  if (cond) { pass++; results.push(`  ✅ ${name}`); }
  else { fail++; results.push(`  ❌ ${name}${extra !== undefined ? ' — ' + extra : ''}`); }
}

async function makeDom() {
  const dom = new JSDOM(html, {
    url: 'https://hobi0905.github.io/gayeon-dashboard/?preview=1',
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
  return new Promise(res => setTimeout(() => res(w), 90));
}

const hasRule = re => re.test(css);
/* 노란색 계열인지 — hex 색의 R·G가 B보다 확실히 큰지 본다 */
function yellowish(sel) {
  const m = new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}').exec(css);
  if (!m) return null;
  const hex = /#([0-9a-fA-F]{6})/.exec(m[1]);
  if (!hex) return null;
  const n = parseInt(hex[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return { r, g, b, yellow: r > b + 30 && g > b + 20 };
}

(async () => {
  const w = await makeDom();
  const doc = w.document;
  const $ = s => doc.querySelector(s);
  const $$ = s => Array.from(doc.querySelectorAll(s));
  const click = el => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  const tick = () => new Promise(r => setTimeout(r, 0));
  const modalText = () => ($('#modalBody') ? $('#modalBody').textContent.replace(/\s+/g, ' ') : '');
  const GD = w.__GD;
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  console.log('▸ 상수 — EVENT_CATS · 라벨');
  ok(Array.isArray(GD.EVENT_CATS), 'EVENT_CATS 노출');
  ok(GD.EVENT_CATS.includes('admin'), 'EVENT_CATS 에 admin 포함', GD.EVENT_CATS.join(','));
  ok(GD.EVENT_CATS.indexOf('admin') === 2, '순서는 study·personal·admin·health·trip·work', GD.EVENT_CATS.join(','));
  ok(GD.EVENT_CATS.length === 6, '분류 6종', GD.EVENT_CATS.length);
  ok(GD.EVENT_CAT_LABEL.admin === '생활•행정', '라벨 생활•행정', GD.EVENT_CAT_LABEL.admin);
  ok(GD.EVENT_CAT_LABEL.personal === '개인일정' && GD.EVENT_CAT_LABEL.work === '알바', '기존 라벨 유지');

  console.log('▸ 일정 추가 폼 — 구분 선택지');
  click($('[data-act="open-calendar"]'));
  await tick();
  const dayBtn = $$('[data-act="calx-day"]').find(el => (el.getAttribute('data-date') || '').startsWith(ym));
  ok(!!dayBtn, '이번 달 날짜 칸 있음');
  if (dayBtn) { click(dayBtn); await tick(); }
  const openDay = $('#modalBody [data-act="calx-open-day"]');
  ok(!!openDay, '하루 패널의 "이 날 자세히 보기 · 일정 추가" 단추');
  if (openDay) { click(openDay); await tick(); }
  const formDay = $('#modalBody [data-form="event"]');
  ok(!!formDay, '하루 패널에서 일정 추가 폼 렌더');
  if (formDay) {
    const opts = Array.from(formDay.querySelectorAll('select[name="category"] option'));
    ok(opts.length === 6, '구분 선택지 6개', opts.length);
    const adminOpt = opts.find(o => o.value === 'admin');
    ok(!!adminOpt && adminOpt.textContent === '생활•행정', '생활•행정 선택지', adminOpt && adminOpt.textContent);
    /* 생활•행정으로 일정 하나 추가 */
    const ds = formDay.dataset.date;
    formDay.querySelector('input[name="title"]').value = '테스트 행정 일정';
    formDay.querySelector('select[name="category"]').value = 'admin';
    formDay.querySelector('input[name="start"]').value = '09:30';
    formDay.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
    await tick();
    const saved = GD.state.events.find(e => e.title === '테스트 행정 일정');
    ok(!!saved && saved.category === 'admin', '추가한 일정 category=admin', saved && saved.category);
    ok(!!saved && saved.date === ds, '추가한 일정 날짜 유지');
    const ls = JSON.parse(w.localStorage.getItem('gayeon_dashboard_v3') || '{}');
    ok((ls.events || []).some(e => e.title === '테스트 행정 일정' && e.category === 'admin'), 'localStorage 에도 admin 저장');
  }

  console.log('▸ 큰 캘린더 — 칩·범례·배지');
  /* 같은 날짜에 개인일정·생활•행정 일정을 하나씩 둔다 */
  const ds = `${ym}-15`;
  GD.state.events.push({ id: 't-admin-1', title: 'LH 서류 제출', date: ds, end: null, start: '14:00', endTime: null, category: 'admin' });
  GD.state.events.push({ id: 't-personal-1', title: '친구 만나기', date: ds, end: null, start: null, endTime: null, category: 'personal' });
  GD.state.events.push({ id: 't-push-end', title: '정리 끝', date: ds, end: null, start: null, endTime: null, category: 'personal' });
  GD.state.events.push({ id: 't-push-end2', title: '다음 일정', date: ds, end: null, start: null, endTime: null, category: 'personal' });
  GD.renderAll();
  click($('[data-act="open-calendar"]'));
  await tick();
  const cell = $$('[data-act="calx-day"]').find(el => el.getAttribute('data-date') === ds);
  ok(!!cell, '15일 칸 있음');
  const chips = cell ? Array.from(cell.querySelectorAll('.chip')) : [];
  ok(chips.some(c => c.className.includes('admin')), '달력 칩에 admin 클래스');
  ok(cell && cell.querySelector('.chip.admin') && (cell.querySelector('.chip.admin').textContent || '').includes('LH 서류 제출'), '달력 칩에 생활•행정 일정', cell && cell.textContent);
  ok(!!(cell && cell.querySelector('.cal-more')), '3건 넘으면 +N 표시', cell && cell.textContent);

  const legend = $('#calxLegend');
  ok(!!legend, '범례 영역 있음');
  const legAdmin = legend ? legend.querySelector('[data-act="calx-cat"][data-cat="admin"]') : null;
  ok(!!legAdmin, '범례에 생활•행정 단추');
  ok(legAdmin && legAdmin.textContent.includes('생활•행정'), '범례 문구 생활•행정', legAdmin && legAdmin.textContent);
  ok(!!(legAdmin && legAdmin.querySelector('i.dotc.admin')), '범례 점이 노란색 dotc.admin');
  const legs = legend ? legend.querySelectorAll('[data-act="calx-cat"]') : [];
  ok(legs.length === 6, '분류 단추 6개', legs.length);

  /* 하루 패널 배지 */
  click(cell);
  await tick();
  const panel = $('.calx-day');
  ok(!!panel, '하루 패널 렌더');
  ok(!!(panel && panel.querySelector('.tag.admin')), '하루 패널 배지 tag.admin', panel && panel.textContent.slice(0, 80));
  ok(panel && panel.textContent.includes('생활•행정'), '하루 패널에 생활•행정 글자');

  console.log('▸ 분류 필터 — 생활•행정만 보기');
  const agendaText = () => ($('#calxAgenda') ? $('#calxAgenda').textContent.replace(/\s+/g, ' ') : '');
  ok(agendaText().includes('LH 서류 제출') && agendaText().includes('친구 만나기'), '필터 전에는 둘 다 보임');
  click($('#calxLegend [data-act="calx-cat"][data-cat="admin"]'));
  await tick();
  ok(GD.ui.calxCats.join(',') === 'admin', 'ui.calxCats = [admin]', GD.ui.calxCats.join(','));
  let ag = agendaText();
  ok(ag.includes('LH 서류 제출'), '생활•행정 일정은 남음');
  ok(!ag.includes('친구 만나기'), '개인일정은 가려짐');
  const cellAfter = $$('[data-act="calx-day"]').find(el => el.getAttribute('data-date') === ds);
  ok(cellAfter && !Array.from(cellAfter.querySelectorAll('.chip')).some(c => c.className.includes('personal')), '달력 칩도 개인일정 가려짐');
  ok(!!$('#calxLegend .leg.on'), '고른 단추가 on 표시');
  ok(!!$('#calxLegend [data-cat=""]'), '전체 보기 단추 나타남');

  click($('#calxLegend [data-act="calx-cat"][data-cat="admin"]'));
  await tick();
  ok(GD.ui.calxCats.length === 0, '같은 단추를 다시 누르면 전체 보기', GD.ui.calxCats.join(','));
  ag = agendaText();
  ok(ag.includes('친구 만나기'), '전체 보기로 돌아오면 개인일정 다시 보임');
  ok(!$('#calxLegend [data-cat=""]'), '전체 보기 단추 사라짐');

  console.log('▸ 홈 캘린더 범례 — 정적 HTML');
  ok(/<i class="dotc admin"><\/i>생활•행정/.test(html), 'index.html 홈 범례에 생활•행정 점');

  console.log('▸ CSS — 두 테마의 노란색 생활•행정');
  ok(hasRule(/\.chip\.admin\{/), '.chip.admin 규칙');
  ok(hasRule(/\.dotc\.admin\{/), '.dotc.admin 규칙');
  ok(hasRule(/\.tag\.admin\{/), '.tag.admin 규칙');
  ok(hasRule(/body\[data-theme="xmas"\] \.chip\.admin\{/), '크리스마스 테마 .chip.admin');
  ok(hasRule(/body\[data-theme="xmas"\] \.dotc\.admin\{/), '크리스마스 테마 .dotc.admin');
  ok(hasRule(/body\[data-theme="xmas"\] \.tag\.admin\{/), '크리스마스 테마 .tag.admin');
  const y1 = yellowish('.chip.admin');
  const y2 = yellowish('.tag.admin');
  const y3 = yellowish('body[data-theme="xmas"] .chip.admin');
  ok(y1 && y1.yellow, '.chip.admin 노란색', y1 && `rgb(${y1.r},${y1.g},${y1.b})`);
  ok(y2 && y2.yellow, '.tag.admin 노란색', y2 && `rgb(${y2.r},${y2.g},${y2.b})`);
  ok(y3 && y3.yellow, '크리스마스 테마 .chip.admin 노란색', y3 && `rgb(${y3.r},${y3.g},${y3.b})`);
  /* 배지·점·칩 모두 다른 분류(개인일정 분홍)와 색이 겹치지 않는지 */
  const p = yellowish('.chip.personal');
  ok(p && !p.yellow, '.chip.personal 은 노란색이 아님(분류 구분)', p && `rgb(${p.r},${p.g},${p.b})`);

  console.log('▸ 콘솔 에러');
  const errs = (w.__errs || []).length;
  ok(errs === 0, '콘솔 에러 0건', errs);

  console.log('\n' + results.join('\n'));
  console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})();
