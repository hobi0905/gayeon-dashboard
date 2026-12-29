/* ══════════════════════════════════════════════════════
   가연님 대시보드 — services/sync.js
   Supabase + AES-GCM 암호화 동기화
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $ } from '../lib/helpers.js?v=61';
import { purgeRetiredSeeds } from '../config/constants.js?v=61';
import { LS_KEY, commit, normalize, pendingSeedCleanup, renderAll, setState, state } from '../state/store.js?v=61';

/* ───────────── sync (Supabase + AES-GCM) ───────────── */
export const SB_URL = 'https://dwsvrpxppmicykxuhkhg.supabase.co';
export const SB_KEY = 'sb_publishable_Xd0zebf6GG3fA43uC0Cl8w_ZzH4bZyr';
export const TE = new TextEncoder(), TD = new TextDecoder();

export let sbClient = null, sbChannel = null, pushTimer = null, applyingRemote = false;
export let lastSyncAt = 0, syncKind = '', syncMsg = '준비 중…', started = false;
/* 점검·스크린샷용 미리보기 모드(?preview=1) — 클라우드는 읽기만 하고 절대 쓰지 않는다.
   사용자 행(gayeon-dash-…)을 건드리지 않게 하려고, 새로 그린 화면을 살펴볼 때 주소에 붙여 쓴다. */
export const PREVIEW_ONLY = /[?&]preview=1\b/.test(location.search);

export const b64 = buf => btoa(String.fromCharCode.apply(null, new Uint8Array(buf)));
export const unb64 = s => { const bin = atob(s); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return arr; };
export const cryptoOk = () => !!(window.crypto && window.crypto.subtle && window.isSecureContext !== false);

export async function sha256Hex(str) {
  const h = await crypto.subtle.digest('SHA-256', TE.encode(str));
  return Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, '0')).join('');
}
export async function deriveKey(code, saltB64) {
  const base = await crypto.subtle.importKey('raw', TE.encode(code), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(saltB64), iterations: 120000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function seal(obj, code) {
  const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(code, salt);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, TE.encode(JSON.stringify(obj)));
  return { v: 1, s: salt, iv: b64(iv), ct: b64(ct) };
}
export async function unseal(payload, code) {
  const key = await deriveKey(code, payload.s);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(payload.iv) }, key, unb64(payload.ct));
  return JSON.parse(TD.decode(pt));
}
export async function rowIdFor(code) {
  const h = await sha256Hex('gayeon-dashboard::' + code);
  return 'gayeon-dash-' + h.slice(0, 16);
}
export function getClient() {
  if (!window.supabase) return null;
  if (!sbClient) sbClient = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false } });
  return sbClient;
}
export function stripLocal(s) {
  const copy = JSON.parse(JSON.stringify(s));
  delete copy.sync;
  delete copy.meta;
  return copy;
}
export function setSync(kind, msg) {
  syncKind = kind; syncMsg = msg;
  renderSyncBadge();
  const d = $('#syncDetail'); if (d) d.textContent = syncDetailText();
}
export function syncDetailText() {
  const when = lastSyncAt ? new Date(lastSyncAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '아직 없음';
  return `마지막 동기화: ${when} · ${syncMsg}`;
}
export function relTime(ts) {
  if (!ts) return '';
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return '방금';
  if (s < 3600) return `${Math.floor(s / 60)}분 전`;
  return `${Math.floor(s / 3600)}시간 전`;
}
export function renderSyncBadge() {
  const el = $('#syncBadge'); if (!el) return;
  if (!state.sync || !state.sync.code) { el.className = 'sync-badge'; el.textContent = '이 기기에만 저장 중'; return; }
  el.className = 'sync-badge ' + (syncKind || '');
  const icon = syncKind === 'ok' ? '🟢' : syncKind === 'warn' ? '🟡' : '☁️';
  el.textContent = `${icon} ${syncMsg}${lastSyncAt ? ' · ' + relTime(lastSyncAt) : ''}`;
}

export async function cloudPush() {
  if (PREVIEW_ONLY) return;
  if (!state.sync || !state.sync.code) return;
  if (!cryptoOk()) { setSync('warn', '보안 연결(https)에서만 동기화돼요'); return; }
  const client = getClient();
  if (!client) { setSync('warn', '동기화 모듈을 불러오는 중'); return; }
  try {
    const rowId = await rowIdFor(state.sync.code);
    const payload = { updatedAt: state.updatedAt, state: stripLocal(state) };
    const data = await seal(payload, state.sync.code);
    const { error } = await client.from('trip_dashboards').upsert(
      { sync_id: rowId, data, updated_at: new Date().toISOString() }, { onConflict: 'sync_id' });
    if (error) throw error;
    lastSyncAt = Date.now();
    setSync('ok', '동기화됨');
  } catch (e) {
    console.warn('push failed', e);
    setSync('warn', navigator.onLine === false ? '오프라인 · 기기에 저장됨' : '동기화 실패 · 기기에 저장됨');
  }
}

export async function cloudPull() {
  const client = getClient();
  if (!client) return null;
  const rowId = await rowIdFor(state.sync.code);
  const { data, error } = await client.from('trip_dashboards').select('data,updated_at').eq('sync_id', rowId).maybeSingle();
  if (error) throw error;
  if (!data || !data.data) return null;
  if (!data.data.ct) return null;
  const remote = await unseal(data.data, state.sync.code);
  return remote;
}

export function applyRemote(remote) {
  if (!remote || !remote.state) return;
  applyingRemote = true;
  const code = state.sync.code;
  const purged = purgeRetiredSeeds(remote.state);
  setState(normalize(remote.state));
  state.sync = { code, enabled: true };
  state.meta = { pristine: false };
  state.updatedAt = remote.updatedAt || Date.now();
  if (purged) state.updatedAt = Date.now();
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {}
  lastSyncAt = Date.now();
  renderAll();
  applyingRemote = false;
  /* 옛 시드 편입 일정이 남아 있던 클라우드를 깨끗한 내용으로 다시 올린다 */
  if (purged) schedulePush();
}

export function schedulePush() {
  if (!started || applyingRemote) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { cloudPush(); }, 1200);
}

/* 옛 시드 편입 일정을 지운 기기 내용을 클라우드에도 반영 (첫 pull 이후에만) */
export function flushSeedCleanup() {
  if (!pendingSeedCleanup) return;
  pendingSeedCleanup = false;
  commit();
}

export async function startSync() {
  started = true;
  if (!state.sync || !state.sync.code) { setSync('', '이 기기에만 저장 중'); return; }
  setSync('', '동기화 확인 중…');
  let remote = null;
  try { remote = await cloudPull(); }
  catch (e) { console.warn('pull failed', e); }
  if (remote) {
    if (state.meta && state.meta.pristine) { applyRemote(remote); setSync('ok', '클라우드에서 불러옴'); }
    else if ((remote.updatedAt || 0) > (state.updatedAt || 0)) { applyRemote(remote); setSync('ok', '최신 내용으로 맞춤'); }
    else { await cloudPush(); }
  } else {
    await cloudPush();
  }
  subscribeRealtime();
  flushSeedCleanup();
  setInterval(() => { if (!document.hidden) tickSync(); }, 60000);
}

export async function tickSync() {
  if (!state.sync || !state.sync.code || applyingRemote) return;
  try {
    const remote = await cloudPull();
    if (remote && (remote.updatedAt || 0) > (state.updatedAt || 0)) {
      applyRemote(remote);
      setSync('ok', '다른 기기에서 업데이트');
    } else if (!remote) { await cloudPush(); }
  } catch (e) { /* silent */ }
}

export function subscribeRealtime() {
  const client = getClient(); if (!client) return;
  if (sbChannel) { try { client.removeChannel(sbChannel); } catch (e) {} sbChannel = null; }
  rowIdFor(state.sync.code).then(rowId => {
    sbChannel = client.channel('gayeon-' + rowId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_dashboards', filter: `sync_id=eq.${rowId}` },
        () => { setTimeout(tickSync, 400); })
      .subscribe();
  }).catch(() => {});
}
