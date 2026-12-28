import { readFilters, filtered, arrange, noun } from './filter.js';
import { landing, repin } from './dom.js';
import { $, $$, clamp, desktop, reduced, smooth, onPage, onReturn, ready, T, openSheet, closeSheet, sliding, pageText, syncFavs, watch } from './ui.js';

/* ---------- Filtreler adreste durur: /kiralik/daire/?oda=2,3&max=30000&sira=artan ---------- */
let D, S, byId;
const num = n => new Intl.NumberFormat(T.lang === 'ar' ? 'ar-u-nu-latn' : T.lang).format(n);

const readUrl = () => readFilters(location.search, $('#map').dataset.list);
function toUrl(s) {
  const own = s.bolge.length === 1 && s.tur.length < 2 && D.paths[[s.durum, s.tur[0] || '', s.bolge[0]].join('/')]; // bölgenin kendi sayfası
  const one = own || (s.tur.length === 1 && D.paths[s.durum + '/' + s.tur[0]]);
  const q = new URLSearchParams(Object.entries({ tur: one ? '' : s.tur.join(','), bolge: own ? '' : s.bolge.join(','), oda: s.oda.join(','), min: s.min || '', max: s.max || '', sira: s.sira === 'yeni' ? '' : s.sira }).filter(e => e[1]));
  return (one || D.paths[s.durum + '/']) + (q.size ? '?' + q.toString().replace(/%2C/g, ',') : '');
}
const swapped = s => s.min && s.max && s.min > s.max ? { ...s, min: s.max, max: s.min } : s;
const results = (s = S) => filtered(D.list, s);
const odaFits = tur => !tur.length || tur.some(t => t === 'daire' || t === 'villa');

// Bu seçenek seçilse kaç ilan kalır; hiç kalmayacaksa seçenek soluk durur
const left = (k, v) => results(k === 'tur' ? { ...S, tur: [v], oda: odaFits([v]) ? S.oda : [] }
  : k === 'oda' ? { ...S, oda: [+v], tur: S.tur.filter(t => odaFits([t])) } : { ...S, [k]: [v] }).length;
function fillInputs(f) {
  for (const i of f.querySelectorAll('input[name]:is([type=radio], [type=checkbox])')) {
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
  $('#sbtn select').value = S.sira;
  for (const b of $$('[data-chip]')) {
    const [k, v] = b.dataset.chip.split(':');
    const on = Array.isArray(S[k]) ? S[k].map(String).includes(v) : S[k] === v;
    b.setAttribute('aria-pressed', on);
    b.disabled = k !== 'durum' && !on && !left(k, v);
  }
  // Masaüstü menüleri
  const f = $('#dform'), on = { tur: S.tur.length, oda: S.oda.length, bolge: S.bolge.length };
  fillInputs(f);
  for (const b of $$('[data-menu]')) {
    const k = b.dataset.menu, badge = $('.badge', b);
    if (!badge) continue;
    badge.hidden = !on[k];
    badge.textContent = on[k];
    b.classList.toggle('on', !!on[k]);
  }
  $('#cost').classList.toggle('on', !!(S.min || S.max));
  $('[data-menu=oda]').disabled = !odaFits(S.tur);
  $('#dclear').hidden = !n;
  $('#dsort').textContent = $('input[name=sira]:checked', f).parentElement.textContent;
}
// "Haber ver": seçili filtreler WhatsApp iletisine yazılır
function paintWant() {
  const f = $('#fform'), low = x => x.toLocaleLowerCase(T.lang);
  const pick = (k, vals) => vals.map(v => $(`input[name=${k}][value="${v}"]`, f)?.parentElement.textContent.trim()).filter(Boolean).join(' / ');
  const parts = [S.durum && pick('durum', [S.durum]), pick('tur', S.tur), pick('oda', S.oda), pick('bolge', S.bolge),
    S.min && `${low(T.min)} ${num(S.min)} TL`, S.max && `${low(T.max)} ${num(S.max)} TL`].filter(Boolean);
  const text = encodeURIComponent(parts.length ? T.wantMsg.replace('{s}', parts.join(T.lang === 'ar' ? '، ' : ', ')) : T.wantAny);
  for (const a of $$('[data-want]')) a.href = `${a.dataset.want}?text=${text}`;
}
function apply() {
  paintBar();
  paintWant();
  const list = results();
  arrange(list, num(list.length));
  closeCard();
  // Önce görünüm, sonra iğneler: harita hazır olmadan iğne kaldırmak Leaflet'te hata verir
  // İğneler haritanın yeni yerine onunla birlikte gider
  if (map && (fitted === fitKey() || !fitView())) drawPins(list);
}
// Kartları bu sayfada olan seçim yerinde uygulanır. Olmayanda (satılıktan kiralığa geçmek gibi) o listenin sayfası arkada alınır,
// kartları buraya konur; harita, filtre satırı ve açık menü yerinde kalır
let going;
async function commit() {
  if (!$('#map')) return; // fiyat yazılıp beklemeden ilan açıldı
  S = swapped(S);
  const url = going = toUrl(S), path = url.split('?')[0];
  if (path !== location.pathname) {
    paintBar();
    const text = await pageText(path), doc = text && new DOMParser().parseFromString(text, 'text/html');
    if (doc) await firstShots(doc, url);
    if (going !== url || !$('#map')) return; // o arada başka seçim yapıldı ya da ilan açıldı
    if (!doc) return void (location.href = url);
    toStart();
    take(doc, url);
  } else {
    if (url !== location.pathname + location.search) history.replaceState(history.state, '', url);
    toStart();
    apply();
  }
  if (!desktop()) repin();
}
// Görünecek ilk fotoğraflar önceden iner (en çok 0,4 sn beklenir); yoksa kart bir an boş görünür
function firstShots(doc, url) {
  const first = filtered(D.list, readFilters(new URL(url, location).search, doc.querySelector('#map').dataset.list)).slice(0, desktop() ? 4 : 1);
  const shots = first.map(l => doc.querySelector(`#mlist [data-id="${l.id}"] .shots img`)).filter(Boolean).map(i => {
    const x = new Image();
    x.sizes = i.sizes; x.srcset = i.srcset; x.src = i.getAttribute('src');
    return x.decode().catch(() => {});
  });
  return Promise.race([Promise.all(shots), new Promise(ok => setTimeout(ok, 400))]);
}
function take(doc, url) {
  $('#map').dataset.list = doc.querySelector('#map').dataset.list;
  for (const s of ['#mlist', '#map h1', '.lists']) $(s).replaceChildren(...doc.querySelector(s).childNodes);
  const langs = doc.querySelectorAll('[data-lang]');
  $$('[data-lang]').forEach((a, i) => a.setAttribute('href', langs[i].getAttribute('href')));
  document.title = doc.title;
  history.replaceState(history.state, '', url);
  load(doc);
  // Panel açıksa oradaki yarım seçim korunur
  const half = $('#filters').open && S;
  S = readUrl();
  apply();
  if (half) { S = half; fillForm(); }
  syncFavs();
  watch();
}

// Hızlı filtre: dokununca açılır ya da kapanır; seçili satılık/kiralığa yeniden basınca ikisi de görünür
function toggleChip(b) {
  const [k, v] = b.dataset.chip.split(':');
  if (k === 'durum') {
    S.durum = S.durum === v ? '' : v;
    // Yeni tarafta hiç ilanı olmayan tür seçili kalıp boş liste açmasın
    S.tur = S.tur.filter(t => D.list.some(l => l.tur === t && (!S.durum || l.durum === S.durum)));
  }
  else {
    const x = k === 'oda' ? +v : v;
    S[k] = S[k].includes(x) ? S[k].filter(y => y !== x) : [...S[k], x].sort();
  }
  // Arsa ve işyerinde oda olmaz: son dokunulan geçerli kalır
  if (k === 'oda' && S.oda.length) S.tur = S.tur.filter(t => odaFits([t]));
  if (!odaFits(S.tur)) S.oda = [];
  commit();
}

/* ---------- Filtre ve sıralama panelleri ---------- */
function fillForm() {
  const f = $('#fform');
  fillInputs(f);
  // Oda sorulmayan türde bölüm yerinde durur ama soluktur; gizlenince panel birden kısalıyordu
  $('#f-oda').disabled = !odaFits(S.tur);
  const n = results().length;
  // Uygun ilan yoksa "göster" düğmesinin yerini haber isteme alır
  $('#fgo').hidden = !n;
  $('#fnone').hidden = $('#fwant').hidden = n > 0;
  $('#fgo').textContent = T.show.replace('{n}', num(n)).replace('{w}', noun(T.n, T.lang, n));
  paintWant();
}
let typing;
function onFilter(e) {
  const t = e.target, f = t.form, price = t.name === 'min' || t.name === 'max';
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
const FIT = 15, ALONE = 18, TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
// Mac'te Safari iki parmakla yakınlaştırmayı kendi olayıyla bildirir; Leaflet bunu tanımaz ve harita yerine sayfa büyürdü
export function pinch(map) {
  if (navigator.maxTouchPoints || !('GestureEvent' in window)) return;
  const el = map.getContainer();
  let from, at, want;
  const go = () => { if (map.getZoom() !== want) map.setZoomAround(at, want); };
  el.addEventListener('gesturestart', e => { e.preventDefault(); from = map.getZoom(); at = map.mouseEventToContainerPoint(e); });
  el.addEventListener('gesturechange', e => {
    e.preventDefault();
    want = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), Math.round(from + Math.log2(e.scale) * 1.4)));
    go();
  });
  // Son istek önceki geçiş sürerken geldiyse o bitince uygulanır
  el.addEventListener('gestureend', e => { e.preventDefault(); if (want !== undefined) setTimeout(go, 300); });
}
export const loadLeaflet = () => leaflet ||= new Promise((ok, fail) => {
  document.head.append(Object.assign(document.createElement('script'), { src: '/vendor/leaflet/leaflet.js', onload: () => ok(window.L), onerror: fail }));
});
// Tam yeri bilinmeyen ilanlar mahallenin merkezinde biraz açılır. Mahallelerin kuzeyi denizdir: oraya düşen yer atlanır, iğneler güneye yayılır.
// Aynı binadaki ilanlar yalnız en yakından bakınca ayrılacak kadar (yaklaşık 20 m) açılır
function spots(list) {
  const seen = {};
  return list.map(l => {
    const key = l.tam ? l.ll.map(n => n.toFixed(4)).join() : l.mahalle, far = l.tam ? 0.0002 : 0.0022;
    let k = seen[key] ?? -1, y, x;
    do { k++; y = far * Math.sqrt(k) * Math.sin(k * 2.4); x = far * 1.32 * Math.sqrt(k) * Math.cos(k * 2.4); } while (y > 0.003);
    seen[key] = k;
    return l.ll && [l.ll[0] + y, l.ll[1] + x];
  });
}
async function renderMap() {
  if (map && map.getContainer() !== $('#mapview')) { map.remove(); map = null; }
  if (map) { map.invalidateSize(); return apply(); }
  const L = await loadLeaflet();
  if (map || !$('#mapview')) return;
  map = L.map('mapview', { zoomControl: false, zoomAnimationThreshold: 8 });
  pinch(map);
  map.wide = desktop();
  // Leaflet birden çok düzey atlarken yeni karoları ancak geçiş bitince koyar, o arada harita boş görünür.
  // Varılacak düzey ona baştan söylenince karolar geçişle birlikte gelir
  const Tiles = L.TileLayer.extend({
    _update(center) {
      const m = this._map, z = m?._zoom;
      if (m?._animatingZoom) m._zoom = m._animateToZoom;
      try { L.TileLayer.prototype._update.call(this, center); } finally { if (m) m._zoom = z; }
    }
  });
  new Tiles(TILES, { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
  if (desktop()) L.control.zoom({ position: 'topright' }).addTo(map);
  map.on('zoomend', () => { goal = undefined; layout(); });
  // Haritaya dokunmak açık kartı kapatır, kart yoksa listeyi aşağı indirir
  map.on('click', () => { if (!closeCard()) setDrawer('peek'); });
  fitted = undefined;
  apply();
}
// Filtre değişince harita kalan ilanlara yakınlaşır; bölge seçili değilse uzaktaki tek tük ilanlar sayılmaz; telefonda alttaki yarım liste hesaba katılır
const fitKey = () => toUrl({ ...S, sira: 'yeni' });
const seen = () => { const c = map.getCenter(); return [map.getZoom(), c.lat.toFixed(3), c.lng.toFixed(3)].join(); };
let view, kept;
// Bir görünümün karolarını önceden indirir; tarayıcı bırakmasın diye resimler elde tutulur
function tiles(center, z) {
  const size = map.getSize(), at = map.project(center, z).subtract(size.divideBy(2)), end = at.add(size), max = 2 ** z;
  kept = [];
  for (let x = Math.floor(at.x / 256); x <= end.x / 256; x++) for (let y = Math.max(0, Math.floor(at.y / 256)); y <= end.y / 256 && y < max; y++)
    kept.push(Object.assign(new Image(), { src: TILES.replace('{z}', z).replace('{x}', ((x % max) + max) % max).replace('{y}', y) }));
  return Promise.all(kept.map(i => i.decode().catch(() => {})));
}
// Harita birazdan yola çıkacaksa true döner; o zaman iğneleri de kendisi yeniler
function fitView() {
  fitted = fitKey();
  // Uygun ilan yoksa harita boş kalmaz: seçili bölge, o da yoksa bütün ilanların çevresi görünür
  const found = results(), all = found.length ? found : D.list.filter(l => !S.bolge.length || S.bolge.includes(l.bolge)), near = all.filter(l => l.bolge && l.bolge !== 'yalova' && l.bolge !== 'basiskele');
  const list = !S.bolge.length && near.length ? near : all;
  const at = spots(list).filter(Boolean);
  if (!at.length) return;
  const box = L.latLngBounds(at).pad(0.05);
  const { center, zoom } = map._getBoundsCenterZoom(box, { paddingTopLeft: [40, covered().over + 40], paddingBottomRight: [40, desktop() ? 40 : map.getSize().y - 62 - $('#drawer').offsetTop + stops().half + 16], maxZoom: FIT });
  if (!map._loaded) { map.setView(center, zoom); view = seen(); return; }
  // Harita yeni yerine kayarak gider: birden atlarsa Leaflet bütün karoları siler, yenileri gelene kadar harita boş kalır.
  // Yeni yerin karoları önce indirilir (en çok 0,6 sn beklenir), o arada eski görünüm durur
  const key = fitted;
  const go = () => {
    if (fitted !== key) return;
    // O arada başka sayfaya geçildiyse dönüşte yeniden hesaplanır
    if (map?.getContainer() !== $('#mapview')) { fitted = undefined; return; }
    // Yakınlaşma sürerken gelen isteği Leaflet yok sayar; bitince yeniden denenir
    if (map._animatingZoom) return map.once('zoomend', go);
    map.stop();
    goal = zoom === map.getZoom() ? undefined : zoom; // iğneler varılacak yakınlığa göre toplanır
    drawPins(found);
    map._fadeAnimated = false; // karolar elde: solarak gelmez
    map.once('moveend', () => { view = seen(); setTimeout(() => { if (map) map._fadeAnimated = true; }, 100); });
    map.setView(center, zoom, { animate: true, duration: reduced() ? .01 : .25 });
  };
  Promise.race([tiles(center, zoom), new Promise(ok => setTimeout(ok, 600))]).then(go);
  return true;
}
// Haritanın üstünü filtre satırı, altını açık kart ya da telefonda liste kapatır; iğneler arada görünen kısmın ortasına gelir
function covered() {
  const el = map.getContainer();
  // Telefonda harita ekranın 62px üstünden başlar; ölçmek yerine bilinir, sayfa kayarken ölçü şaşabilir
  const box = desktop() ? el.getBoundingClientRect() : { top: -62, bottom: el.offsetHeight - 62 };
  // Kart ya da liste yoldaysa varacağı yer sayılır
  const low = desktop() ? Infinity : picked ? $('#mfloat').getBoundingClientRect().bottom - $('#mrail').offsetHeight : $('#map').getBoundingClientRect().top + $('#drawer').offsetTop;
  return { over: Math.max(0, (desktop() ? $('.mbar').getBoundingClientRect().bottom : 104) - box.top), under: Math.max(0, box.bottom - low) };
}
function centre(at, z = map.getZoom()) {
  const { over, under } = covered();
  return map.unproject(map.project(at, z).add([0, (under - over) / 2]), z);
}
let goal; // yolda olan yakınlaşmanın varacağı düzey: yarıda yeni karta geçilirse harita arada kalmaz
function show(m, z = goal ?? map.getZoom()) {
  const to = centre(m.getLatLng(), z), far = map.project(to).distanceTo(map.project(map.getCenter()));
  // Çok uzaktaki ilana kayarak değil doğrudan gidilir
  const how = { animate: smooth() === 'smooth' && far < 1500, duration: .4 };
  if (z === map.getZoom()) map.panTo(to, how);
  else { goal = z; map.flyTo(to, z, { ...how, duration: .6 }); }
}
// Uzaktan bakınca yakın ilanlar tek iğnede toplanır, yakınlaşınca fiyatlar görünür
function drawPins(list) {
  for (const m of [...Object.values(pins), ...Object.values(groups)]) m.remove();
  pins = {}; groups = {};
  const short = new Intl.NumberFormat(T.lang === 'ar' ? 'ar-u-nu-latn' : T.lang, { notation: 'compact', maximumFractionDigits: 2 });
  const at = spots(list);
  list.forEach((l, i) => {
    if (!at[i]) return;
    pins[l.id] = L.marker(at[i], { icon: icon(l.durum, short.format(l.fiyat)), title: l.title, riseOnHover: true }).on('click', () => pick(l.id, true));
  });
  layout();
}
const icon = (cls, text) => L.divIcon({ className: 'pin-box', html: `<span class="pin ${cls}">${text}</span>`, iconSize: null });
// O yakınlıkta iğneleri üst üste binen ilanlar tek iğnede toplanır: [ilanlar, yer]. En yakında hepsi ayrıdır
function clusters(z) {
  if (z >= ALONE) return [];
  const all = Object.entries(pins).map(([id, m]) => ({ ids: [byId[id].id], p: map.project(m.getLatLng(), z) }));
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j], n = a.ids.length, k = b.ids.length;
    if (Math.abs(a.p.x - b.p.x) > 60 || Math.abs(a.p.y - b.p.y) > 30) continue;
    all.splice(j, 1);
    all[i] = { ids: [...a.ids, ...b.ids], p: a.p.multiplyBy(n).add(b.p.multiplyBy(k)).divideBy(n + k) };
    i = -1; break; // yeni yeri başkasına değiyor olabilir
  }
  return all.filter(c => c.ids.length > 1);
}
function layout() {
  // Harita yoldaysa varacağı yakınlığa göre toplanır; iğneler varınca bir daha değişmez
  const z = goal ?? map.getZoom(), now = clusters(z), keys = now.map(c => c.ids.join());
  for (const k in groups) if (!keys.includes(k)) { groups[k].remove(); delete groups[k]; }
  now.forEach(({ ids, p }, i) => {
    if (groups[keys[i]]) return void groups[keys[i]].setLatLng(map.unproject(p, z));
    const names = [...new Set(ids.map(id => byId[id].mahalle))];
    const g = groups[keys[i]] = L.marker(map.unproject(p, z), { icon: icon('group', `${num(ids.length)} ${noun(T.n, T.lang, ids.length)}`), title: names.join(', '), riseOnHover: true }).on('click', () => {
      closeCard();
      const { over, under } = covered(), bounds = L.latLngBounds(ids.map(id => pins[id].getLatLng()));
      const fit = map.getBoundsZoom(bounds.pad(0.3), false, L.point(0, over + under));
      // Bir dokunuş kalabalığı gerçekten böler: içinden yarısından büyük bir küme çıktıkça daha yakına, kalabalığın ortasına gidilir
      let z = clamp(fit, map.getZoom() + 1, ALONE), to = bounds.getCenter();
      for (let c; z < ALONE && (c = clusters(z).find(c => c.ids.length > ids.length / 2 && c.ids.every(id => ids.includes(id)))); z++) to = map.unproject(c.p, z);
      map.flyTo(centre(to, z), z, { animate: smooth() === 'smooth', duration: .5 }); // süre verilmezse Leaflet uzaklığa göre 1-3 saniye seçer
    });
    g.ids = ids;
    g.addTo(map);
  });
  const grouped = new Set(now.flatMap(c => c.ids));
  for (const [id, m] of Object.entries(pins)) grouped.has(id) || grouped.has(+id) ? m.remove() : m.addTo(map);
  // Uzaklaşınca iğnesi toplu iğneye karışan kart kapanır
  if (picked && pop && !map.hasLayer(pins[picked] ?? pop)) closeCard();
  if (picked) mark(picked);
}
// Seçilen ilanın iğnesi, ya da toplandığı iğne, öne çıkar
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
// Listede kaydırılmış kartın kopyası ilk fotoğraftan başlar; noktaları ve okları da oradan başlasın
const resync = box => $$('.shots', box).forEach(s => s.dispatchEvent(new Event('scroll')));
// Haritadaki kartlar boş dizilir, yaklaşan dolar: hepsini birden kurmak haritayı yarım saniye donduruyordu
const slide = id => { const s = document.createElement('div'); s.className = 'mslide'; s.dataset.id = id; return s; };
function fill(s) {
  if (s.firstChild) return;
  s.innerHTML = $(`#mlist .card[data-id="${s.dataset.id}"]`).innerHTML;
  // Fotoğraf kart yoldayken iner ve belirir, sonradan birden çıkmaz
  const img = $('img', s);
  img.loading = 'eager';
  if (!img.complete) {
    img.style.opacity = 0;
    img.decode().catch(() => {}).then(() => { img.style.opacity = ''; img.animate({ opacity: [0, 1] }, 200); });
  }
  ready([s]);
  resync(s);
}
const near = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { near.unobserve(e.target); fill(e.target); } }, { root: $('#mrail'), rootMargin: '0px 500px' });
function pick(id, fromPin) {
  // Seçili iğneye yeniden dokunmak kartı kapatır
  if (fromPin && id === picked) return closeCard();
  // Harita yeni seçime göre yenilenmeden eski bir iğneye dokunulduysa
  if (fromPin && !results().some(l => l.id === id)) return;
  picked = id;
  // Kart kaydırılınca ilanın kendi yeri görünür: toplu iğnenin içindeyse oraya yakınlaşılır, fiyatı hemen ortaya çıkar
  if (!fromPin && pins[id]) {
    let z = goal ?? map.getZoom();
    if (!map.hasLayer(pins[id])) for (z = Math.max(z, FIT); clusters(z).some(c => c.ids.includes(id)); z++);
    return show((pins[id].addTo(map), mark(id)), z);
  }
  const m = mark(id);
  if (!fromPin) return;
  if (desktop()) return popup(id, m);
  const rail = $('#mrail'), ids = $$('#mlist .card:not([hidden])').map(c => c.dataset.id);
  // Kapanırken yeniden açılan kart yerinde durur; o arada filtre değiştiyse baştan dizilir
  if (ids.join() !== [...rail.children].map(s => s.dataset.id).join()) rail.replaceChildren(...ids.map(slide));
  const c = $(`.mslide[data-id="${id}"]`, rail);
  for (const s of [c, c.previousSibling, c.nextSibling]) if (s) fill(s);
  $('#mfloat').hidden = false;
  for (const s of rail.children) near.observe(s);
  rail.scrollTo({ left: c.offsetLeft - (rail.clientWidth - c.offsetWidth) / 2, behavior: 'instant' });
  // Dokunulan iğne açılan kartın altında kalıyorsa yukarı alınır
  const y = m && map.latLngToContainerPoint(m.getLatLng()).y, { over, under } = covered();
  if (m && (y < over + 40 || y > map.getSize().y - under - 8)) show(m);
  // Kart önce ekranın altında çizilir, sonra yola çıkar; aynı karede olunca hareketin başı görünmez
  requestAnimationFrame(() => requestAnimationFrame(() => { if (picked && $('#map')) swap(true); }));
}
// Telefonda kart ile liste yer değiştirir: liste aşağı inerken kart onun ardından çıkar, kapanınca tersi olur (site.css, .carded).
// Yarıda vazgeçilirse ikisi de olduğu yerden döner. Sayfa kaymaz: kapanınca liste bırakıldığı yere gelir
let base = 0; // kart açıkken sayfanın durduğu yer
function swap(on) {
  const list = $('#drawer');
  if (on) list.style.setProperty('--up', Math.max(0, (base = scrollY) - REST) + 'px');
  list.inert = on;
  $('#map').classList.toggle('carded', on);
}
// Masaüstünde tek kart iğnenin üstünde açılır; haritaya, iğnesine ya da Esc'ye basınca kapanır
let pop = null;
function popup(id, m) {
  const c = $(`#mlist .card[data-id="${id}"]`), s = slide(id);
  pop = null;
  fill(s); // harita, kartın sığması için ne kadar kayacağını dolu boyundan bulur
  const p = L.popup({ closeButton: false, closeOnClick: false, className: 'mpop', minWidth: 290, maxWidth: 290, offset: [0, -22], autoPanPadding: [16, 16] })
    .setLatLng(m.getLatLng()).setContent(s).openOn(map);
  resync(s);
  picked = id;
  mark(id);
  pop = p;
  p.on('remove', () => { if (pop === p) { pop = null; picked = null; mark(null); } });
  c.scrollIntoView({ block: 'nearest', behavior: smooth() });
}
function closeCard() {
  if (pop) { pop.remove(); return true; }
  if (!picked || !$('#map')) return false;
  const f = $('#mfloat');
  picked = null;
  mark(null);
  swap(false);
  Promise.allSettled(f.firstElementChild.getAnimations().map(a => a.finished)).then(() => {
    if (picked) return; // yarıda yeniden açıldı
    f.hidden = true;
    near.disconnect();
    $('.mrail', f).replaceChildren();
  });
  return true;
}

// Telefonda liste sayfayla birlikte haritanın üstüne çıkar; nerede bırakılırsa orada durur.
// peek: harita açık, yalnız ilan sayısı görünür; half: yarı yarıya; full: liste filtrelerin altında
// Listenin en aşağıda durduğu yer; üstündeki pay haritayı saatin arkasında gösterir (site.css)
const REST = 200;
function stops() {
  const full = Math.max(REST, $('#drawer').offsetTop - 112);
  return { peek: REST, half: Math.round((REST + full) / 2), full };
}
// Liste kısalmadan önce başına dönülür; yoksa sayfanın dibinden aşağıda kalınır
function toStart() {
  if (!desktop() && scrollY > stops().full) scrollTo({ top: stops().full, behavior: 'instant' });
}
function setDrawer(state, behavior = smooth()) {
  if (desktop()) return;
  sliding();
  scrollTo({ top: stops()[state], behavior });
}
function drawer() {
  $('#dhead').addEventListener('click', () => {
    const { half, full } = stops();
    setDrawer(scrollY < half - 8 || scrollY > full - 8 ? 'half' : 'full');
  });
  $('#tomap').addEventListener('click', () => setDrawer('peek'));
  slid();
  // Kaydırılmış yerinde yenilenen sayfada logo ve filtreler oynamadan toplu gelir
  if ($('.mbar.mini')) for (const a of document.getAnimations()) if (a.transitionProperty) a.finish();
}
function slid() {
  if (!$('#map') || desktop() || landing) return;
  $('#tomap').classList.toggle('on', scrollY > stops().full + 40);
  $('#dhead').setAttribute('aria-expanded', scrollY > REST + 8);
  // Kart açıkken yukarı itmek listeyi geri getirir
  base = Math.min(base, scrollY);
  if ($('#map.carded') && scrollY > base + 24) closeCard();
  // Listenin yarım açık durduğu yer sayfanın başıdır; ayrılınca satır toplanır, ancak oraya dönülünce açılır
  const mini = $('.mbar').classList.contains('mini');
  if (mini !== scrollY > stops().half + (mini ? 8 : 32)) fold(!mini);
}
// Filtre ve sıralama düğmeleri logonun hizasına, üstün ortasına çıkar; hızlı filtreler onlara doğru küçülüp solar
const root = document.documentElement;
function fold(on) {
  const bar = $('.mbar'), pair = [$('#fbtn'), $('#sbtn')];
  if (on) {
    // Yoldaki düğme değil durduğu yer ölçülür; yarıda geri dönülürse de ortaya oturur
    const m = $('.mnu summary').getBoundingClientRect(), row = bar.getBoundingClientRect(), gap = 6;
    let x = (innerWidth - pair[0].offsetWidth - gap - pair[1].offsetWidth) / 2;
    for (const el of document.dir === 'rtl' ? pair.toReversed() : pair) {
      el.style.setProperty('--dx', x - row.left + bar.scrollLeft - el.offsetLeft + 'px');
      el.style.setProperty('--dy', m.top + m.height / 2 - row.top - el.offsetTop - el.offsetHeight / 2 + 'px');
      x += el.offsetWidth + gap;
    }
    // Ekranda görünen ötekiler ikisinin ortasına doğru toplanır; satırın ekrandan taşanları yerinde kalır, yoksa açılırken önden geçerlerdi
    for (const el of bar.children) if (!pair.includes(el)) {
      const mid = row.left - bar.scrollLeft + el.offsetLeft + el.offsetWidth / 2, near = mid > 0 && mid < innerWidth;
      el.style.setProperty('--dx', near ? innerWidth / 2 - mid + 'px' : '0px');
      el.style.setProperty('--dy', near ? pair[0].style.getPropertyValue('--dy') : '0px');
    }
  }
  bar.classList.toggle('mini', on);
  root.classList.toggle('away', on); // logo da aynı anda toplanır
  for (const el of bar.children) if (!pair.includes(el)) el.inert = on;
}
addEventListener('scroll', slid, { passive: true });
// Hızla aşağı atılan liste durduğu yeri biraz geçer, sonra yaylanır gibi geri gelir. Parmak ekrandayken karışılmaz; üst tarafta kayma bütünüyle telefonundur
let touching = false, before = 0, moved = 0, idle, rising = false;
// Doğrudan açılan ve daha dokunulmamış sayfa yarım açık durur (List.astro, place)
let touched = false;
for (const t of ['touchstart', 'pointerdown', 'wheel', 'keydown']) addEventListener(t, () => { touched = true; }, { once: true, passive: true, capture: true });
const halfway = () => {
  if (landing || touched || desktop() || !('half' in ($('#map')?.dataset ?? {}))) return false;
  if (scrollY < stops().half - 8) setDrawer('half', 'instant');
  return true;
};
const rest = () => {
  if (halfway()) return;
  if (landing || touching || rising || !$('#map') || desktop() || scrollY >= REST - 1 || $('dialog[open], .mnu[open]')) return;
  rising = true;
  scrollTo({ top: REST, behavior: smooth() });
  setTimeout(() => { rising = false; rest(); }, 600);
};
addEventListener('scroll', () => {
  clearTimeout(idle);
  if (scrollY < before) rest();
  before = scrollY;
  moved = performance.now();
  idle = setTimeout(rest, 120);
}, { passive: true });
addEventListener('touchstart', () => { touching = true; rising = false; }, { passive: true });
for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => { touching = e.touches.length > 0; clearTimeout(idle); idle = setTimeout(rest, 120); }, { passive: true });
// Sayfa doğrudan açılınca Safari baştaki kaydırmayı bazen unutuyor, bazen de haritayı kaydırılmamış gibi eski yerinde çiziyor
// (iğneler ekranın üstünde kalıyor), üst tülü de: yüklenirken kaydırılırsa gölge kayboluyordu. İlk karelerde ve yükleme bitince düzeltilir;
// dokunulduysa liste oynatılmaz, kayma sürüyorsa durması beklenir
const pin = () => { touching || performance.now() - moved < 150 ? setTimeout(pin, 150) : repin(); };
const opened = () => [400, 1500].forEach(ms => setTimeout(() => {
  if (desktop()) return;
  if ($('#map')) halfway();
  pin();
}, ms));
if (!desktop()) requestAnimationFrame(() => requestAnimationFrame(repin));
document.readyState === 'complete' ? opened() : addEventListener('load', opened, { once: true });

// Menü kendi düğmesinin altında açılır, sayfa kayınca da onunla gider
function place(p) {
  const r = $(`[popovertarget="${p.id}"]`).getBoundingClientRect(), end = (p.id === 'p-sira') !== (document.dir === 'rtl');
  p.style.top = r.bottom + 8 + 'px';
  p.style.left = end ? 'auto' : r.left + 'px';
  p.style.right = end ? document.documentElement.clientWidth - r.right + 'px' : 'auto';
}
// Alttaki kart telefonun, iğne üstündeki kart masaüstünün işidir; ekran ötekine geçince (telefon yan dönünce) açık olan kapanır
const fits = () => { if (desktop() ? $('#map.carded') : pop) closeCard(); };
matchMedia('(min-width: 900px)').addEventListener('change', fits);
const follow = () => { const p = $('.pop:popover-open'); if (p) desktop() ? place(p) : p.hidePopover(); };
addEventListener('scroll', follow, { passive: true });
addEventListener('resize', follow);
// Pencere boyu değişince iğneler kenarda kalmasın; haritayı elle oynatanın görünümü bozulmaz
let sizing;
addEventListener('resize', () => {
  if (!desktop() && $('.mbar.mini')) fold(true);
  clearTimeout(sizing);
  sizing = setTimeout(() => { if (map && $('#mapview') === map.getContainer() && desktop() && view === seen()) fitView(); }, 200);
});

function load(doc = document) {
  D = JSON.parse($('#data', doc).textContent);
  byId = Object.fromEntries(D.list.map(l => [l.id, l]));
}
onPage(() => {
  if (!$('#map')) return;
  load();
  S = readUrl();
  drawer();
  // Kartlar kaydırılıp durunca ortadaki ilanın iğnesi seçilir
  let wait;
  $('#mrail').addEventListener('scroll', e => {
    clearTimeout(wait);
    wait = setTimeout(() => {
      if (!e.target.children.length || !$('#map')) return; // o arada ilan açılmış olabilir
      const rail = e.target, mid = rail.scrollLeft + rail.clientWidth / 2;
      const c = [...rail.children].reduce((x, y) => Math.abs(y.offsetLeft + y.offsetWidth / 2 - mid) < Math.abs(x.offsetLeft + x.offsetWidth / 2 - mid) ? y : x);
      if (picked && c.dataset.id !== picked) pick(c.dataset.id);
    }, 120);
  }, { passive: true });
  // Masaüstünde listedeki karta gelince iğnesi belirginleşir
  $('#mlist').addEventListener('mouseover', e => {
    if (!desktop()) return; // telefonda dokunuş da bu olayı yollar
    const id = e.target.closest('.card')?.dataset.id;
    for (const [k, m] of Object.entries(pins)) m.getElement()?.firstChild.classList.toggle('hover', k === id);
    for (const g of Object.values(groups)) g.getElement()?.firstChild.classList.toggle('hover', g.ids.includes(id));
  });
  $('#fform').addEventListener('input', onFilter);
  const df = $('#dform');
  df.addEventListener('input', onFilter);
  df.addEventListener('submit', e => { e.preventDefault(); clearTimeout(typing); commit(); });
  // Fiyat kutuları filtre satırındadır, forma form="dform" ile bağlıdır
  $('#cost').addEventListener('input', onFilter);
  $('#cost').addEventListener('focusout', () => setTimeout(() => { if (df.isConnected) fillInputs(df); }));
  for (const p of $$('.pop')) p.addEventListener('beforetoggle', e => { if (e.newState === 'open') place(p); });
  let applied = false;
  $('#fform').addEventListener('submit', e => { e.preventDefault(); applied = true; closeSheet($('#filters')); });
  $('#filters').addEventListener('close', () => { if (applied) commit(); else S = readUrl(); applied = false; });
  $('#sbtn select').addEventListener('change', e => { S.sira = e.target.value; commit(); }); // telefonun kendi menüsü açılır
  apply();
  requestAnimationFrame(renderMap);
});

// Üstünde açılan ilandan dönülünce: logo satırla aynı durumda olur, o arada ekran döndüyse harita da yeni boyunu alır
onReturn(() => {
  if (!$('#map')) return;
  if (!desktop()) root.classList.toggle('away', $('.mbar').classList.contains('mini'));
  fits();
  slid();
  map ? map.invalidateSize(false) : renderMap();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#map')) closeCard(); });
document.addEventListener('click', e => {
  const on = s => e.target.closest(s);
  if (!$('#map')) return;
  if (on('[data-mclose]')) return closeCard();
  if (on('[data-chip]')) return toggleChip(on('[data-chip]'));
  if (on('#fbtn')) { fillForm(); return openSheet($('#filters')); }
  if (on('[data-reset]')) {
    Object.assign(S, { bolge: [], tur: [], oda: [], min: 0, max: 0 });
    return $('#filters').open ? fillForm() : commit();
  }
});
