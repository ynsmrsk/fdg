import { navigate } from 'astro:transitions/client';
import { readFilters, filtered, arrange, noun } from './filter.js';
import { $, $$, clamp, desktop, smooth, onPage, repin, ready, T, openSheet, closeSheet, settled } from './ui.js';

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
  toStart();
  apply();
  if (!desktop()) repin();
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
  // Uygun ilan yoksa "göster" düğmesinin yerini haber isteme alır
  $('#fgo').hidden = !n;
  $('#fnone').hidden = $('#fwant').hidden = n > 0;
  $('#fgo').textContent = T.show.replace('{n}', num(n)).replace('{w}', noun(T.n, T.lang, n));
  paintWant();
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
let leaflet, map, pins = {}, groups = {}, places = {}, picked = null, fitted;
const GROUP_UNTIL = 15;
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
// Aynı mahalledeki ilanlar iğnede biraz açılır. Mahallelerin kuzeyi denizdir: oraya düşen yer atlanır, iğneler güneye yayılır
function spots(list) {
  const seen = {};
  return list.map(l => {
    let k = seen[l.mahalle] ?? -1, y, x;
    do { k++; y = 0.0022 * Math.sqrt(k) * Math.sin(k * 2.4); x = 0.0029 * Math.sqrt(k) * Math.cos(k * 2.4); } while (y > 0.003);
    seen[l.mahalle] = k;
    return l.ll && [l.ll[0] + y, l.ll[1] + x];
  });
}
const topH = () => $('#map').style.setProperty('--top-h', $('.top').offsetHeight + (desktop() ? 0 : 8) + 'px');
async function renderMap() {
  topH();
  if (map && map.getContainer() !== $('#mapview')) { map.remove(); map = null; }
  if (map) { map.invalidateSize(); return apply(); }
  const L = await loadLeaflet();
  if (map || !$('#mapview')) return;
  map = L.map('mapview', { zoomControl: false });
  pinch(map);
  map.wide = desktop();
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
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
let view;
function fitView() {
  fitted = fitKey();
  // Uygun ilan yoksa harita boş kalmaz: seçili bölge, o da yoksa bütün ilanların çevresi görünür
  const found = results(), all = found.length ? found : D.list.filter(l => !S.bolge.length || S.bolge.includes(l.bolge)), near = all.filter(l => l.bolge && l.bolge !== 'yalova' && l.bolge !== 'basiskele');
  const list = !S.bolge.length && near.length ? near : all;
  const at = spots(list).filter(Boolean);
  if (!at.length) return;
  const box = L.latLngBounds(at).pad(0.05);
  map.fitBounds(box, { paddingTopLeft: [40, covered().over + 40], paddingBottomRight: [40, desktop() ? 40 : map.getSize().y - 62 - $('#drawer').offsetTop + stops().half + 16], maxZoom: GROUP_UNTIL, animate: false });
  // Tek mahallelik bölgede fiyatlar görünsün
  if (S.bolge.length && map.getZoom() < GROUP_UNTIL && new Set(list.map(l => l.mahalle)).size === 1)
    map.setZoomAround(map.latLngToContainerPoint(box.getCenter()), GROUP_UNTIL, { animate: false });
  view = seen();
}
// Haritanın üstünü filtre satırı, altını açık kart ya da telefonda liste kapatır; iğneler arada görünen kısmın ortasına gelir
function covered() {
  const el = map.getContainer(), card = $('#mfloat');
  // Telefonda harita ekranın 62px üstünden başlar; ölçmek yerine bilinir, sayfa kayarken ölçü şaşabilir
  const box = desktop() ? el.getBoundingClientRect() : { top: -62, bottom: el.offsetHeight - 62 };
  const low = !card.hidden ? $('#mrail') : desktop() ? null : $('#drawer');
  return { over: Math.max(0, (desktop() ? $('.mbar').getBoundingClientRect().bottom : 104) - box.top), under: low ? Math.max(0, box.bottom - low.getBoundingClientRect().top) : 0 };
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
// Uzaktan bakınca aynı mahalledeki ilanlar tek iğnede toplanır, yakınlaşınca fiyatlar görünür
function drawPins(list) {
  for (const m of [...Object.values(pins), ...Object.values(groups)]) m.remove();
  pins = {}; groups = {};
  const short = new Intl.NumberFormat(T.lang === 'ar' ? 'ar-u-nu-latn' : T.lang, { notation: 'compact', maximumFractionDigits: 2 });
  const at = spots(list);
  places = {};
  list.forEach((l, i) => {
    if (!at[i]) return;
    (places[l.mahalle] ||= []).push(l.id);
    pins[l.id] = L.marker(at[i], { icon: icon(l.durum, short.format(l.fiyat)), title: l.title, riseOnHover: true }).on('click', () => pick(l.id, true));
  });
  layout();
}
const icon = (cls, text) => L.divIcon({ className: 'pin-box', html: `<span class="pin ${cls}">${text}</span>`, iconSize: null });
// Uzaktan bakınca aynı mahalledekiler, iğneleri üst üste binen komşu mahalleler de, tek iğnede toplanır: [ilanlar, yer]
function clusters() {
  const all = Object.values(places).map(ids => ({ ids, p: map.project(ids.length > 1 ? byId[ids[0]].ll : pins[ids[0]].getLatLng()) }));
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
  const now = map.getZoom() < GROUP_UNTIL ? clusters() : [], keys = now.map(c => c.ids.join());
  for (const k in groups) if (!keys.includes(k)) { groups[k].remove(); delete groups[k]; }
  now.forEach(({ ids, p }, i) => {
    if (groups[keys[i]]) return void groups[keys[i]].setLatLng(map.unproject(p));
    const names = [...new Set(ids.map(id => byId[id].mahalle))];
    const g = groups[keys[i]] = L.marker(map.unproject(p), { icon: icon('group', `${num(ids.length)} ${noun(T.n, T.lang, ids.length)}`), title: names.join(', '), riseOnHover: true }).on('click', () => {
      closeCard();
      const { over, under } = covered(), bounds = L.latLngBounds(ids.map(id => pins[id].getLatLng()));
      const fit = map.getBoundsZoom(bounds.pad(0.3), false, L.point(0, over + under));
      const z = clamp(fit, names.length > 1 ? map.getZoom() + 1 : GROUP_UNTIL, GROUP_UNTIL + 1);
      map.flyTo(centre(bounds.getCenter(), z), z, { animate: smooth() === 'smooth', duration: .5 }); // süre verilmezse Leaflet uzaklığa göre 1-3 saniye seçer
    });
    g.ids = ids;
    g.addTo(map);
  });
  const grouped = new Set(now.flatMap(c => c.ids));
  for (const [id, m] of Object.entries(pins)) grouped.has(id) || grouped.has(+id) ? m.remove() : m.addTo(map);
  // Uzaklaşınca iğnesi mahalle iğnesine karışan kart kapanır
  if (picked && pop && !map.hasLayer(pins[picked] ?? pop)) closeCard();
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
// Listede kaydırılmış kartın kopyası ilk fotoğraftan başlar; noktaları ve okları da oradan başlasın
const resync = box => $$('.shots', box).forEach(s => s.dispatchEvent(new Event('scroll')));
function pick(id, fromPin) {
  // Seçili iğneye yeniden dokunmak kartı kapatır
  if (fromPin && id === picked) return closeCard();
  picked = id;
  // Kart kaydırılınca ilanın kendi yeri görünür: mahalle iğnesinin içindeyse oraya yakınlaşılır, fiyatı hemen ortaya çıkar
  if (!fromPin && pins[id]) {
    const inside = !map.hasLayer(pins[id]);
    return show((pins[id].addTo(map), mark(id)), inside ? Math.max(goal ?? map.getZoom(), GROUP_UNTIL) : undefined);
  }
  const m = mark(id);
  if (!fromPin) return;
  if (desktop()) return popup(id, m);
  const rail = $('#mrail');
  if (!rail.children.length) rail.replaceChildren(...$$('#mlist .card:not([hidden])').map(c => {
    const s = Object.assign(document.createElement('div'), { className: 'mslide' });
    s.dataset.id = c.dataset.id;
    s.innerHTML = c.innerHTML;
    return s;
  }));
  $('#mfloat').hidden = false;
  ready($$('.mslide', rail));
  resync(rail);
  const c = $(`.mslide[data-id="${id}"]`, rail);
  rail.scrollTo({ left: c.offsetLeft - (rail.clientWidth - c.offsetWidth) / 2, behavior: 'instant' });
  // Dokunulan iğne açılan kartın altında kalıyorsa yukarı alınır
  const y = m && map.latLngToContainerPoint(m.getLatLng()).y, { over, under } = covered();
  if (m && (y < over + 40 || y > map.getSize().y - under - 8)) show(m);
  setDrawer('peek');
}
// Masaüstünde tek kart iğnenin üstünde açılır; haritaya, iğnesine ya da Esc'ye basınca kapanır
let pop = null;
function popup(id, m) {
  const c = $(`#mlist .card[data-id="${id}"]`), s = Object.assign(document.createElement('div'), { className: 'mslide' });
  s.dataset.id = id;
  s.innerHTML = c.innerHTML;
  pop = null;
  const p = L.popup({ closeButton: false, closeOnClick: false, className: 'mpop', minWidth: 290, maxWidth: 290, offset: [0, -22], autoPanPadding: [16, 16] })
    .setLatLng(m.getLatLng()).setContent(s).openOn(map);
  ready([s]);
  resync(s);
  picked = id;
  mark(id);
  pop = p;
  p.on('remove', () => { if (pop === p) { pop = null; picked = null; mark(null); } });
  c.scrollIntoView({ block: 'nearest', behavior: smooth() });
}
function closeCard() {
  if (pop) { pop.remove(); return true; }
  const f = $('#mfloat');
  if (!f || f.hidden) return false;
  f.hidden = true;
  $('#mrail').replaceChildren();
  picked = null;
  mark(null);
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
  if (!desktop()) scrollTo({ top: stops()[state], behavior });
}
function drawer() {
  $('#dhead').addEventListener('click', () => {
    const { half, full } = stops();
    setDrawer(scrollY < half - 8 || scrollY > full - 8 ? 'half' : 'full');
  });
  $('#tomap').addEventListener('click', () => setDrawer('peek'));
  turn = scrollY;
  slid();
}
function slid() {
  if (!$('#map') || desktop()) return;
  $('#tomap').classList.toggle('on', scrollY > stops().full + 40);
  $('#dhead').setAttribute('aria-expanded', scrollY > REST + 8);
  // Kart açıkken yukarı itmek listeyi geri getirir
  if (scrollY > last && scrollY > REST + 24 && !$('#mfloat').hidden) closeCard();
  last = scrollY;
  // Dipte esneyip geri gelmek yukarı kaydırma sayılmaz
  const y = Math.min(scrollY, root.scrollHeight - innerHeight), bar = $('.mbar'), mini = bar.classList.contains('mini');
  if (y <= stops().half + 24) { turn = y; return mini && fold(false); }
  turn = mini ? Math.max(turn, y) : Math.min(turn, y);
  if (!mini && y - turn > 12) fold(true);
  else if (mini && turn - y > 40) fold(false);
}
// Filtre satırı menünün yanında "Filtrele" düğmesine toplanır; satırın başında logo durur. Simge kullanılmaz: menü simgesine çok benziyordu
const root = document.documentElement, rtl = () => document.dir === 'rtl' ? -1 : 1;
let turn = 0, last = 0;
function fold(on) {
  const bar = $('.mbar'), box = el => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  if (on) {
    const [m, y] = box($('.mnu summary')), f = $('#fbtn'), text = document.createRange();
    text.selectNodeContents($('.hide-s', f));
    const w = Math.ceil(text.getBoundingClientRect().width) + 28, now = f.offsetWidth;
    // Düğmenin menüye bakan kenarı menü çizgilerinden 24px uzakta kalır
    const x = m - (35 + w / 2) * rtl();
    f.style.setProperty('--w', w + 'px');
    for (const el of bar.children) {
      const [a, b] = box(el);
      // Düğme uzarken satırın başındaki kenarı yerinde kalır, ortası kayar
      el.style.setProperty('--dx', x - a - (el === f ? (w - now) / 2 * rtl() : 0) + 'px');
      el.style.setProperty('--dy', y - b + 'px');
    }
  }
  bar.classList.toggle('mini', on);
  root.classList.toggle('away', on); // logo da aynı anda toplanır
  for (const el of bar.children) if (el.id !== 'fbtn') el.inert = on;
  turn = scrollY;
}
addEventListener('scroll', slid, { passive: true });
// Hızla aşağı atılan liste durduğu yeri biraz geçer, sonra yaylanır gibi geri gelir. Parmak ekrandayken karışılmaz; üst tarafta kayma bütünüyle telefonundur
let touching = false, before = 0, idle, rising = false;
// Doğrudan açılan ve daha dokunulmamış sayfa yarım açık durur (List.astro, place)
let touched = false;
for (const t of ['touchstart', 'pointerdown', 'wheel', 'keydown']) addEventListener(t, () => { touched = true; }, { once: true, passive: true, capture: true });
const halfway = () => {
  if (touched || desktop() || !('half' in ($('#map')?.dataset ?? {}))) return false;
  if (scrollY < stops().half - 8) setDrawer('half', 'instant');
  return true;
};
const rest = () => {
  if (halfway()) return;
  if (touching || rising || !$('#map') || desktop() || scrollY >= REST - 1 || $('dialog[open], .mnu[open]')) return;
  rising = true;
  scrollTo({ top: REST, behavior: smooth() });
  setTimeout(() => { rising = false; rest(); }, 600);
};
addEventListener('scroll', () => {
  clearTimeout(idle);
  if (scrollY < before) rest();
  before = scrollY;
  idle = setTimeout(rest, 120);
}, { passive: true });
addEventListener('touchstart', () => { touching = true; rising = false; }, { passive: true });
for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => { touching = e.touches.length > 0; clearTimeout(idle); idle = setTimeout(rest, 120); }, { passive: true });
// Filtre değişince liste durduğu yerde kalır, uzun listede başına döner; başka sayfadan gelince yarım açılır.
// Geri dönüşte yeri Astro kendi geri koyar
let from = null, back = false;
document.addEventListener('astro:before-swap', e => { from = $('#map') ? scrollY : null; back = e.navigationType === 'traverse'; if ($('#map') && !back && e.newDocument.querySelector('#map')) toStart(); });
document.addEventListener('astro:after-swap', () => {
  if (!$('#map') || desktop() || location.hash || back) return;
  const { half, full } = stops();
  scrollTo({ top: from === null ? half : Math.min(from, full), behavior: 'instant' });
  repin();
});

// Sayfa doğrudan açılınca Safari baştaki kaydırmayı bazen unutuyor, bazen de haritayı kaydırılmamış gibi eski yerinde çiziyor
// (iğneler ekranın üstünde kalıyor). Yükleme bitince ikisi de düzeltilir; o arada dokunulduysa liste oynatılmaz
const opened = () => [400, 1500].forEach(ms => setTimeout(() => {
  if (!$('#map') || desktop()) return;
  halfway();
  if (!touching) repin();
}, ms));
document.readyState === 'complete' ? opened() : addEventListener('load', opened, { once: true });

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
// Pencere boyu değişince iğneler kenarda kalmasın; haritayı elle oynatanın görünümü bozulmaz
let sizing;
addEventListener('resize', () => {
  clearTimeout(sizing);
  sizing = setTimeout(() => { if (map && $('#mapview') === map.getContainer() && desktop() && view === seen()) fitView(); }, 200);
});

function load() {
  D = JSON.parse($('#data').textContent);
  byId = Object.fromEntries(D.list.map(l => [l.id, l]));
}
// Yeni sayfa daha çizilmeden kartlar ve filtre satırı yerini alır; sonradan kaymaz
document.addEventListener('astro:after-swap', () => {
  if (!$('#map') || (want && want !== location.pathname + location.search)) return;
  topH();
  // Haritasız bir sayfadan dönülünce eski harita yerine konur; yeniden kurulmaz, bir an boş kalmaz
  const box = map?.getContainer();
  if (box && map.wide === desktop() && box !== $('#mapview')) $('#mapview').replaceWith(box);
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
      if (!e.target.children.length) return;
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
  settled().then(() => requestAnimationFrame(() => { if ($('#map')) renderMap(); }));
});

document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#map')) closeCard(); });
document.addEventListener('click', e => {
  const on = s => e.target.closest(s);
  if (!$('#map')) return;
  if (on('[data-mclose]')) return closeCard();
  if (on('[data-chip]')) return toggleChip(on('[data-chip]'));
  if (on('#fbtn') && $('.mbar').classList.contains('mini')) return fold(false);
  if (on('#fbtn')) { fillForm(); return openSheet($('#filters')); }
  if (on('#sbtn')) { $$('#sform input').forEach(i => { i.checked = i.value === S.sira; }); return openSheet($('#sorts')); }
  if (on('[data-reset]')) {
    Object.assign(S, { bolge: [], tur: [], oda: [], min: 0, max: 0 });
    return $('#filters').open ? fillForm() : commit();
  }
});
