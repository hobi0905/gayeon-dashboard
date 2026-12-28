/* 모듈 구조 + 실제 ESM 실행 테스트
   - 브라우저가 쓰는 그대로(src/main.js 를 ES 모듈로 import) 앱을 띄워 본다.
   - 다른 테스트는 모듈을 한 스코프로 합쳐 실행하지만, 이 테스트는 진짜 import 그래프로 돌린다.
   실행: node tests/modules.test.js */
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { JSDOM } = require('jsdom');
const { ROOT, SRC, ENTRY, appModulePaths, importsOf } = require('./harness');

let pass = 0, fail = 0;
const results = [];
function ok(cond, name, extra) {
  if (cond) { pass++; results.push(`  ✅ ${name}`); }
  else { fail++; results.push(`  ❌ ${name}${extra ? ' — ' + extra : ''}`); }
}

const rel = f => path.relative(ROOT, f).split(path.sep).join('/');

/* 모든 src/*.js */
function allModuleFiles(dir = SRC) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) out.push(...allModuleFiles(full));
    else if (name.endsWith('.js')) out.push(full);
  }
  return out.sort();
}

/* 파일이 내보내는 이름들 (const a = 1, b = 2 처럼 한 줄에 여러 개도 센다) */
function exportNames(code) {
  const names = new Set();
  const re = /^\s*export\s+(?:async\s+)?(?:function|class)\s+([A-Za-z_$][\w$]*)/gm;
  let m;
  while ((m = re.exec(code))) names.add(m[1]);
  for (const ln of code.split('\n')) {
    const m2 = /^\s*export\s+(?:const|let|var)\s+(.+)$/.exec(ln);
    if (!m2) continue;
    let depth = 0, cur = '', quote = '', i = 0;
    const body = m2[1];
    const push = part => { const n = /^\s*([A-Za-z_$][\w$]*)/.exec(part); if (n) names.add(n[1]); };
    while (i < body.length) {
      const ch = body[i];
      if (quote) {
        if (ch === '\\') { cur += ch; i++; if (i < body.length) cur += body[i]; i++; continue; }
        if (ch === quote) quote = '';
        cur += ch; i++; continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') { quote = ch; cur += ch; i++; continue; }
      if (ch === '(' || ch === '[' || ch === '{') depth++;
      else if (ch === ')' || ch === ']' || ch === '}') depth--;
      else if (ch === ';' && depth <= 0) break;
      else if (ch === ',' && depth <= 0) { push(cur); cur = ''; i++; continue; }
      cur += ch; i++;
    }
    push(cur);
  }
  return names;
}

/* import { a, b as c } from './x.js' → [{names, spec}] */
function namedImports(code) {
  const out = [];
  const re = /^\s*import\s+(?:\{([^}]*)\}\s+from\s+)?'([^']+)';?[ \t]*$/gm;
  let m;
  while ((m = re.exec(code))) {
    out.push({ names: (m[1] || '').split(',').map(s => s.trim().split(/\s+as\s+/)[0]).filter(Boolean), spec: m[2] });
  }
  return out;
}

(async () => {
  console.log('▸ 모듈 구조');
  const files = allModuleFiles();
  const reachable = new Set(appModulePaths());
  ok(reachable.size === files.length, '진입점에서 모든 모듈에 닿음 (고아 모듈 없음)', `${reachable.size}/${files.length}`);
  const orphans = files.map(rel).filter(p => !reachable.has(p));
  ok(orphans.length === 0, '고아 모듈 없음', orphans.join(', '));
  ok(reachable.has('src/main.js'), '진입점 src/main.js 가 그래프에 있음');
  ok(/<script\s+type="module"\s+src="src\/main\.js/.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')),
    'index.html 이 src/main.js 를 모듈로 불러옴');

  const owners = new Map();
  let missingTarget = [], missingExport = [];
  for (const f of files) {
    const code = fs.readFileSync(f, 'utf8');
    for (const { names, spec } of namedImports(code)) {
      if (!spec.startsWith('.')) { missingTarget.push(`${rel(f)} → ${spec} (외부 패키지는 쓰지 않음)`); continue; }
      const target = path.resolve(path.dirname(f), spec.split('?')[0]);   /* ?v= 캐시 버스터 제거 후 파일 확인 */
      if (!fs.existsSync(target)) { missingTarget.push(`${rel(f)} → ${spec}`); continue; }
      const exported = exportNames(fs.readFileSync(target, 'utf8'));
      for (const n of names) if (!exported.has(n)) missingExport.push(`${rel(f)}: ${n} ← ${rel(target)}`);
    }
  }
  ok(missingTarget.length === 0, '모든 import 경로가 실제 파일', missingTarget.slice(0, 4).join(' | '));
  ok(missingExport.length === 0, '모든 import 이름을 상대 모듈이 export 함', missingExport.slice(0, 6).join(' | '));

  /* 캐시 버스터 — index.html 진입점 버전과 모든 상대 import 의 ?v= 가 같아야 모듈이 한 인스턴스로 새로 받아진다 */
  const htmlSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const entryV = (/src\/main\.js\?v=(\d+)/.exec(htmlSrc) || [])[1];
  const badVer = [];
  let relImports = 0;
  for (const f of files) {
    for (const spec of importsOf(fs.readFileSync(f, 'utf8'))) {
      if (!spec.startsWith('.')) continue;
      relImports++;
      const m = /\?v=(\d+)$/.exec(spec);
      if (!m || m[1] !== entryV) badVer.push(`${rel(f)} → ${spec}`);
    }
  }
  ok(!!entryV && relImports > 0 && badVer.length === 0, '상대 import 모두 진입점과 같은 ?v= 캐시 버스터를 가짐', `${relImports}건 · ${badVer.slice(0, 4).join(' | ')}`);

  /* 모듈 사이에 같은 이름의 최상단 선언이 없어야 한다 (합쳐서 실행하는 테스트·유지보수 안전) */
  const seen = new Map();
  const dupes = [];
  for (const f of files) {
    for (const n of exportNames(fs.readFileSync(f, 'utf8'))) {
      if (seen.has(n)) dupes.push(`${n} (${rel(seen.get(n))} · ${rel(f)})`);
      else seen.set(n, f);
    }
  }
  ok(dupes.length === 0, '모듈 간 최상단 이름 충돌 없음', dupes.slice(0, 6).join(' | '));

  /* import 문은 한 줄 (테스트 로더가 그대로 읽는다) */
  const multiline = [];
  for (const f of files) {
    const lines = fs.readFileSync(f, 'utf8').split('\n');
    lines.forEach((ln, i) => {
      if (/^\s*import\b/.test(ln) && !/;\s*$/.test(ln)) multiline.push(`${rel(f)}:${i + 1}`);
    });
  }
  ok(multiline.length === 0, 'import 문은 한 줄로 유지', multiline.slice(0, 4).join(', '));

  console.log('▸ 진짜 ESM 으로 앱 부팅');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
  const dom = new JSDOM(html, {
    url: 'https://hobi0905.github.io/gayeon-dashboard/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const w = dom.window;
  const errors = [];
  w.console.error = (...a) => errors.push(a.join(' '));
  w.addEventListener('error', ev => errors.push('window.error: ' + (ev.message || '')));

  globalThis.window = w;
  globalThis.document = w.document;
  globalThis.navigator = w.navigator;
  globalThis.location = w.location;
  globalThis.localStorage = w.localStorage;
  globalThis.HTMLElement = w.HTMLElement;
  globalThis.Element = w.Element;
  globalThis.Node = w.Node;
  globalThis.Event = w.Event;
  globalThis.MouseEvent = w.MouseEvent;
  globalThis.KeyboardEvent = w.KeyboardEvent;
  globalThis.Image = w.Image;
  globalThis.getComputedStyle = w.getComputedStyle.bind(w);
  globalThis.scrollTo = () => {};
  w.scrollTo = () => {};
  globalThis.fetch = w.fetch = () => Promise.reject(new Error('no network in test'));
  w.TextEncoder = TextEncoder;
  w.TextDecoder = TextDecoder;

  await import(pathToFileURL(ENTRY).href);
  await new Promise(r => setTimeout(r, 80));

  const $ = s => w.document.querySelector(s);
  const $$ = s => Array.from(w.document.querySelectorAll(s));
  ok(!!w.__GD, 'ESM 부팅 후 window.__GD 노출');
  ok(!!$('#pageTitle') && $$('.nav-btn').length === 6, '홈 화면 렌더 (타이틀·네비 6개)');
  ok(!!$('#ddayCard .dday-num'), 'D-DAY 카드 렌더');
  ok($$('.cal-cell:not(.out)').length >= 28, '홈 캘린더 렌더');
  ok(w.__GD.state && w.__GD.state.v === 3, '상태 로드 (v3)');
  ok(typeof w.__GD.normalize === 'function' && typeof w.__GD.financeStats === 'function', '테스트 훅 함수 노출');

  const click = el => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  ok($('#themeToggle') && w.document.body.dataset.theme === 'xmas', '기본 테마 크리스마스');
  click($('#themeToggle'));
  ok(w.document.body.dataset.theme === 'sky', '테마 전환 (ESM 경로)');
  click($('#themeToggle'));

  click($('[data-act="open-finance"]'));
  ok(!$('#modalRoot').hidden && $('#modalBody').textContent.includes('가계부 캘린더'), '가계부 모달 열림');
  click($('[data-act="modal-close"]'));
  click($('[data-act="open-invest"]'));
  ok($('#modalBody').textContent.includes('부채현황'), '투자·부채현황 모달 열림');
  click($('[data-act="modal-close"]'));
  click($('[data-act="open-study"]'));
  ok($('#modalBody').textContent.includes('이달의 목표'), 'STUDY 모달 열림');
  click($('[data-act="modal-close"]'));
  click($('[data-act="open-calendar"]'));
  ok(!!$('#calxMonth') && $$('#calxGrid .calx-cell').length >= 28, '큰 캘린더 모달 열림');
  click($('[data-act="calx-next"]'));
  ok(!!$('#calxMonth'), '큰 캘린더 월 이동');
  click($('[data-act="modal-close"]'));
  click($('[data-act="open-finalgoal"]'));
  ok(!$('#modalRoot').hidden && /최종재무목표/.test($('#modalTitle').textContent), '최종재무목표 모달 열림 (ESM 경로)', $('#modalTitle').textContent);
  ok($$('#modalBody .fg-stage').length === 4 && $('#modalBody').textContent.includes('KCB 728점'), '최종재무목표 4단계·수치 렌더');
  click($('[data-act="modal-close"]'));

  ok(errors.length === 0, '콘솔 에러 없음', errors.slice(0, 3).join(' | '));

  console.log('\n──────────────────────────────');
  console.log(results.join('\n'));
  console.log(`모듈 구조·ESM 부팅: ${pass} 통과 · ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
