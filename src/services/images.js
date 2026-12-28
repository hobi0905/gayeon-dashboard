/* ══════════════════════════════════════════════════════
   가연님 대시보드 — services/images.js
   이미지 업로드/리사이즈 · 사진 크기·위치(imgAdjust) 적용
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, clampRange } from '../lib/helpers.js?v=60';
import { DEFAULT_AVATAR, IMG_ADJUST_KINDS, THEMES, themeOf } from '../config/constants.js?v=60';
import { LS_KEY, commit, normalize, setState, state } from '../state/store.js?v=60';
import { schedulePush } from './sync.js?v=60';
import { toast } from '../ui/modal.js?v=60';
import { themeCover } from '../ui/home.js?v=60';

/* ───────────── 사진 크기·위치 (확대 · 좌우 · 위아래) ─────────────
   state.imgAdjust = { cover|cat|avatar: { x: 0~100, y: 0~100, zoom: 100~200 } }
   값이 없으면 지금까지의 CSS 기본 구도(object-position) 그대로라 예전 저장값·클라우드 값도 안전하다. */

export function imgAdjustOf(kind) {
  return (state.imgAdjust && state.imgAdjust[kind]) || null;
}
export function imgAdjustValue(kind, axis) {
  const a = imgAdjustOf(kind);
  if (a && a[axis] != null) return a[axis];
  return axis === 'zoom' ? 100 : IMG_ADJUST_KINDS[kind][axis];
}
/* 실제 사진·미리보기에 바로 적용 — 값이 없으면 CSS 기본값으로 돌려놓는다 */
export function applyImgAdjust(el, kind) {
  if (!el || !el.style) return;
  const a = imgAdjustOf(kind);
  if (!a) { ['--ix', '--iy', '--izoom'].forEach(p => el.style.removeProperty(p)); return; }
  el.style.setProperty('--ix', `${a.x}%`);
  el.style.setProperty('--iy', `${a.y}%`);
  el.style.setProperty('--izoom', String(a.zoom / 100));
}
export function setImgAdjust(kind, axis, value) {
  const meta = IMG_ADJUST_KINDS[kind];
  if (!meta) return null;
  const a = Object.assign({ x: meta.x, y: meta.y, zoom: 100 }, imgAdjustOf(kind) || {});
  a[axis] = axis === 'zoom' ? clampRange(value, 100, 200, 100) : clampRange(value, 0, 100, a[axis]);
  if (!state.imgAdjust) state.imgAdjust = {};
  state.imgAdjust[kind] = a;
  return a;
}
/* 사진 조정값만 기기에 저장·동기화 (모달을 다시 그리지 않는 가벼운 저장) */
export function saveImgAdjust() {
  state.updatedAt = Date.now();
  if (state.meta) state.meta.pristine = false;
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {}
  schedulePush();
}
export function clearImgAdjust(kind) {
  if (!state.imgAdjust || !state.imgAdjust[kind]) return;
  delete state.imgAdjust[kind];
  if (!Object.keys(state.imgAdjust).length) state.imgAdjust = null;
}
export function imgAdjustStyle(kind) {
  const a = imgAdjustOf(kind);
  return a ? ` style="--ix:${a.x}%;--iy:${a.y}%;--izoom:${(a.zoom / 100).toFixed(2)}"` : '';
}
export function imgAdjustSrc(kind) {
  const t = themeOf(state);
  if (kind === 'cover') return state.cover || themeCover(t);
  if (kind === 'cat') return state.cat || (THEMES[t] || THEMES.sky).cat;
  return state.avatar || DEFAULT_AVATAR;
}

/* ───────────── images ───────────── */
export function resizeImage(file, maxW, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxW / img.width);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', quality));
      } catch (e) { reject(e); }
    };
    img.onerror = e => { URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}

export function setupFileInputs() {
  const mk = (id, maxW, key, msg) => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'image/*'; input.id = id; input.style.display = 'none';
    document.body.appendChild(input);
    input.addEventListener('change', async () => {
      const f = input.files && input.files[0]; if (!f) return;
      try {
        state[key] = await resizeImage(f, maxW);
        commit(); toast(msg);
      } catch (e) { toast('사진을 읽지 못했어요'); }
      input.value = '';
    });
    return input;
  };
  mk('coverFile', 1600, 'cover', '커버 사진을 바꿨어요');
  mk('catFile', 900, 'cat', '고양이 사진을 바꿨어요');
  mk('avatarFile', 600, 'avatar', '프로필 사진을 바꿨어요');

  const imp = document.createElement('input');
  imp.type = 'file'; imp.accept = 'application/json,.json'; imp.id = 'importFile'; imp.style.display = 'none';
  document.body.appendChild(imp);
  imp.addEventListener('change', () => {
    const f = imp.files && imp.files[0]; if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const parsed = JSON.parse(String(fr.result));
        if (!parsed || typeof parsed !== 'object') throw new Error('bad json');
        const code = state.sync.code;
        setState(normalize(parsed));
        state.sync = { code, enabled: true };
        state.meta = { pristine: false };
        state.updatedAt = Date.now();
        commit(); toast('불러왔어요');
      } catch (e) { toast('JSON 파일을 읽지 못했어요'); }
      imp.value = '';
    };
    fr.readAsText(f);
  });
}
