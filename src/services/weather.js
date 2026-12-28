/* ══════════════════════════════════════════════════════
   가연님 대시보드 — services/weather.js
   날씨 API(Open-Meteo) 조회 · 가공 · 위치
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, WEEK_KO, daysBetween, esc, isoOf, pad2, parseISO, todayISO } from '../lib/helpers.js?v=60';
import { ui } from '../state/uiState.js?v=60';
import { openModal, renderModal } from '../ui/modal.js?v=60';

export const WX = {
  0: ['☀️', '맑음'], 1: ['🌤️', '대체로 맑음'], 2: ['⛅', '구름 조금'], 3: ['☁️', '흐림'],
  45: ['🌫️', '안개'], 48: ['🌫️', '안개'],
  51: ['🌦️', '약한 이슬비'], 53: ['🌦️', '이슬비'], 55: ['🌧️', '이슬비'],
  56: ['🌧️', '어는 이슬비'], 57: ['🌧️', '어는 이슬비'],
  61: ['🌦️', '약한 비'], 63: ['🌧️', '비'], 65: ['🌧️', '강한 비'],
  66: ['🌧️', '어는 비'], 67: ['🌧️', '어는 비'],
  71: ['🌨️', '약한 눈'], 73: ['🌨️', '눈'], 75: ['❄️', '강한 눈'], 77: ['🌨️', '눈알갱이'],
  80: ['🌦️', '소나기'], 81: ['🌧️', '소나기'], 82: ['⛈️', '강한 소나기'],
  85: ['🌨️', '소낙눈'], 86: ['❄️', '소낙눈'],
  95: ['⛈️', '뇌우'], 96: ['⛈️', '뇌우·우박'], 99: ['⛈️', '뇌우·우박'],
};
export const WX_CACHE_KEY = 'gayeon_wx_v1';
export const WX_POS_KEY = 'gayeon_wx_pos_v1';
export const INCHEON = { lat: 37.4563, lon: 126.7052, name: '인천' };
export const wxState = { pos: null, place: '인천', note: '', data: null, days: [], hours: [], at: 0, status: 'idle', busy: false };

export function readWxPos() {
  try {
    const p = JSON.parse(localStorage.getItem(WX_POS_KEY) || 'null');
    if (p && isFinite(p.lat) && isFinite(p.lon)) return p;
  } catch (e) {}
  return null;
}
export function saveWxPos(p) { try { localStorage.setItem(WX_POS_KEY, JSON.stringify(p)); } catch (e) {} }
export function applyWxPos(pos, note) {
  wxState.pos = pos;
  wxState.place = (pos && pos.name) || '현 위치';
  wxState.note = note || '';
  const el = $('#wxPlace'); if (el) el.textContent = wxState.place;
}
export const wxOf = code => WX[code] || ['🌥️', '구름'];
export function paintWeather(j) {
  const cur = j.current || {};
  const daily = j.daily || {};
  const [emoji, label] = wxOf(cur.weather_code != null ? cur.weather_code : 0);
  $('#wxIcon').textContent = emoji;
  $('#wxTemp').textContent = `${Math.round(cur.temperature_2m)}°`;
  $('#wxDesc').textContent = label;
  const hi = daily.temperature_2m_max ? Math.round(daily.temperature_2m_max[0]) : null;
  const lo = daily.temperature_2m_min ? Math.round(daily.temperature_2m_min[0]) : null;
  const parts = [];
  if (hi != null) parts.push(`최고 ${hi}°`);
  if (lo != null) parts.push(`최저 ${lo}°`);
  if (cur.apparent_temperature != null) parts.push(`체감 ${Math.round(cur.apparent_temperature)}°`);
  if (cur.relative_humidity_2m != null) parts.push(`습도 ${cur.relative_humidity_2m}%`);
  if (cur.wind_speed_10m != null) parts.push(`바람 ${Math.round(cur.wind_speed_10m)}km/h`);
  $('#wxExtra').innerHTML = parts.map(p => `<span>${esc(p)}</span>`).join('');
}

/* 10일 예보 · 오늘 시간대별 — 현 위치(없으면 인천) 기준 Open-Meteo */
export async function fetchWx(pos) {
  const url = 'https://api.open-meteo.com/v1/forecast'
    + `?latitude=${pos.lat}&longitude=${pos.lon}`
    + '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m'
    + '&hourly=temperature_2m,weather_code,relative_humidity_2m,precipitation_probability'
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset'
    + '&timezone=Asia%2FSeoul&forecast_days=10';
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('weather http ' + res.status);
  return res.json();
}
export function wxNextHours(j, n = 8) {
  const H = j.hourly || {}, times = H.time || [];
  const now = new Date();
  const stamp = `${isoOf(now)}T${pad2(now.getHours())}:00`;
  let i = times.findIndex(t => t >= stamp);
  if (i < 0) i = 0;
  return times.slice(i, i + n).map((t, k) => ({
    time: t,
    temp: H.temperature_2m ? H.temperature_2m[i + k] : null,
    code: H.weather_code ? H.weather_code[i + k] : 0,
    rain: H.precipitation_probability ? H.precipitation_probability[i + k] : null,
  }));
}
export function wxNextDays(j) {
  const D = j.daily || {}, times = D.time || [];
  return times.slice(0, 10).map((t, i) => ({
    date: t,
    code: D.weather_code ? D.weather_code[i] : 0,
    hi: D.temperature_2m_max ? D.temperature_2m_max[i] : null,
    lo: D.temperature_2m_min ? D.temperature_2m_min[i] : null,
    rain: D.precipitation_probability_max ? D.precipitation_probability_max[i] : null,
    wind: D.wind_speed_10m_max ? D.wind_speed_10m_max[i] : null,
    sunrise: D.sunrise ? D.sunrise[i] : null,
    sunset: D.sunset ? D.sunset[i] : null,
  }));
}
export function wxDayLabel(ds) {
  const diff = daysBetween(todayISO(), ds);
  if (diff === 0) return '오늘';
  if (diff === 1) return '내일';
  const d = parseISO(ds);
  return `${d.getMonth() + 1}/${d.getDate()} (${WEEK_KO[d.getDay()]})`;
}

/* 역지오코딩 — 실패해도 예보는 계속 (이름만 '현 위치') */
export async function reverseGeocode(lat, lon) {
  try {
    const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=ko`, { cache: 'no-store' });
    if (r.ok) {
      const j = await r.json();
      const name = j.city || j.locality || j.principalSubdivision || '';
      if (name) return name;
    }
  } catch (e) {}
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=ko`, { cache: 'no-store' });
    if (r.ok) {
      const j = await r.json(); const a = j.address || {};
      const name = a.city || a.town || a.county || a.borough || a.suburb || '';
      if (name) return name;
    }
  } catch (e) {}
  return '현 위치';
}
export function wxLocate() {
  return new Promise(resolve => {
    const g = typeof navigator !== 'undefined' ? navigator.geolocation : null;
    if (!g || !g.getCurrentPosition) return resolve({ pos: null, note: '이 기기에서는 위치를 못 받아 인천 기준으로 보여드려요' });
    let done = false;
    const finish = v => { if (!done) { done = true; clearTimeout(timer); resolve(v); } };
    const timer = setTimeout(() => finish({ pos: null, note: '위치를 찾는 데 시간이 걸려 인천 기준으로 보여드려요' }), 9000);
    try {
      g.getCurrentPosition(async p => {
        const lat = p.coords.latitude, lon = p.coords.longitude;
        const name = await reverseGeocode(lat, lon);
        const pos = { lat, lon, name, ts: Date.now(), src: 'geo' };
        saveWxPos(pos);
        finish({ pos, note: '' });
      }, err => {
        const code = err && err.code;
        finish({ pos: null, note: code === 1 ? '위치 권한이 없어 인천 기준이에요' : '위치를 못 찾아 인천 기준으로 보여드려요' });
      }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 10 * 60 * 1000 });
    } catch (e) { finish({ pos: null, note: '위치를 못 받아 인천 기준으로 보여드려요' }); }
  });
}

export async function wxRefresh(useGeo) {
  if (wxState.busy) return;
  wxState.busy = true; wxState.status = 'loading';
  if (ui.openModalType === 'weather') renderModal();
  try {
    if (useGeo) {
      const r = await wxLocate();
      if (r && r.pos) applyWxPos(r.pos, '');
      else applyWxPos(wxState.pos && wxState.pos.src === 'geo' ? wxState.pos : Object.assign({}, INCHEON), (r && r.note) || '위치 권한이 없어 인천 기준이에요');
    }
    const pos = wxState.pos || Object.assign({}, INCHEON);
    const j = await fetchWx(pos);
    wxState.data = j;
    wxState.hours = wxNextHours(j, 8);
    wxState.days = wxNextDays(j);
    wxState.at = Date.now();
    wxState.status = 'ready';
    try { localStorage.setItem(WX_CACHE_KEY, JSON.stringify({ t: Date.now(), d: j, pos, place: wxState.place })); } catch (e) {}
    paintWeather(j);
  } catch (e) {
    wxState.status = 'error';
    if (!wxState.data) {
      const desc = $('#wxDesc');
      if (desc) desc.textContent = '날씨를 불러오지 못했어요';
      const extra = $('#wxExtra');
      if (extra && wxState.pos) extra.innerHTML = `<span>${esc(wxState.place)} 기준 · 잠시 뒤 다시 시도할게요</span>`;
    }
  } finally {
    wxState.busy = false;
    if (ui.openModalType === 'weather') renderModal();
  }
}

export function openWeather() {
  const saved = readWxPos();
  if (!wxState.pos) applyWxPos(saved || Object.assign({}, INCHEON), saved ? '' : '');
  openModal('weather');
  wxRefresh(true);
}
export async function loadWeather(opts = {}) {
  try {
    const cached = JSON.parse(localStorage.getItem(WX_CACHE_KEY) || 'null');
    if (cached && cached.d && Date.now() - cached.t < 30 * 60 * 1000) {
      if (cached.pos) applyWxPos(cached.pos, '');
      paintWeather(cached.d);
      wxState.data = cached.d; wxState.at = cached.t;
      wxState.hours = wxNextHours(cached.d, 8);
      wxState.days = wxNextDays(cached.d);
    }
  } catch (e) {}
  let pos = readWxPos();
  /* 이미 위치를 허용해 둔 기기라면 묻지 않고 조용히 현 위치 사용 */
  if (!pos && opts.silentLocate) {
    try {
      const perm = navigator.permissions && await navigator.permissions.query({ name: 'geolocation' });
      if (perm && perm.state === 'granted') {
        const r = await wxLocate();
        if (r && r.pos) pos = r.pos;
      }
    } catch (e) {}
  }
  if (!pos) pos = Object.assign({}, INCHEON);
  applyWxPos(pos, '');
  try {
    const j = await fetchWx(pos);
    wxState.data = j;
    wxState.hours = wxNextHours(j, 8);
    wxState.days = wxNextDays(j);
    wxState.at = Date.now();
    wxState.status = 'ready';
    localStorage.setItem(WX_CACHE_KEY, JSON.stringify({ t: Date.now(), d: j, pos, place: wxState.place }));
    paintWeather(j);
    if (ui.openModalType === 'weather') renderModal();
  } catch (e) {
    wxState.status = 'error';
    const desc = $('#wxDesc');
    if (desc) desc.textContent = '날씨를 불러오지 못했어요';
    const extra = $('#wxExtra');
    if (extra) extra.innerHTML = `<span>${esc(wxState.place)} 기준 · 잠시 뒤 다시 시도할게요</span>`;
  }
}
