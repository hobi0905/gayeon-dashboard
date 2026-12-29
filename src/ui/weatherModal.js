/* ══════════════════════════════════════════════════════
   가연님 대시보드 — ui/weatherModal.js
   날씨 · 10일 예보 모달
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */
import { $, esc, todayISO } from '../lib/helpers.js?v=61';
import { wxDayLabel, wxOf, wxState } from '../services/weather.js?v=61';

/* ───────────── weather modal ───────────── */
export function renderWeatherModal() {
  const s = wxState;
  const stamp = s.at ? new Date(s.at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) : '';
  const top = `<div class="wxm-bar">
    <div class="wxm-where">
      <span class="wxm-place">📍 ${esc(s.place)}</span>
      ${s.note ? `<span class="wxm-note">${esc(s.note)}</span>` : ''}
      ${stamp ? `<span class="wxm-stamp">${esc(stamp)} 기준</span>` : ''}
    </div>
    <button class="btn tiny flat wxm-reload" data-act="wx-relocate"${s.busy ? ' disabled' : ''}>${s.busy ? '불러오는 중…' : '📍 현 위치 다시 불러오기'}</button>
  </div>`;

  if (!s.data) {
    const msg = s.status === 'error'
      ? `${esc(s.place)} 날씨를 불러오지 못했어요 · 잠시 뒤 다시 시도해 주세요`
      : '날씨를 불러오는 중이에요…';
    return top + `<section class="sec"><div class="wxm-loading">${msg}</div></section>`;
  }

  const cur = s.data.current || {};
  const [em, label] = wxOf(cur.weather_code != null ? cur.weather_code : 0);
  const d0 = s.days[0] || {};
  const rainNow = d0.rain != null ? d0.rain : (s.hours.length ? s.hours[0].rain : null);
  const stat = (k, v) => `<div class="wxm-stat"><span>${k}</span><b>${v}</b></div>`;
  const hhmm = t => (t && t.length >= 16 ? t.slice(11, 16) : '');

  const today = `<section class="sec">
    <div class="sec-head"><h3><span class="em">🌤️</span>오늘</h3><span class="sec-note">${esc(wxDayLabel(d0.date || todayISO()))} · ${esc(label)}</span></div>
    <div class="wxm-today">
      <div class="wxm-now">
        <div class="wxm-big-emoji">${em}</div>
        <div>
          <div class="wxm-now-temp">${Math.round(cur.temperature_2m)}°</div>
          <div class="wxm-now-desc">${esc(label)}</div>
        </div>
      </div>
      <div class="wxm-stats">
        ${stat('체감', cur.apparent_temperature != null ? `${Math.round(cur.apparent_temperature)}°` : '-')}
        ${stat('습도', cur.relative_humidity_2m != null ? `${cur.relative_humidity_2m}%` : '-')}
        ${stat('바람', cur.wind_speed_10m != null ? `${Math.round(cur.wind_speed_10m)}km/h` : '-')}
        ${stat('강수확률', rainNow != null ? `${Math.round(rainNow)}%` : '-')}
        ${stat('최고/최저', `${d0.hi != null ? Math.round(d0.hi) : '-'}° / ${d0.lo != null ? Math.round(d0.lo) : '-'}°`)}
        ${stat('일출/일몰', `${hhmm(d0.sunrise) || '-'} / ${hhmm(d0.sunset) || '-'}`)}
      </div>
    </div>
  </section>`;

  const hours = s.hours.length ? `<section class="sec">
    <div class="sec-head"><h3><span class="em">🕒</span>오늘 시간대별</h3><span class="sec-note">앞으로 ${s.hours.length}시간</span></div>
    <div class="wxm-hours">${s.hours.map((h, k) => {
      const [he] = wxOf(h.code);
      const hr = h.time.slice(11, 13);
      return `<div class="wxm-hour${k === 0 ? ' now' : ''}">
        <span class="t">${k === 0 ? '지금' : `${Number(hr)}시`}</span>
        <span class="e">${he}</span>
        <span class="d">${Math.round(h.temp)}°</span>
        ${h.rain != null && h.rain >= 20 ? `<span class="r">💧${Math.round(h.rain)}%</span>` : ''}
      </div>`;
    }).join('')}</div>
  </section>` : '';

  const los = s.days.map(d => Number(d.lo)).filter(n => isFinite(n));
  const his = s.days.map(d => Number(d.hi)).filter(n => isFinite(n));
  const tMin = los.length ? Math.min(...los) : 0;
  const tMax = his.length ? Math.max(...his) : 1;
  const span = Math.max(1, tMax - tMin);
  const days = `<section class="sec">
    <div class="sec-head"><h3><span class="em">📅</span>10일 예보</h3><span class="sec-count">${s.days.length}일</span><span class="sec-note">최저 ↔ 최고</span></div>
    <div class="wxm-days">${s.days.map((d, i) => {
      const [de, dl] = wxOf(d.code);
      let left = Math.round((d.lo - tMin) / span * 100);
      let width = Math.max(9, Math.round((d.hi - d.lo) / span * 100));
      if (left + width > 100) left = 100 - width;
      return `<div class="wxm-day${i === 0 ? ' today' : ''}">
        <span class="wd">${esc(wxDayLabel(d.date))}</span>
        <span class="ic">${de}</span>
        <span class="lb">${esc(dl)}${d.rain != null && d.rain >= 20 ? `<span class="r">💧${Math.round(d.rain)}%</span>` : ''}</span>
        <span class="bar"><i style="left:${left}%;width:${width}%"></i></span>
        <span class="lo">${d.lo != null ? Math.round(d.lo) : '-'}°</span>
        <span class="hi">${d.hi != null ? Math.round(d.hi) : '-'}°</span>
      </div>`;
    }).join('')}</div>
    <div class="wxm-foot">Open-Meteo 예보 · 현 위치 기준</div>
  </section>`;

  return top + today + hours + days;
}
