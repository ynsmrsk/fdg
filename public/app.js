'use strict';

/* ---------- Yardımcılar ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const tl = new Intl.NumberFormat('tr-TR');
const byNo = Object.fromEntries(ILANLAR.map(l => [l.no, l]));

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const canMorph = () => document.startViewTransition && !reduced();
let morphing = false;
const transition = fn => (canMorph() && !morphing) ? document.startViewTransition(fn) : fn();
const desktop = () => matchMedia('(min-width: 900px)').matches;
const visible = el => el && el.isConnected && el.getClientRects().length > 0;

// Bir öğe (ör. kart fotoğrafı) yeni ekrandaki karşılığına büyüyerek dönüşür
function morph(from, update, getTo) {
  if (!canMorph() || !visible(from)) return update();
  from.style.viewTransitionName = 'hero';
  morphing = true;
  document.documentElement.classList.add('morph');
  let to;
  const vt = document.startViewTransition(async () => {
    from.style.viewTransitionName = '';
    update();
    to = getTo();
    if (to) to.style.viewTransitionName = 'hero';
    await ready(to);
  });
  vt.finished.finally(() => {
    morphing = false;
    document.documentElement.classList.remove('morph');
    if (!to) return;
    to.style.viewTransitionName = '';
    // WebKit, geçişten sonra resmi bazen çizmiyor; yeniden yerleştirince düzeliyor
    if (to.tagName === 'IMG') { to.style.display = 'none'; to.offsetWidth; to.style.display = ''; }
  });
}
// Hedef fotoğraf yüklenmeden geçiş başlamasın (en çok 300 ms beklenir)
function ready(el) {
  const shots = el && $('.shots', el);
  const img = shots ? shots.children[shotIndex(shots)] : el && el.tagName === 'IMG' ? el : null;
  if (img) return Promise.race([img.decode().catch(() => {}), new Promise(r => setTimeout(r, 300))]);
}

function store(key, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify(value));
  } catch { return null; }
}

function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('on');
  clearTimeout(t.timer);
  t.timer = setTimeout(() => t.classList.remove('on'), 1800);
}

/* ---------- İlan metinleri ---------- */
const price = l => `${tl.format(l.fiyat)} TL${l.durum === 'kiralik' ? ' <small>/ ay</small>' : ''}`;
const floorText = l => !l.kat ? null : /^\d+$/.test(l.kat) ? `${l.kat}. kat` : l.kat.toLocaleLowerCase('tr');
const facts = l => [l.oda || l.tur, `${tl.format(l.brut)} m²`, l.tur === 'Arsa' ? l.imar : floorText(l)].filter(Boolean).join(' · ');
const isNew = l => (Date.now() - new Date(l.tarih + 'T00:00')) / 864e5 <= 3;
const perM2 = l => l.durum === 'satilik' && l.brut ? Math.round(l.fiyat / l.brut) : null;

/* ---------- Favoriler ---------- */
let favs = new Set(store('fdg-fav') || []);
function toggleFav(no) {
  favs.has(no) ? favs.delete(no) : favs.add(no);
  store('fdg-fav', [...favs]);
  $$(`[data-fav="${no}"]`).forEach(b => b.setAttribute('aria-pressed', favs.has(no)));
  renderFavCount();
  // Favorilerde kalp kaldırılınca kart yerinde kalır; yanlışlıkla basılırsa tekrar basmak yeter
  $('#cmpbtn').hidden = favs.size < 2;
}
function renderFavCount() {
  $('#favn').hidden = !favs.size;
  $('#favn').textContent = favs.size;
}

/* ---------- Kart ---------- */
const heart = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';

const chevron = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

// Kartlar küçük kopyayı, detay ve tur büyük fotoğrafı yükler
const small = f => f.replace(/\.jpg$/, '-s.jpg');
function photos(l, alt, big) {
  const n = l.foto.length;
  const img = (f, i) => big
    ? `<img src="${f}" alt="${alt} fotoğraf ${i + 1}"${i ? ' loading="lazy"' : ''} decoding="async">`
    : `<img src="${small(f)}" srcset="${small(f)} 640w, ${f} 960w" sizes="(min-width: 680px) 340px, 80vw" alt="${alt} fotoğraf ${i + 1}" loading="lazy" decoding="async">`;
  return `<div class="shots">${l.foto.map(img).join('')}</div>
    ${n > 1 ? `<div class="dots" aria-hidden="true" style="--n: ${Math.min(n, 5)}"><div>${l.foto.map((_, i) => `<i${i ? (i === 4 && n > 5 ? ' class="small"' : '') : ' class="on"'}></i>`).join('')}</div></div>` : ''}
    ${n > 1 && !big ? `<button class="step prev" type="button" data-step="-1" aria-label="Önceki fotoğraf" hidden>${chevron}</button>
      <button class="step next" type="button" data-step="1" aria-label="Sonraki fotoğraf">${chevron}</button>` : ''}`;
}

function card(l) {
  const tag = l.eskiFiyat ? '<span class="tag down">Fiyatı düştü</span>' : isNew(l) ? '<span class="tag">Yeni</span>' : '';
  return `<article class="card" data-no="${l.no}">
    <div class="ph" data-open="${l.no}">${photos(l, l.tur)}${tag}
      <button class="fav" type="button" data-fav="${l.no}" aria-pressed="${favs.has(l.no)}" aria-label="Favorilere ekle">${heart}</button>
    </div>
    <a class="meta" href="#ilan-${l.no}">
      <span class="price">${price(l)}</span>
      <span class="facts">${facts(l)}</span>
      <span class="loc">${l.mahalle}, ${l.ilce}</span>
    </a>
  </article>`;
}

// Masaüstü şeridindeki oklar yalnız gidilecek fotoğraf varken görünür
function stripArrows(el = $('#dbody .strip')) {
  if (!el) return;
  $('.snav.prev', el.parentElement)?.toggleAttribute('hidden', el.scrollLeft < 8);
  $('.snav.next', el.parentElement)?.toggleAttribute('hidden', el.scrollLeft > el.scrollWidth - el.clientWidth - 8);
}
// Airbnb'deki gibi en çok 5 nokta görünür; kenardakiler küçülür, sıra fotoğrafla birlikte kayar
function dots(box, i) {
  const row = $('.dots > div', box);
  if (!row) return;
  const n = row.children.length, from = clamp(i - 2, 0, Math.max(0, n - 5));
  row.style.translate = `${-from * 11}px 0`;
  [...row.children].forEach((d, k) => {
    d.classList.toggle('on', k === i);
    const edge = (k === from && from > 0) || (k === from + 4 && from + 5 < n);
    d.classList.toggle('small', edge);
  });
}
// Fotoğraf kaydıkça noktalar, sayaç ve oklar güncellenir
document.addEventListener('scroll', e => {
  const el = e.target;
  if (!el.classList) return;
  const box = el.parentElement;
  if (el.classList.contains('strip')) return stripArrows(el);
  if (!el.classList.contains('shots')) return;
  const i = Math.round(el.scrollLeft / el.clientWidth);
  $('.step.prev', box)?.toggleAttribute('hidden', i === 0);
  $('.step.next', box)?.toggleAttribute('hidden', i >= el.children.length - 1);
  dots(box, i);
  const count = $('.count', box);
  if (count) count.textContent = `${i + 1} / ${el.children.length}`;
  if (el.id === 'tshots') tourSync(i);
}, { capture: true, passive: true });

// Karttaki oklar fotoğrafı bir kaydırır; parmakla fotoğrafın üstünde kaydırmak da aynı işi görür
{
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const shots = e.pointerType === 'mouse' && !e.button && e.target.closest('.card .shots');
    if (!shots || shots.closest('blossom-carousel') || shots.children.length < 2) return;
    e.preventDefault();
    drag = { shots, x: e.clientX, left: shots.scrollLeft, moved: 0 };
    shots.style.scrollSnapType = 'none';
  });
  document.addEventListener('dragstart', e => { if (e.target.closest('.card .shots')) e.preventDefault(); });
  addEventListener('pointermove', e => {
    if (!drag) return;
    drag.moved = e.clientX - drag.x;
    drag.shots.scrollLeft = drag.left - drag.moved;
  });
  addEventListener('pointerup', () => {
    if (!drag) return;
    const { shots, moved, left } = drag;
    drag = null;
    const w = shots.clientWidth, start = Math.round(left / w);
    // Kısa bir çekiş de bir sonraki fotoğrafa geçirir
    const i = Math.abs(moved) > 40 ? start - Math.sign(moved) : Math.round(shots.scrollLeft / w);
    shots.scrollTo({ left: clamp(i, 0, shots.children.length - 1) * w, behavior: reduced() ? 'instant' : 'smooth' });
    setTimeout(() => { shots.style.scrollSnapType = ''; }, 400);
    // Sürüklemeden sonra gelen tıklama ilanı açmasın
    if (Math.abs(moved) > 6) addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true });
  });
}
function stepPhoto(ph, step) {
  const shots = $('.shots', ph);
  shots.scrollBy({ left: step * shots.clientWidth, behavior: reduced() ? 'instant' : 'smooth' });
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* ---------- Harita: fiyat iğneleri, kart şeridi ve aşağıdan çekilen liste ---------- */
// Tam adres paylaşılmadığı için iğne mahallenin ortasına konur; aynı mahalledekiler biraz açılır
const MAHALLE = {
  'Kayacık': [40.68343, 29.58906], '4 Temmuz': [40.68921, 29.61804], 'Avcıköy': [40.60305, 29.57817],
  'Tepeköy': [40.69528, 29.64693], 'Dereköy': [40.66985, 29.56297], 'Sahil': [40.66736, 29.31777], 'Donanma': [40.71413, 29.80919]
};
function spot(l, k) {
  const c = MAHALLE[l.mahalle];
  if (!c) return null;
  const r = 0.003 * Math.sqrt(k), a = k * 2.4;
  return [c[0] + r * Math.sin(a), c[1] + r * 1.3 * Math.cos(a)];
}
// 4.250.000 → 4,25 Mn, 30.000 → 30 B
const shortPrice = l => l.fiyat >= 1e6
  ? `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(l.fiyat / 1e6)} Mn`
  : `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 }).format(l.fiyat / 1e3)} B`;
// İğneye dokununca açılan kart; yana kaydırınca sıradaki ilana geçer
const mcard = l => `<div class="mslide" data-no="${l.no}"><div class="ph" data-open="${l.no}">${photos(l, l.tur)}</div><a class="mcard" href="#ilan-${l.no}">
    <span class="price">${price(l)}</span><span class="facts">${facts(l)}</span><span class="loc">${l.mahalle}, ${l.ilce}</span>
  </a>
  <button class="mclose" type="button" data-mclose aria-label="Kartı kapat">×</button></div>`;

// Leaflet yalnız harita ilk açılınca yüklenir
let leaflet;
function loadLeaflet() {
  return leaflet ||= new Promise((ok, fail) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'vendor/leaflet/leaflet.css';
    const js = document.createElement('script');
    js.src = 'vendor/leaflet/leaflet.js';
    js.onload = () => ok(window.L);
    js.onerror = fail;
    document.head.append(css, js);
  });
}

// Uzaktan bakınca aynı mahalledeki ilanlar tek iğnede toplanır, yakınlaşınca fiyatlar görünür
const GROUP_UNTIL = 15;
let map, pins = {}, groups = {}, picked = null;
async function renderMap() {
  $('#map').style.setProperty('--top-h', $('.top').offsetHeight + 'px');
  map?.invalidateSize();
  applyList();
  if (map) return;
  const L = await loadLeaflet();
  if (map) return;
  map = L.map('mapview', { zoomControl: false });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
  if (desktop()) L.control.zoom({ position: 'topright' }).addTo(map);
  map.on('zoomend', layout);
  fitView();
  drawPins(results());
  // Haritaya dokunmak açık kartı kapatır, kart yoksa listeyi aşağı indirir
  map.on('click', () => { if (!closeCard()) setDrawer('peek'); });
}
// Bölge seçiliyse harita o bölgenin ilanlarına yakınlaşır, değilse Karamürsel'i gösterir;
// komşu ilçelerdekiler uzaklaşınca görünür. Telefonda alttaki yarım liste hesaba katılır.
let fitted = null;
function fitView() {
  fitted = S.bolge;
  const seen = {};
  const at = (S.bolge ? results() : ILANLAR.filter(l => l.ilce === 'Karamürsel'))
    .map(l => spot(l, seen[l.mahalle] = (seen[l.mahalle] ?? -1) + 1)).filter(Boolean);
  if (!at.length) return;
  const below = desktop() ? 40 : $('#mapview').clientHeight / 2;
  const box = L.latLngBounds(at).pad(0.05);
  map.fitBounds(box, { paddingTopLeft: [40, 40], paddingBottomRight: [40, below], maxZoom: GROUP_UNTIL, animate: false });
  // Tek mahallelik bölgede fiyatlar görünsün diye en az fiyat iğnelerinin göründüğü yakınlığa gelinir
  if (S.bolge && map.getZoom() < GROUP_UNTIL && new Set(results().map(l => l.mahalle)).size === 1) {
    map.setZoomAround(map.latLngToContainerPoint(box.getCenter()), GROUP_UNTIL, { animate: false });
  }
}
// Yalnız filtreye uyan ilanların iğneleri çizilir
function drawPins(list) {
  for (const m of [...Object.values(pins), ...Object.values(groups)]) m.remove();
  pins = {}; groups = {};
  const icon = (cls, text) => L.divIcon({ className: 'pin-box', html: `<span class="pin ${cls}">${text}</span>`, iconSize: null });
  const seen = {}, byMahalle = {};
  for (const l of list) {
    const k = seen[l.mahalle] = (seen[l.mahalle] ?? -1) + 1;
    const at = spot(l, k);
    if (!at) continue;
    (byMahalle[l.mahalle] ||= []).push(l.no);
    pins[l.no] = L.marker(at, { icon: icon(l.durum, shortPrice(l)), title: l.baslik, riseOnHover: true }).on('click', () => pick(l.no, 'pin'));
  }
  for (const [name, nos] of Object.entries(byMahalle)) {
    if (nos.length < 2) continue;
    const bounds = L.latLngBounds(nos.map(no => pins[no].getLatLng()));
    groups[name] = L.marker(MAHALLE[name], { icon: icon('group', `${nos.length} ilan`), title: name, riseOnHover: true })
      .on('click', () => {
        closeCard();
        map.flyTo(bounds.getCenter(), Math.max(GROUP_UNTIL, Math.min(GROUP_UNTIL + 1, map.getBoundsZoom(bounds.pad(0.3)))));
      });
    groups[name].nos = nos;
  }
  layout();
}
function layout() {
  const near = map.getZoom() >= GROUP_UNTIL;
  for (const g of Object.values(groups)) {
    near ? g.remove() : g.addTo(map);
    for (const no of g.nos) near ? pins[no].addTo(map) : pins[no].remove();
  }
  for (const [no, m] of Object.entries(pins)) if (!Object.values(groups).some(g => g.nos.includes(no))) m.addTo(map);
  if (picked) mark(picked);
}
// Seçilen ilanın iğnesi, ya da toplandığı mahalle iğnesi, öne çıkar
function mark(no) {
  for (const m of [...Object.values(pins), ...Object.values(groups)]) {
    m.getElement()?.querySelector('.pin').classList.remove('on');
    m.setZIndexOffset(0);
  }
  if (!no) return null;
  const m = pins[no]?.getElement() ? pins[no] : Object.values(groups).find(g => g.nos.includes(no));
  if (m) { m.getElement()?.querySelector('.pin').classList.add('on'); m.setZIndexOffset(1000); }
  return m;
}
// Seçilen ilan: iğnesi öne çıkar, kart şeridi ya da liste ona gelir, gerekirse harita kayar
function pick(no, from) {
  picked = no;
  const m = mark(no);
  if (from !== 'pin') {
    if (m && !map.getBounds().pad(-0.15).contains(m.getLatLng())) map.panTo(m.getLatLng());
    return;
  }
  const f = $('#mfloat'), rail = $('#mrail');
  if (!rail.children.length) rail.innerHTML = results().map(mcard).join('');
  f.hidden = false;
  const c = $(`.mslide[data-no="${no}"]`, rail);
  rail.scrollTo({ left: c.offsetLeft - (rail.clientWidth - c.offsetWidth) / 2, behavior: 'instant' });
  if (!desktop()) setDrawer('peek');
  else $(`#mlist [data-no="${no}"]`)?.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'instant' : 'smooth' });
}
// Kartlar kaydırılıp durunca ortadaki ilanın iğnesi seçilir
{
  let wait;
  $('#mrail').addEventListener('scroll', e => {
    clearTimeout(wait);
    wait = setTimeout(() => {
      const rail = e.target, mid = rail.scrollLeft + rail.clientWidth / 2;
      const c = [...rail.children].reduce((x, y) => Math.abs(y.offsetLeft + y.offsetWidth / 2 - mid) < Math.abs(x.offsetLeft + x.offsetWidth / 2 - mid) ? y : x);
      if (c.dataset.no !== picked && !$('#mfloat').hidden) pick(c.dataset.no, 'card');
    }, 120);
  }, { passive: true });
}
function closeCard() {
  const f = $('#mfloat');
  if (f.hidden) return false;
  f.hidden = true;
  picked = null;
  mark(null);
  return true;
}
// Masaüstünde listedeki karta gelince iğnesi belirginleşir
$('#mlist').addEventListener('mouseover', e => {
  const c = e.target.closest('.card');
  for (const [no, m] of Object.entries(pins)) m.getElement()?.querySelector('.pin').classList.toggle('hover', !!c && c.dataset.no === no);
  for (const g of Object.values(groups)) g.getElement()?.querySelector('.pin').classList.toggle('hover', !!c && g.nos.includes(c.dataset.no));
});

// Aşağıdan çekilen liste yarı açık durur; sürükleyince parmağı izler, en yakın duruma oturur:
// peek (yalnız başlık), half (yarım), full (tam ekran)
function setDrawer(state) {
  const d = $('#drawer');
  d.style.transform = '';
  d.dataset.state = state;
  $('#map').dataset.drawer = state;
  $('#dhead').setAttribute('aria-expanded', state !== 'peek');
  if (state !== 'peek') closeCard();
}
{
  const d = $('#drawer'), head = $('#dhead'), body = $('#drawer .dbody');
  let dy = 0, h = 0, base = 0, dragging = false;
  const spots = () => ({ full: 0, half: h / 2, peek: h });
  const start = () => {
    dragging = true; dy = 0;
    h = d.offsetHeight - head.offsetHeight;
    base = spots()[d.dataset.state];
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
    const near = Object.entries(spots()).sort((x, y) => Math.abs(x[1] - base - dy) - Math.abs(y[1] - base - dy))[0][0];
    setDrawer(near !== d.dataset.state ? near : order[clamp(i + (dy > 0 ? 1 : -1), 0, 2)]);
  };
  head.addEventListener('click', () => {
    if (Math.abs(dy) < 6) setDrawer({ peek: 'half', half: 'full', full: 'half' }[d.dataset.state]);
    dy = 0;
  });
  // Tutamaktan sürükleme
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
  // Listeden sürükleme (Airbnb gibi): liste en üstteyken aşağı çekmek listeyi indirir,
  // liste tam açık değilken yukarı çekmek önce listeyi açar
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
      const vertical = Math.abs(y) > Math.abs(x);
      mode = vertical && ((y > 0 && body.scrollTop <= 0) || (y < 0 && d.dataset.state !== 'full')) ? 'drawer' : 'scroll';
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
/* ---------- Ana sayfa ---------- */
const newest = (a, b) => b.tarih.localeCompare(a.tarih);
// Her ilan ana sayfada bir kez görünür; yeniler kartta "Yeni" etiketiyle seçilir
const ROWS = [
  { title: 'Satılık', hash: 'ilanlar-satilik', list: () => ILANLAR.filter(l => l.durum === 'satilik' && l.tur !== 'Arsa') },
  { title: 'Kiralık', hash: 'ilanlar-kiralik', list: () => ILANLAR.filter(l => l.durum === 'kiralik') },
  { title: 'Arsa ve tarla', hash: 'ilanlar-arsa', list: () => ILANLAR.filter(l => l.tur === 'Arsa') }
];

// Ofisin çalıştığı bölgeler: ana sayfada kart, filtrede seçenek. İlanı olmayan bölge görünmez.
const KASABA = ['Kayacık', '4 Temmuz'];
const BOLGELER = [
  { key: 'kayacik', ad: 'Kayacık', fits: l => l.ilce === 'Karamürsel' && l.mahalle === 'Kayacık' },
  { key: '4temmuz', ad: '4 Temmuz', fits: l => l.ilce === 'Karamürsel' && l.mahalle === '4 Temmuz' },
  { key: 'koyler', ad: 'Karamürsel köyleri', fits: l => l.ilce === 'Karamürsel' && !KASABA.includes(l.mahalle) },
  { key: 'yalova', ad: 'Altınova ve Yalova', fits: l => l.il === 'Yalova' },
  { key: 'basiskele', ad: 'Başiskele', fits: l => l.ilce === 'Başiskele' }
].map(b => ({ ...b, list: ILANLAR.filter(b.fits).sort(newest) })).filter(b => b.list.length);
const BOLGE = Object.fromEntries(BOLGELER.map(b => [b.key, b]));

// Bölge kartının zemini fotoğrafın ortalama rengini alır; yalnız fareli cihazlarda hesaplanır
function tintAreas() {
  if (!matchMedia('(hover: hover)').matches) return;
  const c = Object.assign(document.createElement('canvas'), { width: 16, height: 16 }).getContext('2d', { willReadFrequently: true });
  $$('#rows .area img').forEach(img => {
    const tint = () => {
      if (!img.naturalWidth) return;
      c.drawImage(img, 0, 0, 16, 16);
      const d = c.getImageData(0, 0, 16, 16).data, sum = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; }
      img.parentElement.style.setProperty('--tint', `rgb(${sum.map(v => Math.round(v / 256)).join(' ')})`);
    };
    img.complete ? tint() : img.addEventListener('load', tint, { once: true });
  });
}

function renderHome() {
  const areas = BOLGELER.length ? `<section class="rail-sec" aria-labelledby="b-h">
    <div class="wrap rail-head"><h2 id="b-h">Bölgeler</h2></div>
    <blossom-carousel class="rail areas">${BOLGELER.map(b => `<a class="area" href="#ilanlar-${b.key}">
      <img src="${small(b.list[0].foto[0])}" alt="" loading="lazy" decoding="async"><b>${b.ad}</b><span>${b.list.length} ilan</span></a>`).join('')}</blossom-carousel>
  </section>` : '';
  $('#rows').innerHTML = areas + ROWS.map((r, i) => `<section class="rail-sec">
    <div class="wrap rail-head"><h2>${r.title}</h2><a href="#${r.hash}">Tümü</a></div>
    <blossom-carousel class="rail" id="rail${i}">${r.list().sort(newest).map(l => card(l)).join('')}</blossom-carousel>
  </section>`).join('');
  tintAreas();
}

/* ---------- Filtrele ve sırala (sahibinden'deki gibi) ---------- */
const TURLER = ['Daire', 'Villa', 'Arsa', 'İşyeri'];
const ODALAR = [['1', '1+1'], ['2', '2+1'], ['3', '3+1'], ['4', '4+1 ve üzeri']];
// Oda sayısı yalnızca konut için anlamlı; arsa ya da işyeri seçilince gizlenir
const odaFits = tur => !tur.length || tur.some(t => t === 'Daire' || t === 'Villa');
const fold = t => String(t).toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const slug = t => fold(t).replace(/[^a-z0-9]+/g, '');
const digits = v => Number(String(v).replace(/\D/g, '')) || 0;
const SORT = {
  yeni: ['Önce en yeni', newest],
  artan: ['Önce en düşük fiyat', (a, b) => a.fiyat - b.fiyat],
  azalan: ['Önce en yüksek fiyat', (a, b) => b.fiyat - a.fiyat]
};
const EMPTY = { durum: '', bolge: '', tur: [], oda: [], min: 0, max: 0, sira: 'yeni' };
let S = { ...EMPTY }, shown = null;

function matches(l) {
  if (S.durum && l.durum !== S.durum) return false;
  if (S.bolge && !BOLGE[S.bolge]?.fits(l)) return false;
  if (S.tur.length && !S.tur.includes(l.tur)) return false;
  if (S.oda.length && !S.oda.some(o => o === '4' ? parseInt(l.oda) >= 4 : parseInt(l.oda) === +o)) return false;
  if (S.min && l.fiyat < S.min) return false;
  if (S.max && l.fiyat > S.max) return false;
  return true;
}
const results = () => ILANLAR.filter(matches).sort(SORT[S.sira][1]);
const criteria = () => (S.durum ? 1 : 0) + (S.bolge ? 1 : 0) + S.tur.length + S.oda.length + (S.min || S.max ? 1 : 0);

// Seçimler adreste durur, paylaşılabilir: #ilanlar-kiralik-kayacik-daire-oda2-max30000-artan
function toHash() {
  return ['ilanlar', S.durum, S.bolge, ...S.tur.map(slug), ...S.oda.map(o => 'oda' + o),
    S.min && 'min' + S.min, S.max && 'max' + S.max, S.sira !== 'yeni' && S.sira].filter(Boolean).join('-');
}
function fromHash(h) {
  const s = { ...EMPTY, tur: [], oda: [] };
  for (const p of h.split('-').slice(1)) {
    if (p === 'satilik' || p === 'kiralik') s.durum = p;
    else if (SORT[p]) s.sira = p;
    else if (BOLGE[p]) s.bolge = p;
    else if (/^oda[1-4]$/.test(p)) s.oda.push(p[3]);
    else if (/^min\d+$/.test(p)) s.min = +p.slice(3);
    else if (/^max\d+$/.test(p)) s.max = +p.slice(3);
    else { const tur = TURLER.find(t => slug(t) === p); if (tur) s.tur.push(tur); }
  }
  return s;
}

// Liste, sayı ve haritadaki iğneler seçimlere göre yenilenir
function applyList() {
  const key = toHash();
  const n = criteria();
  $('#fnum').hidden = !n;
  $('#fnum').textContent = n;
  $('#fbtn').classList.toggle('on', n > 0);
  $('#sbtn').classList.toggle('on', S.sira !== 'yeni');
  if (key === shown) return;
  shown = key;
  const list = results();
  $('#mcount').textContent = `${list.length} ilan`;
  $('#mlist').innerHTML = list.length ? list.map(l => card(l)).join('')
    : `<div class="empty"><p>Bu seçimlere uygun ilan yok.</p><button class="btn" type="button" data-reset>Filtreleri temizle</button></div>`;
  $('#drawer .dbody').scrollTop = 0;
  closeCard();
  $('#mrail').innerHTML = '';
  if (map) drawPins(list);
  if (map && fitted !== S.bolge) fitView();
  $('#fgo').textContent = list.length ? `${tl.format(list.length)} ilanı görüntüle` : 'Uygun ilan yok';
}
function setState(change) {
  Object.assign(S, change);
  history.replaceState(null, '', '#' + toHash());
  returnTo = toHash();
  applyList();
}

const option = (type, name, value, text) => `<label><input type="${type}" name="${name}" value="${value}">${text}</label>`;
$('#o-durum').innerHTML = [['', 'Tümü'], ['satilik', 'Satılık'], ['kiralik', 'Kiralık']].map(([v, t]) => option('radio', 'durum', v, t)).join('');
$('#o-bolge').innerHTML = [['', 'Tümü'], ...BOLGELER.map(b => [b.key, b.ad])].map(([v, t]) => option('radio', 'bolge', v, t)).join('');
$('#f-bolge').hidden = !BOLGELER.length;
$('#o-tur').innerHTML = TURLER.map(t => option('checkbox', 'tur', t, t)).join('');
$('#o-oda').innerHTML = ODALAR.map(([v, t]) => option('checkbox', 'oda', v, t)).join('');
$('#sform').innerHTML = Object.entries(SORT).map(([v, [t]]) => option('radio', 'sira', v, t)).join('');

function fillFilters() {
  $$('#fform input[name=durum]').forEach(i => { i.checked = i.value === S.durum; });
  $$('#fform input[name=bolge]').forEach(i => { i.checked = i.value === S.bolge; });
  $$('#fform input[name=tur]').forEach(i => { i.checked = S.tur.includes(i.value); });
  $$('#fform input[name=oda]').forEach(i => { i.checked = S.oda.includes(i.value); });
  $('#f-oda').hidden = !odaFits(S.tur);
  $('#p-h').textContent = S.durum === 'kiralik' ? 'Fiyat (TL, aylık)' : 'Fiyat (TL)';
  $('#pmin').value = S.min ? tl.format(S.min) : '';
  $('#pmax').value = S.max ? tl.format(S.max) : '';
}
$('#fform').addEventListener('input', e => {
  const t = e.target;
  if (t.name === 'durum') setState({ durum: t.value });
  else if (t.name === 'bolge') setState({ bolge: t.value });
  else if (t.name === 'tur') {
    const tur = $$('#fform input[name=tur]:checked').map(i => i.value);
    setState(odaFits(tur) ? { tur } : { tur, oda: [] });
  }
  else if (t.name === 'oda') setState({ oda: $$('#fform input[name=oda]:checked').map(i => i.value) });
  else if (t.id === 'pmin' || t.id === 'pmax') {
    const n = digits(t.value);
    setState({ [t.id === 'pmin' ? 'min' : 'max']: n });
    t.value = n ? tl.format(n) : '';
    return;
  }
  fillFilters();
});
$('#fform').addEventListener('submit', e => { e.preventDefault(); closeSheet($('#filters')); });
// Sıralama dokununca uygulanır ve panel kapanır
$('#sform').addEventListener('change', e => { setState({ sira: e.target.value }); closeSheet($('#sorts')); });

/* ---------- Detay ---------- */
const FIELDS = [
  ['no', 'İlan no'], ['tarih', 'İlan tarihi'], ['tur', 'Emlak tipi'], ['brut', 'm² (brüt)'], ['net', 'm² (net)'],
  ['oda', 'Oda sayısı'], ['kat', 'Bulunduğu kat'], ['katSayisi', 'Kat sayısı'], ['binaYasi', 'Bina yaşı'],
  ['isitma', 'Isıtma'], ['imar', 'İmar durumu'], ['banyo', 'Banyo'], ['mutfak', 'Mutfak'], ['balkon', 'Balkon'],
  ['asansor', 'Asansör'], ['otopark', 'Otopark'], ['esya', 'Eşya'], ['kullanim', 'Kullanım durumu'],
  ['site', 'Site içinde'], ['aidat', 'Aidat'], ['depozito', 'Depozito'], ['kredi', 'Krediye uygun'],
  ['tapu', 'Tapu durumu'], ['takas', 'Takas']
];
function fieldValue(l, key) {
  const v = l[key];
  if (v == null || v === '') return null;
  if (key === 'tarih') return new Date(v + 'T00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  if (key === 'tur') return `${l.durum === 'satilik' ? 'Satılık' : 'Kiralık'} ${v.toLocaleLowerCase('tr')}`;
  if (key === 'brut' || key === 'net') return tl.format(v);
  if (key === 'aidat' || key === 'depozito') return `${tl.format(v)} TL`;
  return v;
}

function similar(l) {
  const gap = x => Math.abs(Math.log(x.fiyat / l.fiyat));
  return ILANLAR.filter(x => x.no !== l.no && x.durum === l.durum && x.tur === l.tur).sort((a, b) => gap(a) - gap(b)).slice(0, 6);
}

function renderDetail(l) {
  const rows = FIELDS.map(([k, label]) => [label, fieldValue(l, k)]).filter(r => r[1] != null);
  const dl = list => `<dl class="kv">${list.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const m2 = perM2(l);
  // Tam adres paylaşılmadığı için Sokak görünümü mahallenin ortasında açılır
  const at = MAHALLE[l.mahalle];
  const street = at ? `<a class="street" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${at[0]},${at[1]}" target="_blank" rel="noopener" title="${l.mahalle} çevresi, tam adres değil">Sokak görünümü</a>` : '';
  const badges = `<p class="d-badges"><b>${l.durum === 'kiralik' ? 'Kiralık' : 'Satılık'}</b>${l.eskiFiyat ? '<b class="down">Fiyatı düştü</b>' : isNew(l) ? '<b>Yeni</b>' : ''}</p>`;
  $('#dbody').innerHTML = `
    <div class="gal">${badges}${photos(l, l.baslik, true)}${l.foto.length > 1 ? `<span class="count">1 / ${l.foto.length}</span>
      <button class="step prev" type="button" data-gstep="-1" aria-label="Önceki fotoğraf" hidden><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
      <button class="step next" type="button" data-gstep="1" aria-label="Sonraki fotoğraf"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>` : ''}${street}</div>
    <div class="d-bar">
      <button class="btn ghost" type="button" data-close><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>İlanlar</button>
      <div>
        <button class="btn ghost" type="button" data-fav="${l.no}" aria-pressed="${favs.has(l.no)}">${heart}Kaydet</button>
        <button class="btn ghost" type="button" data-share><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>Paylaş</button>
      </div>
    </div>
    <div class="mosaic">${badges}
      <blossom-carousel class="strip" data-n="${Math.min(l.foto.length, 5)}">${l.foto.map((f, i) => `<img src="${f}" alt="${l.baslik} fotoğraf ${i + 1}" data-tour="${i}"${i > 4 ? ' loading="lazy"' : ''}>`).join('')}</blossom-carousel>
      ${l.foto.length > 5 ? `<button class="snav prev" type="button" data-sstep="-1" aria-label="Önceki fotoğraflar" hidden><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
      <button class="snav next" type="button" data-sstep="1" aria-label="Sonraki fotoğraflar"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>` : ''}${street}
      ${l.foto.length > 1 ? `<button class="btn" type="button" data-tour="0"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg>${l.foto.length} fotoğraf</button>` : ''}</div>
    <div class="d">
      <aside class="d-side">
        <div class="d-top">
          <p class="price">${price(l)}</p>
          <div>
            <button class="fav" type="button" data-fav="${l.no}" aria-pressed="${favs.has(l.no)}" aria-label="Favorilere ekle">${heart}</button>
            <button class="fav" type="button" data-share aria-label="Paylaş"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg></button>
          </div>
        </div>
        ${m2 || l.eskiFiyat ? `<p class="sub">${m2 ? `m² başına ${tl.format(m2)} TL` : ''}${l.eskiFiyat ? `<s>${tl.format(l.eskiFiyat)} TL</s>` : ''}</p>` : ''}
        <div class="side-actions">${$('#detail > .actions').innerHTML}</div>
      </aside>
      <div class="d-main">
        <h1>${l.baslik}</h1>
        <p class="loc">${l.mahalle} Mah., ${l.ilce} / ${l.il}</p>
        ${dl(rows)}
        ${l.ozellikler ? `<h3>Özellikler</h3><dl class="oz">${Object.entries(l.ozellikler).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}
        <h3>Konum</h3>
        <p>${l.mahalle} Mahallesi, ${l.ilce} / ${l.il}. Tam adres görüşmede paylaşılır.</p>
      </div>
    </div>
    ${similar(l).length ? `<section class="similar"><h3 class="wrap">Benzer ilanlar</h3><blossom-carousel class="rail">${similar(l).map(x => card(x)).join('')}</blossom-carousel></section>` : ''}`;
  detailNo = l.no;
  // WhatsApp mesajı hangi ilan olduğunu söyleyerek açılır
  const text = `Merhaba, "${l.baslik}" ilanıyla ilgileniyorum (ilan no ${l.no}): ${location.origin}${location.pathname}#ilan-${l.no}`;
  $$('#detail a[href^="https://wa.me/"]').forEach(a => { a.href = 'https://wa.me/905394280683?text=' + encodeURIComponent(text); });
}

/* ---------- Favoriler ve karşılaştırma ---------- */
function renderFavs() {
  const list = ILANLAR.filter(l => favs.has(l.no));
  $('#favlist').innerHTML = list.length ? list.map(l => card(l)).join('')
    : '<div class="empty"><p>Henüz favori yok. Bir ilanın kalbine basınca burada görünür.</p><div class="actions" style="justify-content:center"><a class="btn" href="#ilanlar">İlanlara bak</a></div></div>';
  $('#cmpbtn').hidden = list.length < 2;
}

const COMPARE = [
  ['Fiyat', l => price(l), 'fiyat', 'low'],
  ['m² (brüt)', l => tl.format(l.brut), 'brut', 'high'],
  ['m² başına', l => perM2(l) ? tl.format(perM2(l)) + ' TL' : '–', perM2, 'low'],
  ['Oda', l => l.oda || '–'], ['Kat', l => floorText(l) || '–'], ['Bina yaşı', l => l.binaYasi || '–'],
  ['Isıtma', l => l.isitma || '–'], ['Aidat', l => l.aidat != null ? tl.format(l.aidat) + ' TL' : '–'],
  ['Konum', l => `${l.mahalle}, ${l.ilce}`]
];
function renderCompare() {
  const list = ILANLAR.filter(l => favs.has(l.no));
  const best = (get, dir) => {
    const vals = list.map(l => typeof get === 'function' ? get(l) : l[get]).filter(v => v != null);
    return dir === 'low' ? Math.min(...vals) : Math.max(...vals);
  };
  $('#cbody').innerHTML = `<table class="cmp">
    <thead><tr><td></td>${list.map(l => `<th scope="col"><img src="${l.foto[0]}" alt=""><a href="#ilan-${l.no}">${l.oda || l.tur} · ${l.mahalle}</a></th>`).join('')}</tr></thead>
    <tbody>${COMPARE.map(([label, show, key, dir]) => {
      const b = key && list.every(l => l.durum === list[0].durum) ? best(key, dir) : null;
      return `<tr><th scope="row">${label}</th>${list.map(l => {
        const v = key ? (typeof key === 'function' ? key(l) : l[key]) : null;
        return `<td${b != null && v === b ? ' class="best"' : ''}>${show(l)}</td>`;
      }).join('')}</tr>`;
    }).join('')}</tbody></table>`;
}

/* ---------- Alttan açılan paneller ---------- */
let detailNo = null, heroFrom = null;

function openSheet(d) {
  $$('dialog[open]').forEach(o => o !== d && closeNow(o));
  d.classList.remove('closing');
  if (!d.open) d.showModal();
}
function closeNow(d) {
  d.classList.remove('closing');
  d.close();
  d.style.transform = d.style.backgroundColor = '';
  if (d.id === 'tour') { $('#tshots').style.transform = ''; d.classList.remove('pulling'); resetZoom(); tourAt = -1; }
}
// Detay ve fotoğraf turu adrese bağlı: kapatmak bir önceki adrese döner
function closeSheet(d) {
  if (!d.open) return;
  if (d.id === 'tour') return back('#ilan-' + detailNo);
  if (d.id === 'detail') return back('#' + returnTo);
  hideSheet(d);
}
function back(fallback) {
  if (cameFromPage) history.back(); else location.replace(fallback);
}
function hideSheet(d) {
  if (!d.open || d.classList.contains('closing')) return;
  if (reduced()) return closeNow(d);
  d.classList.add('closing');
  setTimeout(() => { if (d.classList.contains('closing')) closeNow(d); }, 200);
}

// Aşağı çekince kapanır; yana kaydırma (fotoğraflar) ve içerik kaydırma bozulmaz
function dragToClose(d, target = d) {
  let x0, y0, dy, lastY, lastT, speed, state = 'off';
  d.addEventListener('touchstart', e => {
    const scroller = e.target.closest('.scroll-y');
    state = !d.open || (scroller && scroller.scrollTop > 0) || e.touches.length > 1 || (d.id === 'tour' && Z.s > 1) ? 'off' : 'wait';
    x0 = e.touches[0].clientX; y0 = lastY = e.touches[0].clientY; lastT = performance.now(); dy = speed = 0;
  }, { passive: true });
  d.addEventListener('touchmove', e => {
    if (state === 'off') return;
    const x = e.touches[0].clientX, y = e.touches[0].clientY, mx = x - x0, my = y - y0;
    if (state === 'wait') {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      state = my > 0 && my > Math.abs(mx) ? 'drag' : 'off';
      if (state === 'off') return;
    }
    e.preventDefault();
    const now = performance.now();
    speed = (y - lastY) / Math.max(1, now - lastT);
    lastY = y; lastT = now;
    dy = Math.max(0, my);
    target.style.transition = 'none';
    if (d.id === 'tour') {
      const p = Math.min(1, dy / 300);
      target.style.transform = `translateY(${dy}px) scale(${1 - p * 0.15})`;
      d.style.backgroundColor = `rgba(0,0,0,${1 - p * 0.6})`;
      d.classList.add('pulling');
    } else target.style.transform = `translateY(${dy}px)`;
  }, { passive: false });
  d.addEventListener('touchend', () => {
    if (state !== 'drag') return void (state = 'off');
    state = 'off';
    target.style.transition = '';
    d.classList.remove('pulling');
    // Yeterince çekildiyse ya da hızla aşağı fırlatıldıysa kapanır
    if (dy > 140 || (speed > 0.8 && dy > 40)) return closeSheet(d);
    target.style.transform = '';
    d.style.backgroundColor = '';
  });
}

$$('dialog').forEach(d => {
  d.addEventListener('cancel', e => { e.preventDefault(); closeSheet(d); });
  d.addEventListener('click', e => {
    if (e.target !== d || d.id === 'tour') return;
    const r = d.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) closeSheet(d);
  });
  dragToClose(d, d.id === 'tour' ? $('#tshots') : d);
  // Fareyle tutamaktan çekmek için
  const grab = $('[data-grab]', d);
  if (!grab) return;
  let startY = null, dy = 0;
  grab.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; startY = e.clientY; dy = 0; grab.setPointerCapture(e.pointerId); });
  grab.addEventListener('pointermove', e => { if (startY == null) return; dy = Math.max(0, e.clientY - startY); d.style.transform = `translateY(${dy}px)`; });
  const end = () => { if (startY == null) return; startY = null; if (dy > 100) return closeSheet(d); d.style.transform = ''; };
  grab.addEventListener('pointerup', end);
  grab.addEventListener('pointercancel', end);
});

/* ---------- Fotoğraf turu ---------- */
const shotIndex = shots => shots ? Math.round(shots.scrollLeft / (shots.clientWidth || 1)) : 0;
const goToShot = (shots, i) => { if (shots) shots.scrollLeft = i * shots.clientWidth; };
// Detayda görünen fotoğraf: telefonda kaydırmalı galeri, masaüstünde yana kayan şerit
function detailPhoto(i = 0) {
  if (!desktop()) return $('#dbody .gal');
  const s = $('#dbody .strip'), img = s && (s.querySelector(`img[data-tour="${i}"]`) || s.firstElementChild);
  // Fotoğraf şeritte görünmüyorsa şerit ona kayar
  if (img && (img.offsetLeft < s.scrollLeft || img.offsetLeft + img.offsetWidth > s.scrollLeft + s.clientWidth)) s.scrollTo({ left: img.offsetLeft, behavior: 'instant' });
  return img;
}
// Detayda şu an öndeki fotoğrafın sırası
function detailIndex() {
  const s = $('#dbody .strip');
  if (!desktop() || !s) return shotIndex($('#dbody .gal .shots'));
  const img = [...s.children].find(x => x.offsetLeft + x.offsetWidth / 2 >= s.scrollLeft);
  return img ? +img.dataset.tour : 0;
}
function openTour(l, i) {
  const t = $('#tour');
  $('#tshots').innerHTML = l.foto.map((f, k) => `<div class="slide"><img src="${f}" alt="${l.baslik} fotoğraf ${k + 1}"${Math.abs(k - i) > 1 ? ' loading="lazy"' : ''} draggable="false"></div>`).join('');
  $('#tthumbs').innerHTML = l.foto.length > 1 ? l.foto.map((f, k) => `<button type="button" data-shot="${k}" aria-label="Fotoğraf ${k + 1}"><img src="${small(f)}" alt="" loading="lazy"></button>`).join('') : '';
  $('#tcount').textContent = `${i + 1} / ${l.foto.length}`;
  t.showModal();
  goToShot($('#tshots'), i);
  tourSync(i);
}
let tourAt = -1;
// Turda öndeki fotoğraf değişince sayaç, küçük resim ve oklar ona uyar; yakınlaştırma sıfırlanır
function tourSync(i) {
  const n = $('#tshots').children.length;
  if (i === tourAt) return;
  tourAt = i;
  resetZoom();
  $('#tour .tnav.prev').hidden = i <= 0;
  $('#tour .tnav.next').hidden = i >= n - 1;
  const thumbs = $('#tthumbs');
  $$('button', thumbs).forEach((b, k) => b.toggleAttribute('aria-current', k === i));
  const b = thumbs.children[i];
  if (b) thumbs.scrollTo({ left: b.offsetLeft - (thumbs.clientWidth - b.offsetWidth) / 2, behavior: reduced() ? 'instant' : 'smooth' });
}
function tourGo(i) {
  const s = $('#tshots');
  s.scrollTo({ left: Math.max(0, Math.min(s.children.length - 1, i)) * s.clientWidth, behavior: reduced() ? 'instant' : 'smooth' });
}

/* ---------- Turda yakınlaştırma: iki parmak, çift dokunuş, Ctrl/trackpad tekerleği, klavye ---------- */
const MAX_ZOOM = 4;
const Z = { s: 1, x: 0, y: 0, img: null };
function applyZoom(anim) {
  const img = Z.img;
  if (!img) return;
  // Büyütülmüş fotoğrafın kenarı ekranın içine kaçmaz
  const mx = Math.max(0, (img.offsetWidth * Z.s - innerWidth) / 2), my = Math.max(0, (img.offsetHeight * Z.s - innerHeight) / 2);
  Z.x = clamp(Z.x, -mx, mx);
  Z.y = clamp(Z.y, -my, my);
  img.style.transition = anim && !reduced() ? 'transform .25s ease-out' : 'none';
  img.style.transform = Z.s > 1 ? `translate(${Z.x}px, ${Z.y}px) scale(${Z.s})` : '';
  $('#tour').classList.toggle('zoomed', Z.s > 1);
}
// cx, cy ekran noktası: yakınlaştırma o noktanın etrafında olur
function zoomTo(s, cx, cy, anim = true) {
  Z.img = Z.img || tourShown();
  if (!Z.img) return;
  s = clamp(s, 1, MAX_ZOOM);
  const r = Z.img.getBoundingClientRect();
  const ox = r.left + r.width / 2 - Z.x, oy = r.top + r.height / 2 - Z.y;
  const px = (cx ?? ox) - ox, py = (cy ?? oy) - oy;
  Z.x = px - (px - Z.x) * s / Z.s;
  Z.y = py - (py - Z.y) * s / Z.s;
  Z.s = s;
  if (s === 1) Z.x = Z.y = 0;
  applyZoom(anim);
}
function panBy(dx, dy) { Z.x += dx; Z.y += dy; applyZoom(false); }
function resetZoom() {
  if (Z.img) { Z.s = 1; Z.x = Z.y = 0; applyZoom(false); }
  Z.img = null;
  $('#tour').classList.remove('zoomed');
}
{
  const t = $('#tour');
  const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  let pinch = null, pan = null, lastTap = null, moved = false, sx = 0, sy = 0;
  t.addEventListener('touchstart', e => {
    moved = false;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    if (!e.target.closest('#tshots')) return;
    if (e.touches.length === 2) {
      e.preventDefault();
      const [a, b] = e.touches;
      pinch = { d: dist(a, b), s: Z.s };
      pan = null;
      t.classList.add('pinching');
    } else if (e.touches.length === 1 && Z.s > 1) {
      pan = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  }, { passive: false });
  t.addEventListener('touchmove', e => {
    if (pinch && e.touches.length === 2) {
      e.preventDefault();
      const [a, b] = e.touches;
      zoomTo(pinch.s * dist(a, b) / pinch.d, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2, false);
    } else if (pan && e.touches.length === 1) {
      e.preventDefault();
      const p = e.touches[0];
      panBy(p.clientX - pan.x, p.clientY - pan.y);
      pan = { x: p.clientX, y: p.clientY };
    }
  }, { passive: false });
  t.addEventListener('touchend', e => {
    if (pinch && e.touches.length < 2) {
      pinch = null;
      t.classList.remove('pinching');
      if (Z.s < 1.1) zoomTo(1);
      return void (lastTap = null);
    }
    if (pan) { pan = null; return; }
    // Çift dokunuş: dokunulan yere yakınlaşır, büyükken eski haline döner
    const p = e.changedTouches[0];
    if (moved) return void (lastTap = null);
    if (e.touches.length || !e.target.closest('#tshots')) return;
    const now = performance.now();
    if (lastTap && now - lastTap.t < 300 && Math.hypot(p.clientX - lastTap.x, p.clientY - lastTap.y) < 30) {
      Z.s > 1 ? zoomTo(1) : zoomTo(2.5, p.clientX, p.clientY);
      lastTap = null;
    } else lastTap = { t: now, x: p.clientX, y: p.clientY };
  });
  t.addEventListener('touchmove', e => { if (Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 10) moved = true; }, { passive: true });
  t.addEventListener('dblclick', e => {
    if (!e.target.closest('#tshots img') || matchMedia('(hover: none)').matches) return;
    Z.s > 1 ? zoomTo(1) : zoomTo(2.5, e.clientX, e.clientY);
  });
  // Büyükken fareyle sürüklemek fotoğrafı gezdirir, sırayı kaydırmaz
  t.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || Z.s <= 1 || !e.target.closest('#tshots')) return;
    e.stopPropagation();
    e.preventDefault();
    let x = e.clientX, y = e.clientY;
    const move = ev => { panBy(ev.clientX - x, ev.clientY - y); x = ev.clientX; y = ev.clientY; };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
  }, true);
  // Ctrl + tekerlek ve trackpad'de iki parmak sıkıştırma imlecin olduğu yere yakınlaşır
  t.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      e.stopPropagation();
      return zoomTo(Z.s * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY, false);
    }
    if (Z.s > 1) { e.preventDefault(); e.stopPropagation(); panBy(-e.deltaX, -e.deltaY); }
  }, { passive: false, capture: true });
  // Safari masaüstü trackpad sıkıştırması
  if (!('ontouchstart' in window)) {
    let base = 1;
    t.addEventListener('gesturestart', e => { e.preventDefault(); base = Z.s; });
    t.addEventListener('gesturechange', e => { e.preventDefault(); zoomTo(base * e.scale, e.clientX, e.clientY, false); });
  }
}
function tourShown() { return $(`#tshots .slide:nth-child(${shotIndex($('#tshots')) + 1}) img`); }

/* ---------- Detay açma ve kapama ---------- */
function showDetail(l, photo) {
  const d = $('#detail');
  const from = heroFrom;
  const open = () => {
    renderDetail(l);
    d.classList.toggle('vt', morphing);
    openSheet(d);
    goToShot($('#dbody .gal .shots'), photo);
    $('#dbody').scrollTop = 0;
    requestAnimationFrame(() => stripArrows());
  };
  heroFrom = null;
  morph(from, open, () => detailPhoto(photo));
}
function cardPhoto(no) {
  return $$(`.ph[data-open="${no}"]`).find(visible);
}

async function share() {
  const url = location.href;
  try { if (navigator.share) return await navigator.share({ title: document.title, url }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('Bağlantı kopyalandı'); } catch { toast('Bu önizlemede paylaşım kapalı'); }
}

/* ---------- Tıklamalar ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  const on = s => t.closest(s);
  let el;
  if ((el = on('[data-fav]'))) return toggleFav(el.dataset.fav);
  // Karttaki oklar fotoğrafı bir kaydırır, ilanı açmaz
  if ((el = on('[data-step]'))) {
    return stepPhoto(el.parentElement, +el.dataset.step);
  }
  if ((el = on('.card')) && (on('[data-open]') || on('a.meta'))) heroFrom = $('.ph', el);
  if ((el = on('[data-shot]'))) return tourGo(+el.dataset.shot);
  if ((el = on('[data-gstep]'))) { const s = $('#dbody .gal .shots'); return s.scrollBy({ left: +el.dataset.gstep * s.clientWidth, behavior: reduced() ? 'instant' : 'smooth' }); }
  if ((el = on('[data-sstep]'))) { const s = $('#dbody .strip'); return s.scrollBy({ left: +el.dataset.sstep * s.clientWidth / 2, behavior: reduced() ? 'instant' : 'smooth' }); }
  if ((el = on('[data-tstep]'))) return tourGo(shotIndex($('#tshots')) + +el.dataset.tstep);
  if ((el = on('[data-tour]'))) return void (location.hash = `ilan-${detailNo}-foto${el.dataset.tour}`);
  if ((el = on('#dbody .gal img'))) return void (location.hash = `ilan-${detailNo}-foto${shotIndex(el.parentElement)}`);
  // Benzer ilandan geçiş geçmişe eklenmez; kapatınca listeye dönülür
  if ((el = on('.similar [data-open], .similar a[href^="#ilan-"]'))) { e.preventDefault(); return location.replace('#ilan-' + (el.dataset.open || el.hash.slice(6))); }
  if ((el = on('[data-open]'))) return void (location.hash = 'ilan-' + el.dataset.open);
  if (on('[data-mclose]')) return closeCard();
  if (on('[data-close]')) return closeSheet(t.closest('dialog'));
  if (on('[data-share]')) return share();
  if (on('#cmpbtn')) { renderCompare(); return openSheet($('#compare')); }
  if (on('#fbtn')) { fillFilters(); return openSheet($('#filters')); }
  if (on('#sbtn')) { $$('#sform input').forEach(i => { i.checked = i.value === S.sira; }); return openSheet($('#sorts')); }
  if (on('#fgo')) return closeSheet($('#filters'));
  if (on('#fclear')) { setState({ durum: '', bolge: '', tur: [], oda: [], min: 0, max: 0 }); return fillFilters(); }
  if (on('[data-reset]')) return setState({ durum: '', bolge: '', tur: [], oda: [], min: 0, max: 0 });
});


/* ---------- Sayfalar (adresteki # kısmı) ---------- */
let view = null, returnTo = 'ilanlar', cameFromPage = false;

function show(name) {
  if (view === name) return;
  const go = () => {
    for (const id of ['home', 'favs', 'map']) $('#' + id).hidden = id !== name;
    document.body.dataset.view = name;
    view = name;
    scrollTo(0, 0);
  };
  view ? transition(go) : go();
}

function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  const m = h.match(/^ilan-(\d+)(?:-foto(\d+))?$/);
  const d = $('#detail'), t = $('#tour');
  if (m && byNo[m[1]]) {
    const l = byNo[m[1]], photo = m[2] == null ? null : Math.min(+m[2], l.foto.length - 1);
    if (!view) routePage('ilanlar');
    if (!d.open || detailNo !== l.no) showDetail(l, photo || 0);
    if (photo != null && !t.open) {
      const from = d.open ? (desktop() ? detailPhoto(photo) : $('#dbody .gal')) : null;
      return morph(from, () => openTour(l, photo), tourShown);
    }
    if (photo == null && t.open) {
      const i = shotIndex($('#tshots'));
      resetZoom();
      return morph(tourShown(), () => { closeNow(t); goToShot($('#dbody .gal .shots'), i); }, () => detailPhoto(i));
    }
    return;
  }
  if (d.open && detailNo) {
    // Detay kapanırken fotoğraf geldiği karta geri küçülür
    const no = detailNo;
    detailNo = null;
    if (t.open) closeNow(t);
    return morph(detailPhoto(detailIndex()), () => {
      if (morphing) $$('dialog[open]').forEach(closeNow); else $$('dialog[open]').forEach(hideSheet);
      routePage(h);
    }, () => cardPhoto(no));
  }
  $$('dialog[open]').forEach(hideSheet);
  routePage(h);
}

function routePage(h) {
  if (h === 'favoriler') { renderFavs(); returnTo = 'favoriler'; return show('favs'); }
  // Tüm ilanlar sayfası doğrudan haritada, altında yarı açık listeyle açılır
  if (h.startsWith('ilanlar') || h === 'harita') {
    S = fromHash(h);
    returnTo = toHash();
    show('map');
    return requestAnimationFrame(renderMap);
  }
  returnTo = '';
  show('home');
  if (h === 'iletisim') requestAnimationFrame(() => $('#iletisim').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' }));
}

// Turda klavye okları
// Turda klavye: oklar fotoğraf değiştirir (büyükken gezdirir), + − 0 yakınlaştırır
addEventListener('keydown', e => {
  if (!$('#tour').open || e.ctrlKey || e.metaKey || e.altKey) return;
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (arrows[e.key]) {
    e.preventDefault();
    const [x, y] = arrows[e.key];
    if (Z.s > 1) return panBy(-x * 50, -y * 50);
    if (x) tourGo(shotIndex($('#tshots')) + x);
  } else if (e.key === '+' || e.key === '=') zoomTo(Z.s * 2);
  else if (e.key === '-' || e.key === '_') zoomTo(Z.s / 2);
  else if (e.key === '0') zoomTo(1);
});

addEventListener('hashchange', () => { cameFromPage = true; route(); });

renderHome();
renderFavCount();
route();

addEventListener('claude:export', e => e.detail.setRows('#mlist', [...ILANLAR].sort(newest).map(l => ({
  'İlan no': l.no, 'Başlık': l.baslik, 'Durum': l.durum === 'satilik' ? 'Satılık' : 'Kiralık', 'Tür': l.tur,
  'Fiyat (TL)': l.fiyat, 'Oda': l.oda || '', 'm²': l.brut, 'Konum': `${l.mahalle}, ${l.ilce}`
}))));
