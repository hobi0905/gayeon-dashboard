/* 사진 크기·위치 조정 테스트 — 커버·고양이 카드·프로필 사진의
   확대(100~200%) · 좌우 · 위아래 위치가 미리보기와 실제 화면에 바로 반영되고
   state·localStorage(클라우드 동기화 대상)에 저장되는지 확인합니다.
   실행: NODE_PATH=<repo>/node_modules node tests/photo.test.js  */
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

(async () => {
  const w = await makeDom();
  const doc = w.document;
  const $ = s => doc.querySelector(s);
  const $$ = s => Array.from(doc.querySelectorAll(s));
  const click = el => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  const input = (el, value) => { el.value = String(value); el.dispatchEvent(new w.Event('input', { bubbles: true })); };
  const change = el => el.dispatchEvent(new w.Event('change', { bubbles: true }));
  const tick = () => new Promise(r => setTimeout(r, 0));
  const varOf = (el, name) => el && el.style ? el.style.getPropertyValue(name) : '';

  console.log('▸ 구조 — 프로필 사진은 테두리가 늘어나지 않는 프레임 안에');
  ok(!!$('.avatar-frame #avatarImg'), '헤더 프로필 사진이 .avatar-frame 안에 있음');

  console.log('▸ 설정 모달 — 사진 크기·위치 조절 UI');
  click($('[data-act="open-settings"]'));
  await tick();
  ok($('#modalBody').textContent.includes('사진 크기·위치'), '꾸미기에 사진 크기·위치 섹션');
  const panels = $$('#modalBody .pa-panel');
  ok(panels.length === 3, '커버·고양이·프로필 3개 패널', panels.length);
  const ranges = $$('#modalBody [data-adjust]');
  ok(ranges.length === 9, '패널마다 크기·좌우·위아래 3개 슬라이더(총 9개)', ranges.length);
  ok(!!$('#paPv-cover') && !!$('#paPv-cat') && !!$('#paPv-avatar'), '패널마다 실시간 미리보기 이미지');
  ok($$('#modalBody .pa-prev.arch').length === 1 && $$('#modalBody .pa-prev.round').length === 1, '고양이는 아치형, 프로필은 동그란 미리보기');
  const coverX = $('#modalBody [data-adjust="cover"][data-axis="x"]');
  const coverY = $('#modalBody [data-adjust="cover"][data-axis="y"]');
  const coverZ = $('#modalBody [data-adjust="cover"][data-axis="zoom"]');
  ok(coverZ.value === '100', '기본 크기 100%', coverZ.value);
  ok(coverX.value === '50' && coverY.value === '42', '커버 기본 위치 50% / 42%(지금까지 보던 구도)', `${coverX.value}/${coverY.value}`);
  const catY = $('#modalBody [data-adjust="cat"][data-axis="y"]');
  ok(catY.value === '50', '고양이 기본 위치 50%', catY.value);
  ok(coverZ.min === '100' && coverZ.max === '200', '크기 슬라이더 범위 100~200%', `${coverZ.min}~${coverZ.max}`);
  ok(coverX.min === '0' && coverX.max === '100', '위치 슬라이더 범위 0~100%', `${coverX.min}~${coverX.max}`);

  console.log('▸ 조절 — 고양이 사진 확대·이동이 바로 반영');
  const catZ = $('#modalBody [data-adjust="cat"][data-axis="zoom"]');
  input(catZ, 150);
  await tick();
  ok(w.__GD.state.imgAdjust && w.__GD.state.imgAdjust.cat.zoom === 150, '확대 값이 state에 저장', JSON.stringify(w.__GD.state.imgAdjust));
  ok(varOf($('#catImg'), '--izoom') === '1.5', '홈 고양이 카드에 배율 1.5 적용', varOf($('#catImg'), '--izoom'));
  ok(varOf($('#paPv-cat'), '--izoom') === '1.5', '미리보기에도 배율 1.5', varOf($('#paPv-cat'), '--izoom'));
  ok($('#paZoom-cat').textContent === '150%', '크기 값 표시 150%', $('#paZoom-cat').textContent);
  ok($('#paState-cat').textContent === '조정됨', '조정됨 표시');

  const catX = $('#modalBody [data-adjust="cat"][data-axis="x"]');
  input(catX, 30);
  const catYq = $('#modalBody [data-adjust="cat"][data-axis="y"]');
  input(catYq, 25);
  await tick();
  ok(varOf($('#catImg'), '--ix') === '30%' && varOf($('#catImg'), '--iy') === '25%', '좌우·위아래 위치가 고양이 카드에 적용', `${varOf($('#catImg'), '--ix')} ${varOf($('#catImg'), '--iy')}`);
  ok(varOf($('#paPv-cat'), '--ix') === '30%' && varOf($('#paPv-cat'), '--iy') === '25%', '미리보기 위치도 같이 움직임');
  ok($('#paX-cat').textContent === '30%' && $('#paY-cat').textContent === '25%', '위치 값 표시', `${$('#paX-cat').textContent} ${$('#paY-cat').textContent}`);

  console.log('▸ 저장 — 손을 떼면 state·localStorage에 저장');
  const catSliderNode = catYq;
  change(catYq);
  await tick();
  const saved = JSON.parse(w.localStorage.getItem('gayeon_dashboard_v3') || '{}');
  ok(saved.imgAdjust && saved.imgAdjust.cat && saved.imgAdjust.cat.zoom === 150 && saved.imgAdjust.cat.x === 30 && saved.imgAdjust.cat.y === 25,
    '고양이 조정값이 저장됨', JSON.stringify(saved.imgAdjust));
  ok($('#modalBody [data-adjust="cat"][data-axis="y"]') === catSliderNode, '손을 떼도 모달을 다시 그리지 않아 슬라이더가 그대로(드래그 끊김 없음)');

  console.log('▸ 커버·프로필도 각각 따로 조절');
  input($('#modalBody [data-adjust="cover"][data-axis="y"]'), 70);
  input($('#modalBody [data-adjust="avatar"][data-axis="zoom"]'), 180);
  await tick();
  ok(varOf($('#coverImg'), '--iy') === '70%', '커버 세로 위치 적용', varOf($('#coverImg'), '--iy'));
  ok(varOf($('#avatarImg'), '--izoom') === '1.8', '프로필 확대 적용', varOf($('#avatarImg'), '--izoom'));
  ok(varOf($('#catImg'), '--iy') === '25%', '커버를 건드려도 고양이 값은 그대로');
  change($('#modalBody [data-adjust="avatar"][data-axis="zoom"]'));
  await tick();
  ok(JSON.parse(w.localStorage.getItem('gayeon_dashboard_v3')).imgAdjust.avatar.zoom === 180, '프로필 조정값 저장');

  console.log('▸ 기본값으로 — 원래 구도로 복귀');
  const resetCat = $$('#modalBody [data-act="img-reset"]').find(b => b.dataset.kind === 'cat');
  ok(!!resetCat, '고양이 기본값 버튼 있음');
  click(resetCat);
  await tick();
  ok(!w.__GD.state.imgAdjust.cat, '고양이 조정값 삭제');
  ok(varOf($('#catImg'), '--izoom') === '' && varOf($('#catImg'), '--ix') === '', '고양이 카드가 CSS 기본 구도로 돌아감');
  ok($('#modalBody [data-adjust="cat"][data-axis="zoom"]').value === '100', '슬라이더도 100%로 복귀');
  ok(w.__GD.state.imgAdjust.cover && w.__GD.state.imgAdjust.cover.y === 70, '다른 사진 설정은 유지');

  console.log('▸ 다시 열어도 유지 (새로고침·클라우드 동기화 후)');
  const persisted = JSON.parse(w.localStorage.getItem('gayeon_dashboard_v3'));
  const w2 = await makeDom(win => win.localStorage.setItem('gayeon_dashboard_v3', JSON.stringify(persisted)));
  const d2 = w2.document;
  const $2 = s => d2.querySelector(s);
  const v2 = (el, name) => (el && el.style ? el.style.getPropertyValue(name) : '');
  ok(v2($2('#coverImg'), '--iy') === '70%', '새로 열어도 커버 위치 유지', v2($2('#coverImg'), '--iy'));
  ok(v2($2('#avatarImg'), '--izoom') === '1.8', '새로 열어도 프로필 확대 유지', v2($2('#avatarImg'), '--izoom'));
  ok(v2($2('#catImg'), '--izoom') === '', '초기화한 고양이는 기본값 유지');

  console.log('▸ 예전 저장값·클라우드 값 호환 (필드 없음 / 이상한 값)');
  const oldNorm = w.__GD.normalize({ v: 3, cover: null, cat: null, avatar: null });
  ok(oldNorm.imgAdjust === null, '사진 조정 필드가 없던 예전 데이터는 그대로(null)로 안전하게');
  const weird = w.__GD.normalize({ v: 3, imgAdjust: { cat: { x: '150', y: null, zoom: 999 }, cover: { x: -20 } } });
  ok(weird.imgAdjust.cat.x === 100 && weird.imgAdjust.cat.zoom === 200, '범위를 벗어난 값은 0~100 / 100~200으로 보정', JSON.stringify(weird.imgAdjust));
  ok(weird.imgAdjust.cat.y === 50, '빠진 위치 값은 기본값으로', JSON.stringify(weird.imgAdjust));
  ok(weird.imgAdjust.cover.x === 0, '음수는 0으로 보정', JSON.stringify(weird.imgAdjust));
  const none = w.__GD.normalize({ v: 3, imgAdjust: { nope: { x: 1 } } });
  ok(none.imgAdjust === null, '아는 사진이 아닌 값만 있으면 null');

  console.log('▸ CSS — 사진이 CSS 변수로 위치·배율을 받음');
  ok(/\.cover img\{[^}]*object-position:var\(--ix,[^)]*\) var\(--iy,[^)]*\)[^}]*transform:scale\(var\(--izoom,1\)\)/.test(css), '커버: object-position/scale 변수 + 기본 구도 fallback');
  ok(/\.cat-photo img\{[^}]*object-position:var\(--ix/.test(css), '고양이 카드: 위치 변수');
  ok(/\.avatar\{[^}]*object-position:var\(--ix/.test(css), '프로필 사진: 위치 변수');
  ok(/\.avatar-frame\{[^}]*overflow:hidden/.test(css), '프로필 프레임이 확대분을 잘라 테두리는 그대로');
  ok(/\.cover img\{object-position:var\(--ix,78%\)/.test(css), '폰 폭 기본 구도(78%)도 fallback으로 유지');
  ok(/\.pa-row input\[type="range"\]::-webkit-slider-runnable-track\{[^}]*background:#e7f1f9/.test(css), '슬라이더 트랙을 테마 밝은 색으로 직접 칠함');

  console.log('\n──────────────────────────────');
  console.log(results.join('\n'));
  console.log(`사진 크기·위치 조정: ${pass} 통과 · ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
