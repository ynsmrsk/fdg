// İlan sayfası: "Harita" düğmesi fotoğrafların yerinde mahallenin haritasını açar, aynı düğme fotoğraflara döner.
// Tam adres verilmez, o yüzden iğne değil daire çizilir. Harita ilk dokunuşta yüklenir
import { $, desktop, rtl } from './ui.js';
import { loadLeaflet } from './list.js';

let map;
async function draw(el) {
  const [L, css] = await Promise.all([loadLeaflet(), import('../styles/leaflet.css?raw')]);
  if (map || !el.isConnected) return;
  if (!$('#leaflet-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'leaflet-css', textContent: css.default }));
  const at = el.dataset.at.split(',').map(Number);
  map = L.map(el, { zoomControl: false, scrollWheelZoom: false }).setView(at, 14);
  map.attributionControl.setPrefix(false).setPosition(rtl() < 0 ? 'bottomleft' : 'bottomright');
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
  if (desktop()) L.control.zoom({ position: 'topright' }).addTo(map);
  L.circle(at, { radius: 450, weight: 2, interactive: false }).addTo(map);
}
async function toggle(btn) {
  const gal = btn.closest('.gal'), el = $('.g-map', gal), on = btn.getAttribute('aria-pressed') !== 'true';
  btn.setAttribute('aria-pressed', on);
  btn.setAttribute('aria-label', btn.querySelectorAll('span')[on ? 1 : 0].textContent);
  if (on) try { await draw(el); } catch { return btn.getAttribute('aria-pressed') === 'true' && toggle(btn); }
  // Harita yüklenirken vazgeçilmiş olabilir
  const open = btn.getAttribute('aria-pressed') === 'true';
  gal.classList.toggle('on-map', open);
  el.inert = !open;
  // Haritanın altında kalan fotoğraflara klavyeyle girilmez
  for (const c of gal.children) if (!c.matches('.g-map, .g-tools')) c.inert = open;
}
document.addEventListener('click', e => { const b = e.target.closest?.('.g-btn'); if (b) toggle(b); });
// Sayfadan çıkarken fotoğraf görünür, karta o uçar
document.addEventListener('astro:before-preparation', () => {
  map?.remove();
  map = null;
  $('.gal.on-map')?.classList.remove('on-map');
  $('.g-map')?.remove();
});
