// İlan sayfası: harita ve sokak görünümü fotoğrafların yerinde açılır. Üç görünümün tek anahtarı vardır (.views): yeri, sırası ve
// simgeleri değişmez, açık olan seçili durur. Harita ve sokak görünümü ilk dokunuşta yüklenir.
// Yeri bilinen ilanda iğne, bilinmeyende mahallenin merkezinde daire çizilir
import { $, desktop, rtl } from './ui.js';
import { loadLeaflet, pinch } from './list.js';

async function draw(el) {
  const [L, css] = await Promise.all([loadLeaflet(), import('../styles/leaflet.css?raw')]);
  if (el.matches('.leaflet-container') || !el.isConnected) return;
  if (!$('#leaflet-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'leaflet-css', textContent: css.default }));
  const at = el.dataset.at.split(',').map(Number), tam = 'tam' in el.dataset;
  const map = L.map(el, { zoomControl: false }).setView(at, tam ? 16 : 14);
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
    const f = Object.assign(document.createElement('iframe'), { src: el.dataset.src, ariaLabel: el.ariaLabel, /* title olsa fare altında etiket çıkar */ referrerPolicy: 'strict-origin-when-cross-origin', onload: done });
    el.append(f);
  });
}
const VIEWS = { map: ['.g-map', draw], street: ['.g-street', look] };
const open = new WeakMap(); // galeri: açık olan görünüm
async function show(gal, next) {
  const gone = () => open.get(gal) !== next;
  open.set(gal, next);
  for (const b of gal.querySelectorAll('[data-view]')) b.ariaPressed = b.dataset.view === next;
  if (next) try { await VIEWS[next][1]($(VIEWS[next][0], gal)); } catch { return gone() || show(gal, ''); }
  // Yüklenirken vazgeçilmiş ya da ötekine geçilmiş olabilir
  if (gone()) return;
  for (const [name, [p]] of Object.entries(VIEWS)) {
    gal.classList.toggle('on-' + name, name === next);
    const pane = $(p, gal);
    if (pane) pane.inert = name !== next;
  }
  // Altta kalan fotoğraflara klavyeyle girilmez
  for (const c of gal.children) if (!c.matches('.g-map, .g-street, .g-tools')) c.inert = !!next;
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-view]');
  if (b && b.ariaPressed !== 'true') show(b.closest('.gal'), b.dataset.view);
});
