/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/settings.js
   꾸미기 설정 모달 · 사진 조정 패널
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, esc } from '../lib/helpers.js?v=61';
import { F_CELL, presetRow } from '../lib/html.js?v=61';
import { CAT_PRESETS, COVER_PRESETS, DEFAULT_AVATAR, IMG_ADJUST_KINDS, THEMES, themeOf } from '../config/constants.js?v=61';
import { state } from '../state/store.js?v=61';
import { syncDetailText } from '../services/sync.js?v=61';
import { imgAdjustOf, imgAdjustSrc, imgAdjustStyle, imgAdjustValue } from '../services/images.js?v=61';
import { themeCover } from './home.js?v=61';

export function photoAdjustPanel(kind) {
  const meta = IMG_ADJUST_KINDS[kind];
  const zoom = imgAdjustValue(kind, 'zoom'), x = imgAdjustValue(kind, 'x'), y = imgAdjustValue(kind, 'y');
  const row = (axis, label, min, max, val, unit) => `<label class="pa-row"><span>${label}</span><input type="range" min="${min}" max="${max}" step="1" value="${val}" data-adjust="${kind}" data-axis="${axis}" aria-label="${meta.label} ${label}"><em id="pa${axis === 'zoom' ? 'Zoom' : axis === 'x' ? 'X' : 'Y'}-${kind}">${val}${unit}</em></label>`;
  return `<div class="pa-panel">
    <div class="pa-prev ${meta.frame}"><img id="paPv-${kind}" src="${esc(imgAdjustSrc(kind))}" alt="${esc(meta.label)}"${imgAdjustStyle(kind)}></div>
    <div class="pa-ctrl">
      <div class="pa-head"><b>${meta.label}</b><span class="pa-state" id="paState-${kind}">${imgAdjustOf(kind) ? '조정됨' : '기본값'}</span></div>
      ${row('zoom', '크기', 100, 200, zoom, '%')}
      ${row('x', '좌우', 0, 100, x, '%')}
      ${row('y', '위아래', 0, 100, y, '%')}
      <div class="pa-foot"><span class="hint">얼굴이 잘리면 크기를 키우고 위치를 옮겨 보세요 · 100%는 원래 크기</span><button class="btn tiny flat" data-act="img-reset" data-kind="${kind}">기본값으로</button></div>
    </div>
  </div>`;
}

/* ───────────── settings modal ───────────── */
export function renderSettingsModal() {
  const code = state.sync.code || '';
  const curTheme = themeOf(state);
  return `
    <section class="sec">
      <div class="sec-head"><h3><span class="em">🎨</span>테마</h3><span class="sec-note">지금 · ${esc(THEMES[curTheme].label)}</span></div>
      <div class="sec-card">
        <div class="theme-row">
          <button class="theme-opt ${curTheme === 'sky' ? 'on' : ''}" data-act="set-theme" data-theme="sky">
            <img src="assets/cover-sky-cat.jpg" alt="파스텔 하늘 테마">
            <b>🩵 파스텔 하늘</b><span>차분한 하늘색 · 화이트</span>
          </button>
          <button class="theme-opt ${curTheme === 'xmas' ? 'on' : ''}" data-act="set-theme" data-theme="xmas">
            <img src="assets/xmas-london-thumb.jpg" alt="크리스마스 테마">
            <b>🎄 12월 크리스마스</b><span>크림 · 딥 그린 · 레드 · 골드</span>
          </button>
        </div>
        <div class="hint">테마를 바꾸면 커버·고양이 카드 기본 사진과 색이 함께 바뀌어요. 상단 빠른 버튼으로도 바로 전환할 수 있어요.</div>
      </div>
    </section>

    <div class="set-grid">
      <div class="set-card">
        <h4>🖼 상단 커버</h4>
        <img class="thumb" src="${esc(state.cover || themeCover(curTheme))}" alt="cover">
        ${presetRow('cover', COVER_PRESETS, state.cover || themeCover(curTheme))}
        <div class="add-form btn-row">
          <button class="btn" data-act="pick-cover">내 사진 올리기</button>
          <button class="btn flat" data-act="reset-cover">기본으로</button>
        </div>
        <div class="hint">감성 사진 중에 고르거나, 내 사진을 올리면 아이패드 화면에 맞게 자동으로 줄여 저장해요.</div>
      </div>
      <div class="set-card">
        <h4>🐱 고양이 카드</h4>
        <img class="thumb arch" src="${esc(state.cat || (THEMES[curTheme] || THEMES.sky).cat)}" alt="cat">
        ${presetRow('cat', CAT_PRESETS, state.cat || (THEMES[curTheme] || THEMES.sky).cat)}
        <div class="add-form btn-row">
          <button class="btn" data-act="pick-cat">사진 바꾸기</button>
          <button class="btn flat" data-act="reset-cat">기본으로</button>
        </div>
        <div class="hint">아치형 카드에 들어갈 사진을 골라주세요.</div>
      </div>
      <div class="set-card">
        <h4>🐾 프로필 사진</h4>
        <div class="avatar-preview">
          <span class="avatar-frame big"><img class="avatar" id="avatarPreview" src="${esc(state.avatar || DEFAULT_AVATAR)}" alt="프로필"${imgAdjustStyle('avatar')}></span>
          <div class="hint">상단 제목 옆에 보이는 동그란 사진이에요. 하치와레 고양이가 기본값!</div>
        </div>
        <div class="add-form btn-row">
          <button class="btn" data-act="pick-avatar">프로필 사진 올리기</button>
          <button class="btn flat" data-act="reset-avatar">기본으로</button>
        </div>
      </div>
    </div>

    <section class="sec">
      <div class="sec-head"><h3><span class="em">🔍</span>사진 크기·위치</h3><span class="sec-note">고양이 얼굴이 잘리지 않게 맞춰보세요</span></div>
      <div class="sec-card pa-card">
        ${photoAdjustPanel('cover')}
        ${photoAdjustPanel('cat')}
        ${photoAdjustPanel('avatar')}
      </div>
    </section>

    <section class="sec">
      <div class="sec-head"><h3><span class="em">✍️</span>제목 · 인용구</h3></div>
      <div class="sec-card">
        <div class="add-form">
          ${F_CELL('제목', `<input class="in" id="setTitle" value="${esc(state.title)}" placeholder="My Dashboard" maxlength="40">`, 'full')}
          ${F_CELL('인용구', `<input class="in" id="setQuote" value="${esc(state.quote)}" placeholder="짧은 문장 하나" maxlength="80">`, 'full')}
          <button class="btn primary" data-act="save-hero-text">저장</button>
        </div>
        <div class="hint">홈 화면에서 제목과 인용구를 직접 눌러 고쳐도 바로 저장돼요.</div>
      </div>
    </section>

    <section class="sec">
      <div class="sec-head"><h3><span class="em">☁️</span>동기화</h3><span class="sec-note">아이패드 ↔ 아이폰 실시간</span></div>
      <div class="sec-card">
        <div class="code-box">
          <span class="code ${state.sync.enabled ? '' : 'blur'}" id="codeView">${esc(code)}</span>
          <button class="btn tiny" data-act="copy-code">복사</button>
        </div>
        <div class="add-form btn-row">
          <button class="btn" data-act="sync-now">지금 동기화</button>
          <button class="btn" data-act="join-code">다른 기기 코드 입력</button>
          <button class="btn flat" data-act="new-code">새 코드 만들기</button>
        </div>
        <div class="hint">같은 코드를 넣은 기기끼리 자동으로 맞춰져요. 기본 코드는 앱에 들어 있으니, 나만의 비밀 코드로 바꾸면 더 안전해요. (바꾸면 다른 기기에서도 새 코드를 입력해야 해요.)</div>
        <div class="hint" id="syncDetail">${esc(syncDetailText())}</div>
      </div>
    </section>

    <section class="sec">
      <div class="sec-head"><h3><span class="em">💾</span>데이터</h3></div>
      <div class="sec-card">
        <div class="add-form btn-row">
          <button class="btn" data-act="export-json">JSON 내보내기</button>
          <button class="btn" data-act="import-json">JSON 불러오기</button>
          <button class="btn flat" data-act="reset-all">전체 초기화</button>
        </div>
        <div class="hint">내보낸 파일은 아이패드 '파일' 앱에 저장돼요. 기기를 바꾸거나 백업할 때 쓰면 좋아요.</div>
      </div>
    </section>`;
}
