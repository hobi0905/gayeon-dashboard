/* 📅 STUDY 캘린더 · 일별 목표 테스트
   - STUDY 모달 안의 전용 캘린더(월 이동·날짜 선택)
   - 일별 목표 추가·체크·수정·삭제
   - 컴활 2급 필기 D-6 계획(2026-12-13~19) 자동 시드와 사용자 수정 보존
   실행: NODE_PATH=<repo>/node_modules node tests/study-calendar.test.js */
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

async function makeDom(prepare) {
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
  if (prepare) prepare(w);
  w.eval(app);
  return new Promise(res => setTimeout(() => res(w), 80));
}

/* 컴활 2급 필기 D-6 계획 — 12/13(D-6) ~ 12/19(D-Day), 12/13 은 1개·12/14 는 3개·나머지는 2개씩 = 14개 */
const PLAN = [
  ['2026-12-13', 1], ['2026-12-14', 3], ['2026-12-15', 2], ['2026-12-16', 2],
  ['2026-12-17', 2], ['2026-12-18', 2], ['2026-12-19', 2],
];

(async () => {
  const w = await makeDom();
  const doc = w.document;
  const $ = s => doc.querySelector(s);
  const $$ = s => Array.from(doc.querySelectorAll(s));
  const click = el => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  const tick = () => new Promise(r => setTimeout(r, 0));
  const bodyText = () => $('#modalBody').textContent.replace(/\s+/g, ' ');

  /* 달력이 보여 주는 달을 맞출 때까지 ‹ › 를 누른다 (테스트를 돌리는 날짜와 상관없이) */
  async function gotoMonth(y, m) {
    for (let i = 0; i < 36; i++) {
      const label = ($('#studMonth') || {}).textContent || '';
      const hit = /(\d{4})년\s*(\d{1,2})월/.exec(label);
      if (hit && Number(hit[1]) === y && Number(hit[2]) === m) return true;
      const cur = hit ? Number(hit[1]) * 12 + Number(hit[2]) - 1 : 0;
      const want = y * 12 + m - 1;
      click($(`[data-act="${cur < want ? 'stud-next' : 'stud-prev'}"]`));
      await tick();
    }
    return false;
  }
  async function answerPrompt(values) {
    const prompt = $('.prompt');
    if (!prompt) return false;
    Object.keys(values).forEach(k => {
      const el = prompt.querySelector(`[name="${k}"]`);
      if (el) el.value = values[k];
    });
    click(prompt.querySelector('[data-x="ok"]'));
    await tick(); await tick();
    return true;
  }
  const dayCell = ds => $(`.stud-cell[data-date="${ds}"]`);

  console.log('▸ D-6 계획 자동 시드');
  const st = w.__GD.state;
  ok(!!st.study.daily && typeof st.study.daily === 'object', 'state.study.daily 가 생김');
  ok(st.study.dailySeeded === true, 'dailySeeded 플래그가 켜짐');
  let totalItems = 0;
  PLAN.forEach(([ds, n]) => {
    const day = st.study.daily[ds];
    totalItems += day ? day.items.length : 0;
  });
  ok(PLAN.every(([ds]) => !!st.study.daily[ds]), '12/13~12/19 7일이 모두 들어 있음', Object.keys(st.study.daily).join(','));
  ok(!Object.keys(st.study.daily).some(ds => ds < '2026-12-13'), '옛 계획(12/07~12/12)은 남지 않음', Object.keys(st.study.daily).sort().join(','));
  ok(totalItems === 14, 'D-6 계획 할 일 14개', totalItems);
  ok(st.study.daily['2026-12-13'].items.length === 1, 'D-6 은 1개(숏폼 완주)');
  ok(st.study.daily['2026-12-13'].title === 'D-6 · 휴무 · 숏폼 10단계 완료', 'D-6 제목', st.study.daily['2026-12-13'].title);
  ok(st.study.daily['2026-12-14'].title === 'D-5 · 휴무(LH 접수) · 개념 2일차', 'D-5 제목', st.study.daily['2026-12-14'].title);
  ok(st.study.daily['2026-12-19'].title.includes('14:50 부평상공회의소'), 'D-Day 제목');
  ok(st.study.daily['2026-12-13'].items[0].text === '미니앱 「10단계 숏폼」 1~10단계(70장) 완주', 'D-6 할 일 문구', st.study.daily['2026-12-13'].items[0].text);
  ok(st.study.daily['2026-12-13'].items[0].done === true, 'D-6 숏폼 완주는 이미 체크');
  ok(st.study.daily['2026-12-14'].items[0].text === '1과목 요약본 PDF 완독', 'D-5 첫 할 일 문구', st.study.daily['2026-12-14'].items[0].text);
  ok(st.study.daily['2026-12-14'].items[0].done === true, 'D-5 1과목 요약본 완독도 이미 체크');
  ok(st.study.daily['2026-12-14'].items.slice(1).every(i => i.done === false), 'D-5 나머지 2개는 미완료');
  ok(PLAN.slice(2).every(([ds]) => st.study.daily[ds].items.every(i => i.done === false)), '12/15~12/19 는 모두 체크 해제');
  ok(Object.values(st.study.daily).flatMap(d => d.items).filter(i => i.done).length === 2, '완료 체크는 모두 2건', Object.values(st.study.daily).flatMap(d => d.items).filter(i => i.done).length);
  const planText = Object.values(st.study.daily).flatMap(d => [d.title].concat(d.items.map(i => i.text))).join(' ');
  ok(!planText.includes('데이프렙'), 'D-6 계획 어디에도 데이프렙이 남지 않음 (무료 미니앱 CBT·요약본 기준)');
  ok(st.study.daily['2026-12-17'].items[0].text.includes('미니앱 CBT 기출 6세트'), '12/17 은 미니앱 CBT 6세트', st.study.daily['2026-12-17'].items[0].text);
  ok(st.study.daily['2026-12-18'].items.some(i => i.text.includes('유형별 drill')), '12/18 에 유형별 drill 복습');
  ok(!planText.includes('2024 상시'), 'D-6 계획에 2024년 기출이 남지 않음 (미니앱에서 2024 세트 제거)');
  ok(st.study.daily['2026-12-18'].items[0].text.includes('2026 상시 04'), '12/18 은 2026 상시 04(복원) 포함', st.study.daily['2026-12-18'].items[0].text);
  ok(st.study.daily['2026-12-19'].items[1].text.includes('14:50 부평상공회의소'), '12/19 시험 응시 문구', st.study.daily['2026-12-19'].items[1].text);

  console.log('▸ STUDY 모달 — 새 캘린더 섹션 + 기존 섹션 보존');
  click($('[data-act="open-study"]'));
  await tick();
  const text = bodyText();
  ok(text.includes('STUDY 캘린더'), 'STUDY 캘린더 섹션 표시');
  ok(text.includes('일별 목표'), '일별 목표 라벨 표시');
  ok(text.includes('이달의 목표') && text.includes('이주의 목표') && text.includes('오늘의 목표'), '기존 이달/이주/오늘 목표 보존');
  ok(text.includes('이번 달 시험·지원'), '기존 시험·지원 섹션 보존');
  ok(!!$('#studMonth') && $$('#studGrid .stud-cell').length >= 28, 'STUDY 캘린더 격자 렌더');
  ok($('#studGrid').closest('.stud-sec') === $('#studMonth').closest('.stud-sec'), '월 이동 버튼이 캘린더 섹션 안에 있음');

  console.log('▸ 월 이동');
  ok(await gotoMonth(2026, 11), '‹ 로 2026년 11월 이동', $('#studMonth').textContent);
  ok($('#studMonth').textContent.includes('2026년 11월'), '11월 제목', $('#studMonth').textContent);
  ok(!$('#studGrid').textContent.includes('/'), '11월엔 일별 목표가 없음');
  ok(await gotoMonth(2026, 12), '› 로 2026년 12월 복귀', $('#studMonth').textContent);
  ok($('.stud-sec .sec-count').textContent.includes('7일 · 2/14'), '12월 머리말에 7일 · 2/14', $('.stud-sec .sec-count').textContent);
  ok(dayCell('2026-12-13') && dayCell('2026-12-13').textContent.includes('1/1'), '12/13 칸에 1/1 표시', dayCell('2026-12-13') && dayCell('2026-12-13').textContent);
  ok(dayCell('2026-12-14') && dayCell('2026-12-14').textContent.includes('1/3'), '12/14 칸에 1/3 표시', dayCell('2026-12-14') && dayCell('2026-12-14').textContent);
  ok(!dayCell('2026-12-07') || !dayCell('2026-12-07').textContent.includes('/'), '12/07 칸엔 옛 계획 표시 없음');
  ok(dayCell('2026-12-19').textContent.includes('0/2'), '12/19 칸에 0/2 표시');
  ok(dayCell('2026-12-19').textContent.includes('컴활'), '시험일 칸에 컴활 배지');
  ok(dayCell('2026-12-13').getAttribute('aria-label').includes('12월 13일'), '날짜 칸 aria-label');

  console.log('▸ 날짜 선택 — 그날 목표·체크리스트');
  click(dayCell('2026-12-13'));
  await tick();
  const panel = () => $('.stud-day');
  ok(!!panel(), '날짜를 누르면 그날 패널이 열림');
  ok(panel().textContent.includes('D-6 · 휴무 · 숏폼 10단계 완료'), '목표 한 줄 표시');
  ok(panel().textContent.includes('12월 13일 (일)'), '날짜 표시');
  ok($$('.stud-day .check-row').length === 1, '할 일 1개 표시', $$('.stud-day .check-row').length);
  ok(panel().textContent.includes('1/1'), '진행률 1/1');
  ok(!!$('.stud-day .progress > i'), '진행률 바 있음');
  ok(!!$('[data-form="studitem"]'), '새 목표 추가 폼 있음');
  ok($$( '.stud-day .check-row .icon-x[data-act="stud-item-edit"]').length === 1, '할 일마다 ✏️ 수정 버튼');
  ok($$( '.stud-day .check-row .icon-x[data-act="stud-item-del"]').length === 1, '할 일마다 ✕ 삭제 버튼');
  ok($$('.stud-day .check-row.done').length === 1, '끝낸 숏폼은 완료 줄로 표시');

  console.log('▸ 12/14 — 1과목 요약본 완료 체크');
  click(dayCell('2026-12-14'));
  await tick();
  ok($$('.stud-day .check-row').length === 3, '12/14 는 할 일 3개', $$('.stud-day .check-row').length);
  ok(panel().textContent.includes('1/3'), '12/14 진행률 1/3');
  ok($$('.stud-day .check-row.done').length === 1, '1과목 요약본 줄만 완료 표시');
  ok($$('.stud-day .check-row.done')[0].textContent.includes('1과목 요약본 PDF 완독'), '완료된 줄이 1과목 요약본', $$('.stud-day .check-row.done')[0].textContent);
  click(dayCell('2026-12-13'));
  await tick();

  console.log('▸ 12/17 — 데이프렙 없이 미니앱 CBT 계획');
  click(dayCell('2026-12-17'));
  await tick();
  ok(panel().textContent.includes('CBT 기출 6세트'), '12/17 패널에 미니앱 CBT 6세트', panel().textContent.replace(/\s+/g, ' ').slice(0, 140));
  ok(!panel().textContent.includes('데이프렙'), '12/17 패널에 데이프렙이 없음');
  ok($$('.stud-day .check-row').length === 2, '12/17 할 일 2개', $$('.stud-day .check-row').length);
  click(dayCell('2026-12-18'));
  await tick();
  ok(panel().textContent.includes('유형별 drill 5종'), '12/18 패널에 유형별 drill', panel().textContent.replace(/\s+/g, ' ').slice(0, 160));
  click(dayCell('2026-12-13'));
  await tick();

  console.log('▸ 체크');
  click($('.stud-day .check-row .chk'));
  await tick();
  ok(w.__GD.state.study.daily['2026-12-13'].items.filter(i => i.done).length === 0, '체크를 풀면 상태에도 반영');
  ok(panel().textContent.includes('0/1'), '패널 진행률 0/1');
  ok(dayCell('2026-12-13').textContent.includes('0/1'), '캘린더 칸 0/1');
  ok($$('.stud-day .check-row.done').length === 0, '완료 줄 표시가 사라짐');

  console.log('▸ 할 일 추가');
  let form = $('[data-form="studitem"]');
  form.querySelector('input[name="text"]').value = '20:30~21:00 오답 노트 정리';
  form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await tick();
  ok($$('.stud-day .check-row').length === 2, '할 일 2개로 늘어남', $$('.stud-day .check-row').length);
  ok(panel().textContent.includes('오답 노트 정리'), '추가한 할 일 표시');
  ok(dayCell('2026-12-13').textContent.includes('0/2'), '캘린더 칸 0/2');
  ok(w.__GD.state.study.daily['2026-12-13'].items.length === 2, '상태에 2개 저장');

  console.log('▸ 할 일 수정 (✏️)');
  click($('.stud-day .check-row:nth-child(1) .icon-x[data-act="stud-item-edit"]'));
  await tick();
  ok(!!$('.prompt'), '수정 카드가 열림');
  ok(await answerPrompt({ text: '09:00~09:30 기초 진단 (수정)' }), '수정 카드 저장');
  ok(w.__GD.state.study.daily['2026-12-13'].items[0].text === '09:00~09:30 기초 진단 (수정)', '첫 할 일 문구 교체');
  ok(panel().textContent.includes('기초 진단 (수정)'), '화면에 수정 문구 반영');

  console.log('▸ 할 일 삭제 (✕)');
  const before = w.__GD.state.study.daily['2026-12-13'].items.length;
  click($('.stud-day .check-row:nth-child(2) .icon-x[data-act="stud-item-del"]'));
  await tick();
  ok(w.__GD.state.study.daily['2026-12-13'].items.length === before - 1, '상태에서 삭제', before);
  ok($$('.stud-day .check-row').length === before - 1, '화면에서도 삭제');
  ok(!panel().textContent.includes('오답 노트 정리'), '삭제한 문구가 사라짐');

  console.log('▸ 목표 한 줄 수정');
  click($('.stud-day .stud-title'));
  await tick();
  ok(await answerPrompt({ title: '1과목 1~7강 마무리하기' }), '목표 수정 저장');
  ok(w.__GD.state.study.daily['2026-12-13'].title === '1과목 1~7강 마무리하기', '제목 교체');
  ok(panel().textContent.includes('1과목 1~7강 마무리하기'), '화면에 새 제목');

  console.log('▸ 목표가 없던 날에 새로 만들기');
  click(dayCell('2026-12-20'));
  await tick();
  ok(panel().textContent.includes('12월 20일'), '12/20 패널 열림');
  ok(panel().textContent.includes('아직 할 일이 없어요'), '빈 날 안내');
  form = $('[data-form="studitem"]');
  form.querySelector('input[name="text"]').value = '가채점 확인';
  form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await tick();
  ok(w.__GD.state.study.daily['2026-12-20'].items.length === 1, '새 날짜에 할 일 저장');
  ok(dayCell('2026-12-20').textContent.includes('0/1'), '새 날짜 칸에 0/1');

  console.log('▸ 오늘로 돌아오기');
  click($('[data-act="stud-today"]'));
  await tick();
  const now = new Date();
  ok($('#studMonth').textContent.includes(`${now.getFullYear()}년 ${now.getMonth() + 1}월`), '오늘 버튼이 이번 달로', $('#studMonth').textContent);
  ok($('.stud-day') && $('.stud-day').textContent.includes(`${now.getMonth() + 1}월 ${now.getDate()}일`), '오늘 날짜가 선택됨', $('.stud-day') && $('.stud-day').textContent.slice(0, 40));

  console.log('▸ 시드 규칙 (normalize)');
  const seededFresh = w.__GD.normalize({ v: 3, study: {} });
  ok(Object.keys(seededFresh.study.daily).length === 7, '일별 목표가 없던 저장값엔 D-6 계획 7일이 들어감', Object.keys(seededFresh.study.daily).length);
  ok(seededFresh.study.dailySeeded === true, '시드 뒤 플래그 저장');
  const seededOnce = w.__GD.normalize({ v: 3, study: { daily: { '2026-12-07': { title: '내 목표', items: [{ id: 'a', text: '내 할 일', done: true }] } }, dailySeeded: true } });
  ok(Object.keys(seededOnce.study.daily).length === 1, 'dailySeeded 가 있으면 다시 채우지 않음', Object.keys(seededOnce.study.daily).join(','));
  ok(seededOnce.study.daily['2026-12-07'].title === '내 목표' && seededOnce.study.daily['2026-12-07'].items[0].done === true, '사용자가 고친 내용 그대로');
  const partial = w.__GD.normalize({ v: 3, study: { daily: { '2026-12-13': { title: '지운 날', items: [] } } } });
  ok(partial.study.daily['2026-12-13'].title === '지운 날' && Object.keys(partial.study.daily).length === 7, '일부만 있으면 없는 날만 채움', Object.keys(partial.study.daily).length);

  console.log('▸ 다시 열어도 사용자 수정 보존');
  const savedJson = w.localStorage.getItem('gayeon_dashboard_v3');
  ok(!!savedJson, 'localStorage 에 저장됨');
  const stored = JSON.parse(savedJson);
  ok(stored.study.dailySeeded === true, '저장값에 dailySeeded');
  const w2 = await makeDom(win => win.localStorage.setItem('gayeon_dashboard_v3', savedJson));
  const doc2 = w2.document;
  const $2 = s => doc2.querySelector(s);
  ok(w2.__GD.state.study.daily['2026-12-13'].title === '1과목 1~7강 마무리하기', '새로 열어도 수정한 제목');
  ok(w2.__GD.state.study.daily['2026-12-13'].items.length === 1, '새로 열어도 지운 항목이 되살아나지 않음', w2.__GD.state.study.daily['2026-12-13'].items.length);
  ok(w2.__GD.state.study.daily['2026-12-13'].items.some(i => i.text.includes('기초 진단 (수정)')), '수정한 할 일 유지');
  ok(w2.__GD.state.study.daily['2026-12-20'] && w2.__GD.state.study.daily['2026-12-20'].items.length === 1, '직접 만든 날짜도 유지');
  $2('[data-act="open-study"]').dispatchEvent(new w2.MouseEvent('click', { bubbles: true, cancelable: true }));
  await tick();
  for (let i = 0; i < 36; i++) {
    const label = ($2('#studMonth') || {}).textContent || '';
    const hit = /(\d{4})년\s*(\d{1,2})월/.exec(label);
    if (hit && Number(hit[1]) === 2026 && Number(hit[2]) === 12) break;
    const cur = hit ? Number(hit[1]) * 12 + Number(hit[2]) - 1 : 0;
    const want = 2026 * 12 + 11;
    $2(`[data-act="${cur < want ? 'stud-next' : 'stud-prev'}"]`).dispatchEvent(new w2.MouseEvent('click', { bubbles: true, cancelable: true }));
    await tick();
  }
  $2('.stud-cell[data-date="2026-12-13"]').dispatchEvent(new w2.MouseEvent('click', { bubbles: true, cancelable: true }));
  await tick();
  const t2 = $2('#modalBody').textContent.replace(/\s+/g, ' ');
  ok(t2.includes('1과목 1~7강 마무리하기'), '다시 연 모달에 수정한 목표');
  ok(t2.includes('오답 노트 정리') === false, '지운 할 일은 다시 보이지 않음');
  ok($2('.stud-cell[data-date="2026-12-13"]').textContent.includes('0/1'), '다시 열어도 진행률 0/1');

  console.log('▸ 홈 캘린더와 분리');
  const homeCal = doc2.querySelector('#calGrid').textContent;
  ok(!homeCal.includes('09:00'), '홈 캘린더에는 일별 목표 체크리스트가 섞이지 않음');

  console.log('\n──────────────────────────────');
  console.log(results.join('\n'));
  console.log(`STUDY 캘린더·일별 목표: ${pass} 통과 · ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
