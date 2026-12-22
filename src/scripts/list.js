import { navigate } from 'astro:transitions/client';
import { $, $$, clamp, desktop, smooth, onPage, T, openSheet, closeSheet } from './ui.js';

/* ---------- Filtreler adreste durur: /kiralik/daire/?oda=2,3&max=30000&sira=artan ---------- */
let D, S, byId;
const SORT = { yeni: (a, b) => b.tarih.localeCompare(a.tarih), artan: (a, b) => a.fiyat - b.fiyat, azalan: (a, b) => b.fiyat - a.fiyat };
const num = n => new Intl.NumberFormat(T.lang === 'ar' ? 'ar-u-nu-latn' : T.lang).format(n);

function readUrl() {
  const q = new URLSearchParams(location.search), list = s => s ? s.split(',') : [];
  const [durum, tur] = $('#map').dataset.list.split('/');
  return {
    durum, tur: tur ? [tur] : list(q.get('tur')), bolge: list(q.get('bolge')), oda: list(q.get('oda')).map(Number),
    min: +q.get('min') || 0, max: +q.get('max') || 0, sira: SORT[q.get('sira')] ? q.get('sira') : 'yeni'
  };
}
function toUrl(s) {
  const one = s.tur.length === 1 && D.paths[s.durum + '/' + s.tur[0]];
  const q = new URLSearchParams(Object.entries({ tur: one ? '' : s.tur.join(','), bolge: s.bolge.join(','), oda: s.oda.join(','), min: s.min || '', max: s.max || '', sira: s.sira === 'yeni' ? '' : s.sira }).filter(e => e[1]));
  return (one || D.paths[s.durum + '/']) + (q.size ? '?' + q.toString().replace(/%2C/g, ',') : '');
}
const swapped = s => s.min && s.max && s.min > s.max ? { ...s, min: s.max, max: s.min } : s;
const matches = (l, s = S) => (!s.durum || l.durum === s.durum) && (!s.tur.length || s.tur.includes(l.tur)) && (!s.bolge.length || s.bolge.includes(l.bolge))
  && (!s.oda.length || s.oda.some(o => o === 4 ? l.oda >= 4 : l.oda === o)) && (!s.min || l.fiyat >= s.min) && (!s.max || l.fiyat <= s.max);
const results = (s = S) => D.list.filter(l => matches(l, swapped(s))).sort(SORT[s.sira]);
const odaFits = tur => !tur.length || tur.some(t => t === 'daire' || t === 'villa');

// Sayfadaki kartlar seçimlere göre gizlenir ve sıralanır; harita da onlara uyar
function paintBar() {
  const n = S.bolge.length + S.tur.length + S.oda.length + (S.min || S.max ? 1 : 0);
  $('#fnum').hidden = !n;
  $('#fnum').textContent = n;
  $('#fbtn').classList.toggle('on', n > 0);
  $('#sbtn').classList.toggle('on', S.sira !== 'yeni');
  for (const b of $$('[data-chip]')) {
    const [k, v] = b.dataset.chip.split(':');
    b.setAttribute('aria-pressed', Array.isArray(S[k]) ? S[k].map(String).includes(v) : S[k] === v);
  }
}
function apply() {
  paintBar();
  const list = results(), grid = $('#mlist');
  const cards = Object.fromEntries($$('.card', grid).map(c => [c.dataset.id, c]));
  for (const c of Object.values(cards)) c.hidden = true;
  for (const l of list) if (cards[l.id]) { cards[l.id].hidden = false; grid.append(cards[l.id]); }
  $('#empty').hidden = list.length > 0;
  $('#mcount').textContent = `${num(list.length)} ${$('#mcount').textContent.replace(/^[\d.,\s]+/, '')}`;
  closeCard();
  if (map) { drawPins(list); if (fitted !== fitKey()) fitView(); }
}
// Değişiklik aynı sayfadaysa adres yerinde güncellenir, değilse o sayfaya gidilir
let want;
// Başka bir bağlantıya gidilirse bekleyen seçim unutulur
document.addEventListener('astro:before-preparation', e => { if (e.to.pathname + e.to.search !== want) want = null; });
function commit() {
  S = swapped(S);
  const url = toUrl(S), path = url.split('?')[0];
  if (want || path !== location.pathname) { want = url; paintBar(); return navigate(url); }
  if (url !== location.pathname + location.search) history.replaceState(history.state, '', url);
  apply();
}

// Hızlı filtre: dokununca açılır ya da kapanır; satılık/kiralıktan biri hep seçili kalır. Sayfa değişirse satırın yeri ve odak korunur
let lastChip;
function toggleChip(b) {
  const [k, v] = b.dataset.chip.split(':');
  if (k === 'durum') { if (S.durum === v) return; S.durum = v; }
  else {
    const x = k === 'oda' ? +v : v;
    S[k] = S[k].includes(x) ? S[k].filter(y => y !== x) : [...S[k], x].sort();
  }
  // Arsa ve işyerinde oda olmaz: son dokunulan geçerli kalır
  if (k === 'oda' && S.oda.length) S.tur = S.tur.filter(t => odaFits([t]));
  if (!odaFits(S.tur)) S.oda = [];
  lastChip = { key: b.dataset.chip, left: $('.mbar').scrollLeft };
  commit();
}

/* ---------- Filtre ve sıralama panelleri ---------- */
function fillForm() {
  const f = $('#fform');
  for (const i of f.querySelectorAll('input[type=radio], input[type=checkbox]')) {
    const v = S[i.name];
    i.checked = Array.isArray(v) ? v.includes(i.name === 'oda' ? +i.value : i.value) : String(v) === i.value;
  }
  $('#f-oda').hidden = !odaFits(S.tur);
  f.min.value = S.min ? num(S.min) : '';
  f.max.value = S.max ? num(S.max) : '';
  const n = results().length;
  $('#fgo').textContent = n ? T.show.replace('{n}', num(n)) : T.none;
}
function onFilter(e) {
  const t = e.target, f = $('#fform');
  const checked = name => $$(`input[name=${name}]:checked`, f).map(i => i.value);
  if (t.name === 'min' || t.name === 'max') S[t.name] = Number(t.value.replace(/\D/g, '')) || 0;
  else if (t.name === 'tur') { S.tur = checked('tur'); if (!odaFits(S.tur)) S.oda = []; }
  else if (t.name === 'oda') S.oda = checked('oda').map(Number);
  else if (t.name === 'bolge') S.bolge = checked('bolge');
  else S[t.name] = t.value;
  fillForm();
}

/* ---------- Harita: fiyat iğneleri, kart şeridi ve aşağıdan çekilen liste ---------- */
let leaflet, map, pins = {}, groups = {}, picked = null, fitted;
const GROUP_UNTIL = 15;
const loadLeaflet = () => leaflet ||= new Promise((ok, fail) => {
  document.head.append(Object.assign(document.createElement('script'), { src: '/vendor/leaflet/leaflet.js', onload: () => ok(window.L), onerror: fail }));
});
// Aynı mahalledeki ilanlar iğnede biraz açılır
function spots(list) {
  const seen = {};
  return list.map(l => {
    const k = seen[l.mahalle] = (seen[l.mahalle] ?? -1) + 1, r = 0.003 * Math.sqrt(k), a = k * 2.4;
    return l.ll && [l.ll[0] + r * Math.sin(a), l.ll[1] + r * 1.3 * Math.cos(a)];
  });
}
async function renderMap() {
  $('#map').style.setProperty('--top-h', $('.top').offsetHeight + 'px');
  // Haritasız bir sayfadan dönülünce yeni kutuya yeniden kurulur
  if (map && map.getContainer() !== $('#mapview')) { map.remove(); map = null; }
  if (map) { map.invalidateSize(); return apply(); }
  const L = await loadLeaflet();
  if (map || !$('#mapview')) return;
  map = L.map('mapview', { zoomControl: false });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
  if (desktop()) L.control.zoom({ position: 'topright' }).addTo(map);
  map.on('zoomend', layout);
  // Haritaya dokunmak açık kartı kapatır, kart yoksa listeyi aşağı indirir
  map.on('click', () => { if (!closeCard()) setDrawer('peek'); });
  fitted = undefined;
  apply();
}
// Filtre değişince harita kalan ilanlara yakınlaşır; bölge seçili değilse uzaktaki tek tük ilanlar sayılmaz; telefonda alttaki yarım liste hesaba katılır
const fitKey = () => toUrl({ ...S, sira: 'yeni' });
function fitView() {
  fitted = fitKey();
  const all = results(), near = all.filter(l => l.bolge && l.bolge !== 'yalova' && l.bolge !== 'basiskele');
  const list = !S.bolge.length && near.length ? near : all;
  const at = spots(list).filter(Boolean);
  if (!at.length) return;
  const box = L.latLngBounds(at).pad(0.05);
  map.fitBounds(box, { paddingTopLeft: [40, 40], paddingBottomRight: [40, desktop() ? 40 : $('#mapview').clientHeight / 2], maxZoom: GROUP_UNTIL, animate: false });
  // Tek mahallelik bölgede fiyatlar görünsün
  if (S.bolge.length && map.getZoom() < GROUP_UNTIL && new Set(list.map(l => l.mahalle)).size === 1)
    map.setZoomAround(map.latLngToContainerPoint(box.getCenter()), GROUP_UNTIL, { animate: false });
}
// Uzaktan bakınca aynı mahalledeki ilanlar tek iğnede toplanır, yakınlaşınca fiyatlar görünür
function drawPins(list) {
  for (const m of [...Object.values(pins), ...Object.values(groups)]) m.remove();
  pins = {}; groups = {};
  const icon = (cls, text) => L.divIcon({ className: 'pin-box', html: `<span class="pin ${cls}">${text}</span>`, iconSize: null });
  const short = new Intl.NumberFormat(T.lang === 'ar' ? 'ar-u-nu-latn' : T.lang, { notation: 'compact', maximumFractionDigits: 2 });
  const byMahalle = {}, at = spots(list);
  list.forEach((l, i) => {
    if (!at[i]) return;
    (byMahalle[l.mahalle] ||= []).push(l.id);
    pins[l.id] = L.marker(at[i], { icon: icon(l.durum, short.format(l.fiyat)), title: l.title, riseOnHover: true }).on('click', () => pick(l.id, true));
  });
  for (const [name, ids] of Object.entries(byMahalle)) {
    if (ids.length < 2) continue;
    const bounds = L.latLngBounds(ids.map(id => pins[id].getLatLng()));
    groups[name] = L.marker(byId[ids[0]].ll, { icon: icon('group', `${num(ids.length)} ${T.n}`), title: name, riseOnHover: true }).on('click', () => {
      closeCard();
      map.flyTo(bounds.getCenter(), Math.max(GROUP_UNTIL, Math.min(GROUP_UNTIL + 1, map.getBoundsZoom(bounds.pad(0.3)))));
    });
    groups[name].ids = ids;
  }
  layout();
}
function layout() {
  const near = map.getZoom() >= GROUP_UNTIL, grouped = new Set();
  for (const g of Object.values(groups)) {
    near ? g.remove() : g.addTo(map);
    for (const id of g.ids) { grouped.add(id); near ? pins[id].addTo(map) : pins[id].remove(); }
  }
  for (const [id, m] of Object.entries(pins)) if (!grouped.has(id)) m.addTo(map);
  if (picked) mark(picked);
}
// Seçilen ilanın iğnesi, ya da toplandığı mahalle iğnesi, öne çıkar
function mark(id) {
  for (const m of [...Object.values(pins), ...Object.values(groups)]) {
    m.getElement()?.firstChild.classList.remove('on');
    m.setZIndexOffset(0);
  }
  const m = id && (pins[id]?.getElement() ? pins[id] : Object.values(groups).find(g => g.ids.includes(id)));
  if (m) { m.getElement()?.firstChild.classList.add('on'); m.setZIndexOffset(1000); }
  return m;
}
// İğneye dokununca altta o ilanın kartı açılır; yana kaydırınca sıradaki ilana geçer
function pick(id, fromPin) {
  picked = id;
  const m = mark(id);
  if (!fromPin) {
    if (m && !map.getBounds().pad(-0.15).contains(m.getLatLng())) map.panTo(m.getLatLng());
    return;
  }
  const rail = $('#mrail');
  if (!rail.children.length) rail.replaceChildren(...$$('#mlist .card:not([hidden])').map(c => {
    const s = Object.assign(document.createElement('div'), { className: 'mslide' });
    s.dataset.id = c.dataset.id;
    s.innerHTML = c.innerHTML + `<button class="mclose" type="button" data-mclose aria-label="${T.closeCard}">×</button>`;
    return s;
  }));
  $('#mfloat').hidden = false;
  const c = $(`.mslide[data-id="${id}"]`, rail);
  rail.scrollTo({ left: c.offsetLeft - (rail.clientWidth - c.offsetWidth) / 2, behavior: 'instant' });
  if (!desktop()) setDrawer('peek');
  else $(`#mlist [data-id="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: smooth() });
}
function closeCard() {
  const f = $('#mfloat');
  if (!f || f.hidden) return false;
  f.hidden = true;
  $('#mrail').replaceChildren();
  picked = null;
  mark(null);
  return true;
}

// Aşağıdan çekilen liste: peek (yalnız başlık), half (yarım), full (tam ekran)
function setDrawer(state) {
  const d = $('#drawer');
  d.style.transform = '';
  d.dataset.state = $('#map').dataset.drawer = state;
  $('#dhead').setAttribute('aria-expanded', state !== 'peek');
  if (state !== 'peek') closeCard();
}
function drawer() {
  const d = $('#drawer'), head = $('#dhead'), body = $('#drawer .dbody');
  let dy = 0, h = 0, base = 0, dragging = false;
  const stops = () => ({ full: 0, half: h / 2, peek: h });
  const start = () => {
    dragging = true; dy = 0;
    h = d.offsetHeight - head.offsetHeight;
    base = stops()[d.dataset.state];
    d.style.transition = 'none';
  };
  const move = y => { dy = y; d.style.transform = `translateY(${clamp(base + dy, 0, h)}px)`; };
  const end = () => {
    if (!dragging) return;
    dragging = false;
    d.style.transition = '';
    if (Math.abs(dy) < 6) return void (d.style.transform = '');
    // Kısa bir çekiş bile bir sonraki duruma geçirir
    const order = ['full', 'half', 'peek'], i = order.indexOf(d.dataset.state);
    const near = Object.entries(stops()).sort((x, y) => Math.abs(x[1] - base - dy) - Math.abs(y[1] - base - dy))[0][0];
    setDrawer(near !== d.dataset.state ? near : order[clamp(i + (dy > 0 ? 1 : -1), 0, 2)]);
  };
  head.addEventListener('click', () => {
    if (Math.abs(dy) < 6) setDrawer({ peek: 'half', half: 'full', full: 'half' }[d.dataset.state]);
    dy = 0;
  });
  let y0 = null;
  head.addEventListener('pointerdown', e => {
    if (desktop()) return;
    y0 = e.clientY;
    head.setPointerCapture(e.pointerId);
    start();
  });
  head.addEventListener('pointermove', e => { if (y0 != null) move(e.clientY - y0); });
  const up = () => { y0 = null; end(); };
  head.addEventListener('pointerup', up);
  head.addEventListener('pointercancel', up);
  // Liste en üstteyken aşağı çekmek listeyi indirir, liste tam açık değilken yukarı çekmek önce listeyi açar
  let t0 = null, mode = null;
  body.addEventListener('touchstart', e => {
    if (desktop() || e.touches.length > 1) return;
    t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    mode = null;
  }, { passive: true });
  body.addEventListener('touchmove', e => {
    if (!t0) return;
    const x = e.touches[0].clientX - t0.x, y = e.touches[0].clientY - t0.y;
    if (!mode) {
      if (Math.abs(x) < 8 && Math.abs(y) < 8) return;
      mode = Math.abs(y) > Math.abs(x) && ((y > 0 && body.scrollTop <= 0) || (y < 0 && d.dataset.state !== 'full')) ? 'drawer' : 'scroll';
      if (mode === 'drawer') { t0.y += y; start(); }
    }
    if (mode !== 'drawer') return;
    e.preventDefault();
    move(e.touches[0].clientY - t0.y);
  }, { passive: false });
  const tend = () => { if (mode === 'drawer') end(); t0 = mode = null; };
  body.addEventListener('touchend', tend);
  body.addEventListener('touchcancel', tend);
}

onPage(() => {
  if (!$('#map')) return;
  D = JSON.parse($('#data').textContent);
  byId = Object.fromEntries(D.list.map(l => [l.id, l]));
  // Sayfa açılırken yeni bir seçim yapıldıysa ona gidilir
  const next = want && want !== location.pathname + location.search ? want : null;
  want = null;
  if (next) { paintBar(); navigate(next); } else S = readUrl();
  drawer();
  // Kartlar kaydırılıp durunca ortadaki ilanın iğnesi seçilir
  let wait;
  $('#mrail').addEventListener('scroll', e => {
    clearTimeout(wait);
    wait = setTimeout(() => {
      const rail = e.target, mid = rail.scrollLeft + rail.clientWidth / 2;
      const c = [...rail.children].reduce((x, y) => Math.abs(y.offsetLeft + y.offsetWidth / 2 - mid) < Math.abs(x.offsetLeft + x.offsetWidth / 2 - mid) ? y : x);
      if (c.dataset.id !== picked && !$('#mfloat').hidden) pick(c.dataset.id);
    }, 120);
  }, { passive: true });
  // Masaüstünde listedeki karta gelince iğnesi belirginleşir
  $('#mlist').addEventListener('mouseover', e => {
    const id = e.target.closest('.card')?.dataset.id;
    for (const [k, m] of Object.entries(pins)) m.getElement()?.firstChild.classList.toggle('hover', k === id);
    for (const g of Object.values(groups)) g.getElement()?.firstChild.classList.toggle('hover', g.ids.includes(id));
  });
  $('#fform').addEventListener('input', onFilter);
  let applied = false;
  $('#fform').addEventListener('submit', e => { e.preventDefault(); applied = true; closeSheet($('#filters')); });
  $('#filters').addEventListener('close', () => { if (applied) commit(); else S = readUrl(); applied = false; });
  // Sıralama dokununca uygulanır ve panel kapanır
  $('#sform').addEventListener('change', e => { S.sira = e.target.value; closeSheet($('#sorts')); commit(); });
  if (lastChip) {
    $('.mbar').scrollLeft = lastChip.left;
    $(`[data-chip="${lastChip.key}"]`)?.focus({ preventScroll: true });
    lastChip = null;
  }
  apply();
  requestAnimationFrame(renderMap);
});

document.addEventListener('click', e => {
  const on = s => e.target.closest(s);
  if (!$('#map')) return;
  if (on('[data-mclose]')) return closeCard();
  if (on('[data-chip]')) return toggleChip(on('[data-chip]'));
  if (on('#fbtn')) { fillForm(); return openSheet($('#filters')); }
  if (on('#sbtn')) { $$('#sform input').forEach(i => { i.checked = i.value === S.sira; }); return openSheet($('#sorts')); }
  if (on('[data-reset]')) {
    Object.assign(S, { bolge: [], tur: [], oda: [], min: 0, max: 0 });
    return $('#filters').open ? fillForm() : commit();
  }
});
