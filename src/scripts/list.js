import { navigate } from 'astro:transitions/client';
import { readFilters, filtered, arrange } from './filter.js';
import { $, $$, clamp, desktop, smooth, onPage, T, openSheet, closeSheet } from './ui.js';

/* ---------- Filtreler adreste durur: /kiralik/daire/?oda=2,3&max=30000&sira=artan ---------- */
let D, S, byId;
const num = n => new Intl.NumberFormat(T.lang === 'ar' ? 'ar-u-nu-latn' : T.lang).format(n);

const readUrl = () => readFilters(location.search, $('#map').dataset.list);
function toUrl(s) {
  const one = s.tur.length === 1 && D.paths[s.durum + '/' + s.tur[0]];
  const q = new URLSearchParams(Object.entries({ tur: one ? '' : s.tur.join(','), bolge: s.bolge.join(','), oda: s.oda.join(','), min: s.min || '', max: s.max || '', sira: s.sira === 'yeni' ? '' : s.sira }).filter(e => e[1]));
  return (one || D.paths[s.durum + '/']) + (q.size ? '?' + q.toString().replace(/%2C/g, ',') : '');
}
const swapped = s => s.min && s.max && s.min > s.max ? { ...s, min: s.max, max: s.min } : s;
const results = (s = S) => filtered(D.list, s);
const odaFits = tur => !tur.length || tur.some(t => t === 'daire' || t === 'villa');

// Bu seçenek seçilse kaç ilan kalır; hiç kalmayacaksa seçenek soluk durur
const left = (k, v) => results(k === 'tur' ? { ...S, tur: [v], oda: odaFits([v]) ? S.oda : [] }
  : k === 'oda' ? { ...S, oda: [+v], tur: S.tur.filter(t => odaFits([t])) } : { ...S, [k]: [v] }).length;
function fillInputs(f) {
  for (const i of f.querySelectorAll('input[type=radio], input[type=checkbox]')) {
    const v = S[i.name];
    i.checked = Array.isArray(v) ? v.includes(i.name === 'oda' ? +i.value : i.value) : String(v) === i.value;
    if (i.type === 'radio') continue;
    const n = left(i.name, i.value), small = $('small', i.parentElement);
    i.disabled = !i.checked && !n;
    if (small) small.textContent = num(n);
  }
  // Yazılırken kutulara dokunulmaz
  if (f.min.parentElement.contains(document.activeElement)) return;
  f.min.value = S.min ? num(S.min) : '';
  f.max.value = S.max ? num(S.max) : '';
}
function paintBar() {
  const n = S.bolge.length + S.tur.length + S.oda.length + (S.min || S.max ? 1 : 0);
  $('#fnum').hidden = !n;
  $('#fnum').textContent = n;
  $('#fbtn').classList.toggle('on', n > 0);
  $('#sbtn').classList.toggle('on', S.sira !== 'yeni');
  for (const b of $$('[data-chip]')) {
    const [k, v] = b.dataset.chip.split(':');
    const on = Array.isArray(S[k]) ? S[k].map(String).includes(v) : S[k] === v;
    b.setAttribute('aria-pressed', on);
    b.disabled = k !== 'durum' && !on && !left(k, v);
  }
  // Masaüstü menüleri
  const f = $('#dform'), on = { oda: S.oda.length, bolge: S.bolge.length, fiyat: S.min || S.max ? 1 : 0 };
  fillInputs(f);
  for (const b of $$('[data-menu]')) {
    const k = b.dataset.menu, badge = $('.badge', b);
    if (!badge) continue;
    badge.hidden = !on[k];
    badge.textContent = on[k];
    b.classList.toggle('on', !!on[k]);
  }
  $('[data-menu=oda]').disabled = !odaFits(S.tur);
  $('#dclear').hidden = !n;
  $('#dsort').textContent = $('input[name=sira]:checked', f).parentElement.textContent;
}
function apply() {
  paintBar();
  const list = results();
  arrange(list, num(list.length));
  closeCard();
  // Önce görünüm, sonra iğneler: harita hazır olmadan iğne kaldırmak Leaflet'te hata verir
  if (map) { if (fitted !== fitKey()) fitView(); drawPins(list); }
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
  if (k === 'durum') {
    if (S.durum === v) return;
    S.durum = v;
    // Yeni tarafta hiç ilanı olmayan tür seçili kalıp boş liste açmasın
    S.tur = S.tur.filter(t => D.list.some(l => l.tur === t && (!v || l.durum === v)));
  }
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
  fillInputs(f);
  $('#f-oda').hidden = !odaFits(S.tur);
  const n = results().length;
  $('#fgo').textContent = n ? T.show.replace('{n}', num(n)) : T.none;
}
let typing;
// Sayfadan ayrılınca yarım kalan fiyat uygulanmaz
document.addEventListener('astro:before-preparation', () => clearTimeout(typing));
function onFilter(e) {
  const t = e.target, f = e.currentTarget, price = t.name === 'min' || t.name === 'max';
  const checked = name => $$(`input[name=${name}]:checked`, f).map(i => i.value);
  if (price) for (const k of ['min', 'max']) S[k] = Number(f[k].value.replace(/\D/g, '')) || 0;
  else if (t.name === 'tur') { S.tur = checked('tur'); if (!odaFits(S.tur)) S.oda = []; }
  else if (t.name === 'oda') S.oda = checked('oda').map(Number);
  else if (t.name === 'bolge') S.bolge = checked('bolge');
  else S[t.name] = t.value;
  if (f.id === 'fform') return fillForm();
  // Masaüstünde seçim hemen uygulanır; fiyat, yazma bitince
  clearTimeout(typing);
  if (price) return void (typing = setTimeout(commit, 450));
  if (t.name === 'sira') $('#p-sira').hidePopover();
  commit();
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
  map.fitBounds(box, { paddingTopLeft: [40, covered().over + 40], paddingBottomRight: [40, desktop() ? 40 : ($('#drawer').offsetHeight + $('#dhead').offsetHeight + bar()) / 2 + 16], maxZoom: GROUP_UNTIL, animate: false });
  // Tek mahallelik bölgede fiyatlar görünsün
  if (S.bolge.length && map.getZoom() < GROUP_UNTIL && new Set(list.map(l => l.mahalle)).size === 1)
    map.setZoomAround(map.latLngToContainerPoint(box.getCenter()), GROUP_UNTIL, { animate: false });
}
// Haritanın üstünü filtre satırı, altını açık kart ya da telefonda liste kapatır; iğneler arada görünen kısmın ortasına gelir
function covered() {
  const box = map.getContainer().getBoundingClientRect(), card = $('#mfloat');
  const low = !card.hidden ? card : desktop() ? null : $('#drawer');
  return { over: Math.max(0, $('.mbar').getBoundingClientRect().bottom - box.top), under: low ? Math.max(0, box.bottom - low.getBoundingClientRect().top) : 0 };
}
function centre(at, z = map.getZoom()) {
  const { over, under } = covered();
  return map.unproject(map.project(at, z).add([0, (under - over) / 2]), z);
}
function show(m) {
  const to = centre(m.getLatLng()), far = map.project(to).distanceTo(map.project(map.getCenter()));
  // Çok uzaktaki ilana kayarak değil doğrudan gidilir
  map.panTo(to, { animate: smooth() === 'smooth' && far < 1500, duration: .4 });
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
      const { over, under } = covered();
      const z = Math.max(GROUP_UNTIL, Math.min(GROUP_UNTIL + 1, map.getBoundsZoom(bounds.pad(0.3), false, L.point(0, over + under))));
      map.flyTo(centre(bounds.getCenter(), z), z);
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
  if (!fromPin) return void (m && show(m));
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
  // Dokunulan iğne açılan kartın altında kalıyorsa yukarı alınır
  const y = m && map.latLngToContainerPoint(m.getLatLng()).y, { over, under } = covered();
  if (m && (y < over + 40 || y > map.getSize().y - under - 8)) show(m);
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

// Ekranın görünen kısmının altında kalan pay (site.css, --bar); listenin alt boşluğuna eklidir
const bar = () => parseFloat(getComputedStyle($('#drawer .dbody')).paddingBottom) - 24;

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
    h = d.offsetHeight - head.offsetHeight - bar();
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

// Menü kendi düğmesinin altında açılır, sayfa kayınca da onunla gider
function place(p) {
  const r = $(`[popovertarget="${p.id}"]`).getBoundingClientRect(), end = (p.id === 'p-sira') !== (document.dir === 'rtl');
  p.style.top = r.bottom + 8 + 'px';
  p.style.left = end ? 'auto' : r.left + 'px';
  p.style.right = end ? document.documentElement.clientWidth - r.right + 'px' : 'auto';
}
const follow = () => { const p = $('.pop:popover-open'); if (p) desktop() ? place(p) : p.hidePopover(); };
addEventListener('scroll', follow, { passive: true });
addEventListener('resize', follow);

function load() {
  D = JSON.parse($('#data').textContent);
  byId = Object.fromEntries(D.list.map(l => [l.id, l]));
}
// Yeni sayfa daha çizilmeden kartlar ve filtre satırı yerini alır; sonradan kaymaz
document.addEventListener('astro:after-swap', () => {
  if (!$('#map') || (want && want !== location.pathname + location.search)) return;
  load();
  S = readUrl();
  paintBar();
  arrange(results(), num(results().length));
  if (lastChip) $('.mbar').scrollLeft = lastChip.left;
});
onPage(() => {
  if (!$('#map')) return;
  load();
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
  const df = $('#dform');
  df.addEventListener('input', onFilter);
  df.addEventListener('submit', e => { e.preventDefault(); clearTimeout(typing); commit(); $('#p-fiyat').hidePopover(); });
  df.addEventListener('focusout', () => setTimeout(() => { if (df.isConnected) fillInputs(df); }));
  for (const p of $$('.pop')) p.addEventListener('beforetoggle', e => { if (e.newState === 'open') place(p); });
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
