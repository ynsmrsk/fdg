import { $, $$, onLanded } from './dom.js';
import { menu } from './head.js';

export { $, $$ };
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const desktop = () => matchMedia('(min-width: 900px)').matches;
export const smooth = () => reduced() ? 'instant' : 'smooth';
// Sağdan sola dilde yatay kaydırma ters yöndedir
export const rtl = () => document.dir === 'rtl' ? -1 : 1;
export let T = {};
// Modüller sayfa okununca çalışır; DOMContentLoaded'da hepsi hazırdır
export const onPage = fn => document.addEventListener('DOMContentLoaded', fn, { once: true });
// Geri dönülünce tarayıcı sayfayı bıraktığı gibi gösterir, betikler yeniden çalışmaz; öbür sayfada değişen bilgi burada tazelenir
export const onReturn = fn => addEventListener('pageshow', e => { if (e.persisted) fn(); });

export function store(key, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify(value));
  } catch { return null; }
}

// Yanına düğme konursa ileti daha uzun durur; saved: başında dolu kalp
export function toast(text, { btn, saved } = {}) {
  const t = $('#toast');
  $('span', t).textContent = text;
  $('button', t)?.remove();
  if (btn) t.append(btn);
  t.classList.toggle('saved', !!saved);
  t.classList.add('on');
  clearTimeout(t.timer);
  t.timer = setTimeout(() => t.classList.remove('on'), btn ? 4000 : 1800);
}

/* ---------- Favoriler ---------- */
export const favs = new Set(store('fdg-fav') || []);
export function syncFavs() {
  for (const b of $$('[data-fav]')) { const on = String(favs.has(b.dataset.fav)); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); }
}
onReturn(() => { favs.clear(); for (const id of store('fdg-fav') || []) favs.add(id); syncFavs(); });

/* ---------- Kart fotoğrafları ---------- */
export const shotIndex = el => el ? Math.round(Math.abs(el.scrollLeft) / (el.clientWidth || 1)) : 0;
// Titreşim etiketi fotoğraf sayılmaz; yeri daha açılmamış fotoğraflar sayılır
const shotCount = el => el.children.length - $$(':scope > .hap', el).length + (el.dataset.more?.split(' ').length || 0);
export const goToShot = (el, i, behavior = 'instant') => el?.scrollTo({ left: rtl() * i * el.clientWidth, behavior });

// Airbnb'deki gibi en çok 5 nokta görünür; kenardakiler küçülür, sıra fotoğrafla birlikte kayar
function dots(box, i) {
  const row = $('.dots > div', box);
  if (!row) return;
  const n = row.children.length, from = clamp(i - 2, 0, Math.max(0, n - 5));
  row.style.translate = `${-rtl() * from * 11}px 0`;
  [...row.children].forEach((d, k) => {
    d.classList.toggle('on', k === i);
    d.classList.toggle('small', (k === from && from > 0) || (k === from + 4 && from + 5 < n));
  });
}
// Kartta ilk fotoğraf hazır gelir (Shots.astro). Kart ekrana yaklaşınca ötekilerin boş yerleri açılır, dosyaları sonra iner:
// parmak değdiği an sıraya fotoğraf eklenirse iPhone o ilk kaydırışı yok sayıyor
function fill(shots) {
  const more = shots?.dataset.more?.split(' ');
  if (!more) return;
  delete shots.dataset.more;
  shots.append(...more.map(ad => Object.assign(document.createElement('img'), { alt: '', decoding: 'async', loading: 'lazy' })));
  $$('img', shots).slice(1).forEach((img, k) => { img.dataset.ad = more[k]; });
  if (rtl() < 0) shots.scrollLeft = 0; // sağdan sola dillerde iPhone uzayan sırayı öbür ucunda, boş fotoğrafta bırakıyordu
  const row = $('.dots > div', shots.parentElement);
  while (row && row.children.length <= more.length) row.append(document.createElement('i'));
}
// Boş yerlerin dosyaları istenir: kart ekranda durunca ikincisi, dokununca hepsi
function load(shots, upTo = Infinity) {
  if (!shots) return;
  fill(shots);
  const imgs = $$('img', shots), first = imgs[0], old = first?.getAttribute('src').match(/[0-9a-f]{10}/)?.[0];
  imgs.slice(0, upTo).forEach((img, i) => {
    const { ad } = img.dataset;
    if (!ad) return;
    delete img.dataset.ad;
    for (const k of ['sizes', 'width', 'height']) img.setAttribute(k, first.getAttribute(k));
    img.srcset = first.getAttribute('srcset').replaceAll(old, ad);
    img.src = first.getAttribute('src').replace(old, ad);
    img.alt = first.alt.replace(/\d+$/, i + 1);
  });
}
const nearing = new IntersectionObserver(list => {
  const near = list.filter(e => e.isIntersecting).map(e => e.target);
  near.forEach(c => nearing.unobserve(c));
  near.forEach(c => fill($('.shots', c)));
}, { rootMargin: '100%' });
export const ready = cards => cards.forEach(c => nearing.observe(c));
// Fotoğraf kaydıkça noktalar, sayaç ve oklar güncellenir
function sync(el) {
  const box = el.closest('.gal, .ph') || el.parentElement, i = shotIndex(el);
  const prev = $('.step.prev', box), next = $('.step.next', box);
  if (!next) return; // tek fotoğraf
  if (desktop() && box.classList.contains('gal')) {
    prev.hidden = Math.abs(el.scrollLeft) < 8;
    next.hidden = Math.abs(el.scrollLeft) > el.scrollWidth - el.clientWidth - 8;
    return;
  }
  prev.hidden = i === 0;
  next.hidden = i >= shotCount(el) - 1;
  dots(box, i);
  const count = $('.count', box);
  if (count) count.textContent = `${i + 1} / ${shotCount(el)}`;
}
document.addEventListener('scroll', e => { if (e.target.classList?.contains('shots')) sync(e.target); }, { capture: true, passive: true });

for (const type of ['pointerover', 'touchstart', 'focusin']) document.addEventListener(type, e => {
  const shots = $('.shots', e.target.closest?.('.ph') || document.createElement('i'));
  load(shots);
}, { passive: true });

// Masaüstünde kart fotoğrafları fareyle sürüklenir
{
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const shots = e.pointerType === 'mouse' && !e.button && e.target.closest('.card .shots');
    if (!shots || shots.closest('blossom-carousel') || shotCount(shots) < 2) return;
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
    const { shots, moved, left } = drag, w = shots.clientWidth;
    drag = null;
    // Kısa bir çekiş de bir sonraki fotoğrafa geçirir
    const start = Math.round(Math.abs(left) / w);
    const i = Math.abs(moved) > 40 ? start - rtl() * Math.sign(moved) : shotIndex(shots);
    goToShot(shots, clamp(i, 0, shotCount(shots) - 1), smooth());
    setTimeout(() => { shots.style.scrollSnapType = ''; }, 400);
    // Sürüklemeden sonra gelen tıklama ilanı açmasın
    if (Math.abs(moved) > 6) addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true });
  });
}

// Fareyle üstüne gelinen kartın zemini fotoğrafının ortalama renginden açılır
const tintBox = Object.assign(document.createElement('canvas'), { width: 16, height: 16 }).getContext('2d', { willReadFrequently: true });
document.addEventListener('pointerover', e => {
  const el = e.pointerType === 'mouse' && e.target.closest('.card');
  const img = el && !el.style.getPropertyValue('--tint') && $('img', el);
  if (!img?.naturalWidth) return;
  tintBox.drawImage(img, 0, 0, 16, 16);
  const d = tintBox.getImageData(0, 0, 16, 16).data, sum = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; }
  el.style.setProperty('--tint', `rgb(${sum.map(v => Math.round(v / 256)).join(' ')})`);
});

/* ---------- Alttan açılan paneller ---------- */
let opener, at = 0, stuck = false, slidAt = -1e3, queued;
export const sliding = () => { slidAt = performance.now(); }; // kayma istenince de çağrılır: ilk scroll olayı biraz sonra gelir
addEventListener('scroll', sliding, { passive: true });
/* Sayfa kendi kayıyorsa (haritaya dönerken, liste yukarı çıkarken) panel onun durmasını bekler, en çok 0,6 saniye.
   Safari başlamış kaymayı durdurtmuyor; yolda açılan panel ve perdesi geride, ekranın yarısında kalıyordu */
export function openSheet(d, then, tries = 12) {
  clearTimeout(queued);
  if (!d.isConnected) return;
  if (!d.open && tries && performance.now() - slidAt < 100 && underBar()) return void (queued = setTimeout(openSheet, 50, d, then, tries - 1));
  show(d);
  then?.();
}
function show(d) {
  $$('dialog[open]').forEach(o => o !== d && o.close());
  keep(d);
  if (d.open) return;
  // iPhone Safari'de panel sayfanın içinde, o anki kayma yerinde (--y) açılır ki saatin arkası ve alttaki çubuk saydam kalsın.
  // Tarayıcının üst katmanında (showModal) açılsaydı Safari ikisini de düz renge boyardı
  const under = underBar();
  d.classList.toggle('under', under);
  if (!under) return d.showModal();
  const s = document.createElement('div');
  s.className = 'scrim';
  s.addEventListener('click', () => closeSheet(d));
  d.after(s);
  pin(d);
  stuck = true;
  // Pahalı iş kayma bitince yapılır, panel gecikmeden yola çıkar; o ana dek arkayı perde örter
  setTimeout(() => { if (d.open) behind(true); }, 520);
  // show() odağı kendi verir ve Safari bunun için kaymayan sayfayı da kaydırır; odak burada kaydırmadan verilir
  opener = document.activeElement;
  d.setAttribute('open', '');
  ($('[autofocus]', d) || d).focus({ preventScroll: true });
}
// Panel ve perde sayfanın o anki yerine oturur
function pin(d) {
  at = scrollY;
  for (const x of [d, d.nextElementSibling]) x.style.setProperty('--y', at + 'px');
}
// Sayfa buna rağmen oynarsa panel de onunla gider. Yazı yazılırken değil: orada sayfayı klavye iter, settle geri koyar
for (const type of ['scroll', 'scrollend']) addEventListener(type, () => { const d = stuck && scrollY !== at && $('.under[open]'); if (d) pin(d); }, { passive: true });
const writing = el => el?.matches('.under input:not([type=checkbox], [type=radio])');
document.addEventListener('focusin', e => { if (writing(e.target)) stuck = false; });
// Klavye alanı göstermek için sayfayı yukarı iter, kapanınca Safari yerine koymaz. Yazı yazılmadıysa sayfaya karışılmaz:
// açılan panelin arkasında gereksiz istenen kaydırma, telefonda sayfayı en başa götürüyordu
const settle = () => { if (!stuck && $('.under[open]') && !writing(document.activeElement) && Math.abs(scrollY - at) > 1) scrollTo({ top: at, behavior: reduced() ? 'auto' : 'smooth' }); };
document.addEventListener('focusout', () => setTimeout(settle, 80));
window.visualViewport?.addEventListener('resize', settle);
// Panel açıkken arkadaki sayfaya dokunulmaz, klavyeyle geçilmez
// Liste sayfasında paneller sayfanın içindedir, öbürlerinde yanında (compare.js)
const behind = on => $$($('#map') ? '.top, #map, #dform' : '.page, .foot').forEach(x => { x.inert = on; });
// iPhone Safari 26+ altta yüzen çubukla mı çalışıyor?
// Chrome, Firefox ve Edge'in iPhone sürümleri çubuğun altına çizmez; onlarda panel görünen alanda kalır
function underBar() {
  const ua = navigator.userAgent, v = Number(ua.split('Version/')[1]?.split('.')[0]);
  if (!ua.includes('iPhone') || !ua.includes(' Safari/') || !(v >= 26) || navigator.standalone || innerWidth > innerHeight) return false;
  if (Math.abs((visualViewport?.scale ?? 1) - 1) > .01) return false;
  const p = document.createElement('i');
  p.style.cssText = 'position:absolute;visibility:hidden;height:100lvh';
  document.body.append(p);
  const clock = screen.height - p.offsetHeight - 58; // geriye saatin yüksekliği kalmalı; adres çubuğu üstteyse kalmaz
  p.remove();
  return clock >= 18 && clock <= 72;
}
/* iPhone Safari, sayfa birden kısalınca ya da başka yere atlayınca kaydırmayı izleyen katmanları (üst tül, harita)
   eski yerinde bırakabiliyor: tül ekranın ortasına düşüyor. Canlandırma yeniden kurulunca yerini baştan ölçer */
export function repin() {
  const all = $$('.veil b, .mapview').filter(x => getComputedStyle(x).animationName !== 'none');
  for (const x of all) x.style.animationName = 'none';
  if (all.length) all[0].offsetWidth;
  for (const x of all) x.style.animationName = '';
}
// Geri dönülen sayfada Safari yapışık satırları (logo, filtreler) kaydırılmamış gibi ekranın üstünde bırakıyor; bir piksellik kaydırma yerine oturtur
onLanded(y => {
  const go = top => scrollTo({ top, behavior: 'instant' });
  repin();
  if (!y) return;
  go(y - 1);
  requestAnimationFrame(() => go(y));
});
/* Panel CSS geçişiyle kayar: yarıda kapatılır ya da yeniden açılırsa olduğu yerden döner, parmakla yolda yakalanır.
   speed: parmağın bırakırkenki hızı (px/ms); fırlatılan panel aynı hızla gider */
const yOf = d => new DOMMatrixReadOnly(getComputedStyle(d).transform).m42;
export function closeSheet(d, speed = 0) {
  if (!d.open || d.classList.contains('closing')) return;
  const done = () => {
    const under = d.classList.contains('under');
    stuck = false;
    d.classList.remove('closing');
    if (under) {
      behind(false);
      if (d.nextElementSibling?.matches('.scrim')) d.nextElementSibling.remove();
    }
    d.close();
    if (under) { opener?.focus?.({ preventScroll: true }); scrollTo({ top: at, behavior: 'instant' }); repin(); dispatchEvent(new Event('scroll')); } // yarıda durdurulan liste yerini bulsun (list.js, rest)
  };
  const flung = speed > .4, ms = flung ? clamp((d.offsetHeight - yOf(d)) / speed, 90, 220) : 220;
  d.style.setProperty('--out', `${Math.round(ms)}ms ${flung ? 'ease-out' : 'cubic-bezier(.4, 0, .8, .4)'}`);
  d.classList.add('closing');
  d.style.transform = d.style.transition = '';
  if (reduced()) return done();
  d.timer = setTimeout(done, ms);
}
// Kapanmakta olan panel vazgeçip geri gelir; eski kapanıştan iz kalmaz
function keep(d) {
  clearTimeout(d.timer);
  d.classList.remove('closing');
}
// Aşağı çekince kapanır; yana kaydırma ve içerik kaydırma bozulmaz
function dragToClose(d) {
  let x0, y0, base, dy, past, leaving, state = 'off';
  const hold = () => { d.style.transition = 'none'; d.style.transform = `translateY(${dy}px)`; };
  d.addEventListener('touchstart', e => {
    if (state === 'drag') return; // çekerken değen ikinci parmak sayılmaz
    const y = e.touches[0].clientY;
    state = !d.open || e.touches.length > 1 || e.target.closest('.scroll-y')?.scrollTop > 0 ? 'off' : 'wait';
    x0 = e.touches[0].clientX; y0 = y; base = dy = 0; past = [[performance.now(), y]];
    // Yolda olan panel parmağın altında durur
    if (state === 'off' || desktop() || yOf(d) < 2) return;
    base = dy = yOf(d);
    leaving = d.classList.contains('closing');
    keep(d);
    hold();
    state = 'drag';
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
    past.push([performance.now(), y]);
    dy = base + my;
    if (dy < 0) dy = -12 * (1 - 1 / (1 - dy / 40)); // yukarı çekince direnir, duvara çarpmaz
    hold();
  }, { passive: false });
  const end = e => {
    if (state !== 'drag') return void (state = 'off');
    state = 'off';
    // Hız son 100 ms'den ölçülür; parmak bir an durup kalktıysa fırlatma sayılmaz
    const now = performance.now(), near = past.filter(p => now - p[0] < 100), speed = near.length > 1 ? (near.at(-1)[1] - near[0][1]) / Math.max(1, near.at(-1)[0] - near[0][0]) : 0;
    // Yeterince çekildiyse ya da hızla aşağı fırlatıldıysa olduğu yerden kapanır; yolda yakalanıp kıpırdatılmadıysa yoluna gider
    const my = past.at(-1)[1] - y0, far = Math.abs(my) < 10 ? leaving : my > 0 && dy > 140;
    if (e.type === 'touchend' && (far || (speed > .5 && dy > 40))) return closeSheet(d, speed);
    d.style.transform = d.style.transition = '';
  };
  d.addEventListener('touchend', end);
  d.addEventListener('touchcancel', end);
}
// Fareyle tutamaktan çekmek için
function grabToClose(d) {
  const grab = $('[data-grab]', d);
  if (!grab) return;
  let startY = null, dy = 0;
  grab.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; startY = e.clientY; dy = 0; grab.setPointerCapture(e.pointerId); });
  grab.addEventListener('pointermove', e => { if (startY == null) return; dy = Math.max(0, e.clientY - startY); d.style.transition = 'none'; d.style.transform = `translateY(${dy}px)`; });
  const end = () => { if (startY == null) return; startY = null; dy > 100 ? closeSheet(d) : d.style.transform = d.style.transition = ''; };
  grab.addEventListener('pointerup', end);
  grab.addEventListener('pointercancel', end);
}

/* ---------- Sayfaların önceden alınması ----------
   Sayfa normal bağlantıyla açılır. Ekrandaki kartların sayfaları önceden istenir; tarayıcı onları kısa süre saklar (public/_headers), dokununca beklenmez */
const pages = new Map(), FRESH = 5e4; // tarayıcının sakladığı süreden (60 sn) biraz kısa
const pathOf = href => { const url = new URL(href, location.href); return url.origin === location.origin ? url.pathname : null; };
export function warm(href, priority = 'auto') {
  const path = href && pathOf(href), had = pages.get(path);
  if (!path || path === location.pathname || (had && Date.now() - had.at < FRESH)) return;
  const text = fetch(path, { priority }).then(r => r.ok && !r.redirected && /html/.test(r.headers.get('content-type')) ? r.text() : null).catch(() => null);
  pages.set(path, { at: Date.now(), text });
  text.then(x => { if (!x) pages.delete(path); });
}
export const pageText = href => { warm(href); return pages.get(pathOf(href))?.text; };
// Parmak değdiği an (tıklama daha sonra gelir), farede üstüne gelince
for (const type of ['touchstart', 'pointerdown', 'pointerover', 'focusin']) document.addEventListener(type, e => {
  const el = e.target.closest?.('.card, .mslide, a[href]'), a = el && (el.matches('a') ? el : $('a.meta', el));
  if (a && !a.target && !a.hasAttribute('data-lang')) warm(a.href);
}, { passive: true });
// Ekranda duran kartın sayfası da alınır (23 KB); hızla geçilen kart ve veri tasarrufu sayılmaz
const slow = () => navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType);
// Ekranda duran kartın ikinci fotoğrafı, sayfanın kendi fotoğrafları bittikten sonra hazırlanır; parmak kaydırınca boş kutu görülmez
const second = card => {
  const show = () => load($('.shots', card), 2);
  if (document.readyState === 'complete') show(); else addEventListener('load', show, { once: true });
};
const resting = new Map(), seen = new IntersectionObserver(list => list.forEach(({ target, isIntersecting }) => {
  clearTimeout(resting.get(target));
  if (isIntersecting) resting.set(target, setTimeout(() => { if (!slow()) second(target); }, 500));
  else resting.delete(target);
}), { threshold: .8 });
// Sayfası daha erken: ekrana giren ve hemen altta bekleyen kartınki de. Dokununca hazır olsun, bağlantı beklenmesin
const coming = new Map(), near = new IntersectionObserver(list => list.forEach(({ target, isIntersecting }) => {
  clearTimeout(coming.get(target));
  if (isIntersecting) coming.set(target, setTimeout(() => { if (!slow()) warm($('a.meta', target)?.href, 'low'); }, 150));
  else coming.delete(target);
}), { rootMargin: '0px 0px 50% 0px' });
export const watch = () => {
  seen.disconnect();
  near.disconnect();
  nearing.disconnect();
  ready($$('.card'));
  $$('.card').forEach(c => { seen.observe(c); near.observe(c); });
  const back = $('.round.tb');
  if (back && !slow()) setTimeout(() => warm(back.href), 900);
};
onPage(watch);

/* ---------- Tıklamalar ---------- */
// Dönülünce ekrandaki fotoğraflar beklemeden çizilsin, bir an boş kutu görünmesin
addEventListener('pagehide', () => { for (const i of document.images) { const b = i.getBoundingClientRect(); if (b.width && b.bottom > 0 && b.top < innerHeight) i.decoding = 'sync'; } });
// Geri düğmesi, ilana listeden (ya da karşılaştırmadan) gelindiyse geri gider: liste kaldığı yerde, hemen görünür. Yoksa listeyi açar.
// Bilgi geçmişteki adımda durur; sayfa yenilenince de unutulmaz
addEventListener('pagehide', () => { try { sessionStorage.setItem('fdg-from', document.body.dataset.page === 'liste' || $('#compare[open]') ? location.href.split('#')[0] : ''); } catch {} });
onPage(() => {
  let from;
  try { from = sessionStorage.getItem('fdg-from'); } catch {}
  if (from && from === document.referrer && performance.getEntriesByType('navigation')[0]?.type === 'navigate') history.replaceState({ ...history.state, back: true }, '');
});
document.addEventListener('click', e => {
  const on = s => e.target.closest(s);
  let el;
  if ((el = on('[data-fav]'))) {
    const id = el.dataset.fav;
    favs.has(id) ? favs.delete(id) : favs.add(id);
    store('fdg-fav', [...favs]);
    syncFavs();
    if (favs.has(id)) document.dispatchEvent(new Event('fdg:fav'));
    else if ($('#toast.saved')) $('#toast').classList.remove('on');
    return;
  }
  if ((el = on('[data-step]'))) {
    const s = $('.shots', el.parentElement);
    return s.scrollBy({ left: rtl() * +el.dataset.step * s.clientWidth * (s.closest('.gal') && desktop() ? .5 : 1), behavior: smooth() });
  }
  if ((el = on('[data-go]'))) return void (location.href = el.dataset.go);
  if ((el = on('[data-close]'))) return closeSheet(el.closest('dialog'));
  if (on('[data-share]')) return share();
});
document.addEventListener('click', e => {
  if (!history.state?.back || e.metaKey || e.ctrlKey || e.shiftKey || !e.target.closest?.('[data-back]')) return;
  e.preventDefault();
  history.back();
}, { capture: true });
// Dil menüsü ve telefondaki menü dışarı basınca ya da Escape ile kapanır; dil değişince filtreler korunur
document.addEventListener('click', e => {
  const a = e.target.closest?.('[data-lang]');
  if (a) a.search = location.search;
  // Alt bilgide küçülmüş sayfada forma atlarken yer yanlış hesaplanmasın
  if (e.target.closest?.('.mnu a[href^="#"]')) $('.page').style.transform = '';
  $$('.lang[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; });
  const m = $('.mnu[open]');
  if (m && e.target.closest?.('.mnu a')) menu(m, false);
}, { capture: true });
document.addEventListener('keydown', e => {
  const u = e.key === 'Escape' && $('.under[open]');
  if (u) return closeSheet(u);
  const d = e.key === 'Escape' && $('.lang[open], .mnu[open]');
  if (d) { d.matches('.mnu') ? menu(d, false) : d.open = false; $('summary', d).focus(); }
});
// Panelin dışına basınca kapanır
document.addEventListener('pointerdown', e => {
  const d = e.target;
  if (d.tagName !== 'DIALOG') return;
  const r = d.getBoundingClientRect();
  if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) closeSheet(d);
});

async function share() {
  const url = location.href;
  try { if (navigator.share) return await navigator.share({ title: document.title, url }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast(T.copied); } catch { toast(T.noShare); }
}

export function readySheet(d) {
  d.addEventListener('cancel', e => { e.preventDefault(); closeSheet(d); });
  dragToClose(d);
  grabToClose(d);
  d.addEventListener('scroll', e => { if (e.target.matches('.scroll-y')) d.classList.toggle('slid', e.target.scrollTop > 4); }, { capture: true, passive: true });
}
onPage(() => {
  T = JSON.parse($('#t').textContent);
  // Kart ilk fotoğrafında hazır gelir; yalnız kaydırılmış olan ve ilanın galerisi güncellenir. Önce hepsi okunur, sonra yazılır:
  // kart kart okuyup yazmak 130 ilanlık listeye dönerken geçişi donduruyordu
  const moved = $$('.shots').filter(s => s.scrollLeft || s.closest('.gal'));
  syncFavs();
  moved.forEach(s => s.dispatchEvent(new Event('scroll')));
  $$('[data-new]').forEach(t => { t.hidden = (Date.now() - new Date(t.dataset.new + 'T00:00')) / 864e5 > 3; });
  $$('dialog').forEach(readySheet);
});
// Mülk sahibi formu: alanlardan mesajı yazıp WhatsApp'ı açar
document.addEventListener('submit', e => {
  const f = e.target.closest('form.sf');
  if (!f) return;
  e.preventDefault();
  const d = new FormData(f), text = f.dataset.msg.replace(/\{(\w)\}/g, (_, k) => String(d.get(k)).trim());
  location.href = `${f.action}?text=${encodeURIComponent(text)}`;
});
