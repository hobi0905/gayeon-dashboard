/* 테스트 공용 로더 — 앱 소스를 파일 구조와 상관없이 읽어 옵니다.
   · loadCss()        : index.html이 실제로 부르는 스타일시트를 순서대로 이어 붙인다.
   · loadAppSource()  : 브라우저가 부르는 진입점(src/main.js)을 import 그래프 순서(ESM 평가 순서)로
                        따라가 모듈 본문을 이어 붙여 하나의 고전 스크립트 문자열로 만든다
                        (jsdom 창에서 그대로 eval).

   브라우저는 <script type="module" src="src/main.js">로 그대로 실행하고,
   테스트는 같은 모듈 소스를 하나의 스코프로 합쳐 실행한다 — 두 쪽이 같은 코드를 본다. */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const ENTRY = path.join(SRC, 'main.js');

/* index.html의 <link rel="stylesheet" href="..."> */
function cssHrefs() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const out = [];
  const re = /<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) {
    const href = m[1];
    if (/^https?:|^\/\//.test(href)) continue;      /* 구글 폰트 같은 외부 링크는 제외 */
    out.push(href.split('?')[0]);
  }
  return out;
}

function loadCss() {
  return cssHrefs()
    .map(href => fs.readFileSync(path.join(ROOT, href), 'utf8'))
    .join('\n');
}

/* 한 파일의 import 문에서 모듈 경로를 적힌 순서대로 뽑는다 (import는 한 줄) */
function importsOf(code) {
  const out = [];
  const re = /^\s*import\s+(?:[\s\S]*?\s+from\s+)?'([^']+)';?[ \t]*$/gm;
  let m;
  while ((m = re.exec(code))) out.push(m[1]);
  return out;
}

/* import 그래프를 ESM과 같은 순서로 따라간다 (자기 자신을 먼저 방문 표시 → 순환 import 안전) */
function moduleOrder(entryFile) {
  const seen = new Set();
  const order = [];
  const visit = file => {
    if (seen.has(file)) return;
    seen.add(file);
    const code = fs.readFileSync(file, 'utf8');
    for (const spec of importsOf(code)) {
      if (!spec.startsWith('.')) continue;                 /* 외부 패키지(supabase 등)는 브라우저 몫 */
      visit(path.resolve(path.dirname(file), spec.split('?')[0]));   /* ?v= 캐시 버스터는 파일 경로에서 뺀다 */
    }
    order.push(file);
  };
  visit(entryFile);
  return order;
}

/* 모듈 문법만 지우고 본문은 그대로 둔다 — import는 한 줄, export는 선언 앞에만 쓴다 */
function stripModuleSyntax(code) {
  const lines = code.split('\n');
  const out = [];
  for (const line of lines) {
    if (/^\s*import\b/.test(line)) continue;
    out.push(line.replace(/^(\s*)export\s+default\s+/, '$1').replace(/^(\s*)export\s+/, '$1'));
  }
  return out.join('\n');
}

function loadAppSource() {
  const files = moduleOrder(ENTRY);
  const bodies = files.map(f => stripModuleSyntax(fs.readFileSync(f, 'utf8')));
  return `(() => {\n'use strict';\n${bodies.join('\n')}\n})();\n`;
}

/* 구조 검증용: 진입점에서 닿는 모듈 목록 (ESM 평가 순서, 상대 경로) */
function appModulePaths() {
  return moduleOrder(ENTRY).map(f => path.relative(ROOT, f).split(path.sep).join('/'));
}

module.exports = { ROOT, SRC, ENTRY, loadCss, loadAppSource, appModulePaths, moduleOrder, importsOf, stripModuleSyntax };
