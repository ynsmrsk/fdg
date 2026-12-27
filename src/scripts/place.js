// İlan sayfası: "Harita" ve "Sokak görünümü" fotoğrafların yerinde açılır, aynı düğme fotoğraflara döner. İkisi de ilk dokunuşta yüklenir.
// Yeri bilinen ilanda iğne, bilinmeyende mahallenin merkezinde daire çizilir
import { $, desktop, rtl } from './ui.js';
import { loadLeaflet, pinch } from './list.js';

let map;
async function draw(el) {
  const [L, css] = await Promise.all([loadLeaflet(), import('../styles/leaflet.css?raw')]);
  if (map || !el.isConnected) return;
  if (!$('#leaflet-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'leaflet-css', textContent: css.default }));
  const at = el.dataset.at.split(',').map(Number), tam = 'tam' in el.dataset;
  map = L.map(el, { zoomControl: false }).setView(at, tam ? 16 : 14);
  pinch(map);
  map.attributionControl.setPrefix(false).setPosition(rtl() < 0 ? 'bottomleft' : 'bottomright');
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
  if (desktop()) L.control.zoom({ position: 'topright' }).addTo(map);
  if (tam) L.marker(at, { interactive: false, keyboard: false, icon: L.divIcon({ className: 'spot-pin', iconSize: [30, 38], iconAnchor: [15, 37], html: '<svg viewBox="0 0 30 38"><path d="M15 1.5a13 13 0 0 0-13 13c0 9.2 13 22 13 22s13-12.8 13-22a13 13 0 0 0-13-13z"/><circle cx="15" cy="14.5" r="4.5"/></svg>' }) }).addTo(map);
  else L.circle(at, { radius: 450, weight: 2, interactive: false }).addTo(map);
}
// Google'ın sayfası gelene kadar fotoğraflar (ya da harita) durur
function look(el) {
  return el.firstChild ? undefined : new Promise(done => {
    const f = Object.assign(document.createElement('iframe'), { src: el.dataset.src, title: el.ariaLabel, referrerPolicy: 'strict-origin-when-cross-origin', onload: done });
    el.append(f);
  });
}
const VIEWS = { map: ['.g-btn', '.g-map', draw], street: ['.street[aria-pressed]', '.g-street', look] };
let view = null;
async function show(gal, next) {
  view = next;
  for (const [name, [b]] of Object.entries(VIEWS)) {
    const btn = $(b, gal), on = name === next;
    btn?.setAttribute('aria-pressed', on);
    btn?.setAttribute('aria-label', btn.querySelectorAll('span')[on ? 1 : 0].textContent);
  }
  if (next) try { await VIEWS[next][2]($(VIEWS[next][1], gal)); } catch { return view === next && show(gal, null); }
  // Yüklenirken vazgeçilmiş ya da ötekine geçilmiş olabilir
  if (view !== next) return;
  for (const [name, [, p]] of Object.entries(VIEWS)) {
    gal.classList.toggle('on-' + name, name === next);
    const pane = $(p, gal);
    if (pane) pane.inert = name !== next;
  }
  // Google kendi düğmelerini tarayıcının diline göre dizer; bizimkiler karşı kenarda kalır
  $('.g-tools', gal).dir = next === 'street' ? /^(ar|fa|he|ur)/.test(navigator.language) ? 'rtl' : 'ltr' : '';
  // Altta kalan fotoğraflara klavyeyle girilmez
  for (const c of gal.children) if (!c.matches('.g-map, .g-street, .g-tools')) c.inert = !!next;
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('.g-btn, .street[aria-pressed]');
  if (b) show(b.closest('.gal'), b.ariaPressed === 'true' ? null : b.matches('.g-btn') ? 'map' : 'street');
});
// Sayfadan çıkarken fotoğraf görünür, karta o uçar
document.addEventListener('astro:before-preparation', () => {
  map?.remove();
  map = view = null;
  $('.gal')?.classList.remove('on-map', 'on-street');
  $('.g-map')?.remove();
  $('.g-street')?.remove();
});
