import { navigate } from 'astro:transitions/client';

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const desktop = () => matchMedia('(min-width: 900px)').matches;
export const smooth = () => reduced() ? 'instant' : 'smooth';
// Sağdan sola dilde yatay kaydırma ters yöndedir
export const rtl = () => document.dir === 'rtl' ? -1 : 1;
export let T = {};
export const onPage = fn => document.addEventListener('astro:page-load', fn);

function store(key, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify(value));
  } catch { return null; }
}

export function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('on');
  clearTimeout(t.timer);
  t.timer = setTimeout(() => t.classList.remove('on'), 1800);
}

/* ---------- Favoriler ---------- */
export const favs = new Set(store('fdg-fav') || []);
export const onFavs = new Set();
function syncFavs() {
  $$('[data-fav]').forEach(b => b.setAttribute('aria-pressed', favs.has(b.dataset.fav)));
  $$('.favn').forEach(b => { b.hidden = !favs.size; b.textContent = favs.size; });
  onFavs.forEach(fn => fn());
}

/* ---------- Kart fotoğrafları ---------- */
export const shotIndex = el => el ? Math.round(Math.abs(el.scrollLeft) / (el.clientWidth || 1)) : 0;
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
// Fotoğraf kaydıkça noktalar, sayaç ve oklar güncellenir
document.addEventListener('scroll', e => {
  const el = e.target;
  if (!el.classList?.contains('shots')) return;
  const box = el.closest('.gal, .ph') || el.parentElement, i = shotIndex(el);
  if (desktop() && box.classList.contains('gal')) {
    $('.step.prev', box).hidden = Math.abs(el.scrollLeft) < 8;
    $('.step.next', box).hidden = Math.abs(el.scrollLeft) > el.scrollWidth - el.clientWidth - 8;
    return;
  }
  const prev = $('.step.prev', box), next = $('.step.next', box);
  if (prev) prev.hidden = i === 0;
  if (next) next.hidden = i >= el.children.length - 1;
  dots(box, i);
  const count = $('.count', box);
  if (count) count.textContent = `${i + 1} / ${el.children.length}`;
}, { capture: true, passive: true });

for (const type of ['pointerover', 'touchstart', 'focusin']) document.addEventListener(type, e => e.target.closest?.('.ph')?.querySelector('.shots').classList.add('on'), { passive: true });

// Masaüstünde kart fotoğrafları fareyle sürüklenir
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
    const { shots, moved, left } = drag, w = shots.clientWidth;
    drag = null;
    // Kısa bir çekiş de bir sonraki fotoğrafa geçirir
    const start = Math.round(Math.abs(left) / w);
    const i = Math.abs(moved) > 40 ? start - rtl() * Math.sign(moved) : shotIndex(shots);
    goToShot(shots, clamp(i, 0, shots.children.length - 1), smooth());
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
export function openSheet(d) {
  $$('dialog[open]').forEach(o => o !== d && o.close());
  d.classList.remove('closing');
  if (!d.open) d.showModal();
}
export function closeSheet(d) {
  if (!d.open || d.classList.contains('closing')) return;
  const done = () => { d.classList.remove('closing'); d.close(); d.style.transform = ''; };
  if (reduced()) return done();
  d.classList.add('closing');
  setTimeout(done, 200);
}
// Aşağı çekince kapanır; yana kaydırma ve içerik kaydırma bozulmaz
function dragToClose(d) {
  let x0, y0, dy, lastY, lastT, speed, state = 'off';
  d.addEventListener('touchstart', e => {
    const scroller = e.target.closest('.scroll-y');
    state = !d.open || scroller?.scrollTop > 0 || e.touches.length > 1 ? 'off' : 'wait';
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
    d.style.transition = 'none';
    d.style.transform = `translateY(${dy}px)`;
  }, { passive: false });
  d.addEventListener('touchend', () => {
    if (state !== 'drag') return void (state = 'off');
    state = 'off';
    d.style.transition = d.style.transform = '';
    // Yeterince çekildiyse ya da hızla aşağı fırlatıldıysa kapanır
    if (dy > 140 || (speed > 0.8 && dy > 40)) closeSheet(d);
  });
}
// Fareyle tutamaktan çekmek için
function grabToClose(d) {
  const grab = $('[data-grab]', d);
  if (!grab) return;
  let startY = null, dy = 0;
  grab.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; startY = e.clientY; dy = 0; grab.setPointerCapture(e.pointerId); });
  grab.addEventListener('pointermove', e => { if (startY == null) return; dy = Math.max(0, e.clientY - startY); d.style.transform = `translateY(${dy}px)`; });
  const end = () => { if (startY == null) return; startY = null; dy > 100 ? closeSheet(d) : d.style.transform = ''; };
  grab.addEventListener('pointerup', end);
  grab.addEventListener('pointercancel', end);
}

/* ---------- Sayfa geçişleri: kartın fotoğrafı ilanın ilk fotoğrafına büyür ---------- */
let fromId = null;
const galImg = (doc = document) => doc.querySelector('.gal img');
const cardImg = (id, doc = document) => [...doc.querySelectorAll(`.card[data-id="${id}"] .ph`)].find(el => doc !== document || el.getClientRects().length);
const hero = el => { if (el) el.style.viewTransitionName = 'hero'; };
// Yeni sayfadaki fotoğraf çözülmeden geçiş başlamasın, yoksa boş kutuya büyür (en çok 400 ms beklenir)
function decode(img) {
  if (!img) return;
  const i = Object.assign(new Image(), { sizes: img.sizes, srcset: img.srcset, src: img.src });
  return Promise.race([i.decode().catch(() => {}), new Promise(r => setTimeout(r, 400))]);
}
document.addEventListener('astro:before-preparation', e => {
  const card = e.sourceElement?.closest('.card, .mslide');
  fromId = document.body.dataset.page === 'ilan' ? $('.gal').dataset.id : null;
  $$('[style*="view-transition-name"]').forEach(el => { el.style.viewTransitionName = ''; });
  if (card) hero($('.ph', card));
  else if (fromId) hero(galImg());
  const load = e.loader;
  e.loader = async () => {
    await load();
    const doc = e.newDocument;
    if (card || fromId) await decode(doc.body.dataset.page === 'ilan' ? galImg(doc) : fromId && cardImg(fromId, doc)?.querySelector('img'));
  };
});
document.addEventListener('astro:after-swap', () => {
  if (document.body.dataset.page === 'ilan') return hero(galImg());
  if (fromId) hero(cardImg(fromId));
});

/* ---------- Tıklamalar ---------- */
let fromList = false;
// Geri düğmesi yalnız bir önceki sayfa liste ise geri gider; ana sayfadan gelindiyse listeyi açar
document.addEventListener('astro:before-preparation', e => { fromList = e.navigationType === 'push' && document.body.dataset.page === 'liste'; });
document.addEventListener('click', e => {
  const on = s => e.target.closest(s);
  let el;
  if ((el = on('[data-fav]'))) {
    const id = el.dataset.fav;
    favs.has(id) ? favs.delete(id) : favs.add(id);
    store('fdg-fav', [...favs]);
    return syncFavs();
  }
  if ((el = on('[data-step]'))) {
    const s = $('.shots', el.parentElement);
    return s.scrollBy({ left: rtl() * +el.dataset.step * s.clientWidth * (s.closest('.gal') && desktop() ? .5 : 1), behavior: smooth() });
  }
  if ((el = on('[data-go]'))) return navigate(el.dataset.go, { sourceElement: el });
  if ((el = on('[data-close]'))) return closeSheet(el.closest('dialog'));
  if (on('[data-share]')) return share();
});
// Astro bağlantıyı açmadan önce yakalanır; yoksa liste filtresiz açılır
document.addEventListener('click', e => {
  if (!fromList || e.metaKey || e.ctrlKey || e.shiftKey || !e.target.closest?.('[data-back]')) return;
  e.preventDefault();
  history.back();
}, { capture: true });
// Dil menüsü ve telefondaki menü dışarı basınca ya da Escape ile kapanır; dil değişince filtreler korunur
document.addEventListener('click', e => {
  const a = e.target.closest?.('[data-lang]');
  if (a) a.search = location.search;
  // Alt bilgide küçülmüş sayfada forma atlarken yer yanlış hesaplanmasın
  if (e.target.closest?.('.mnu a[href^="#"]')) $('.page').style.transform = '';
  $$('.lang[open], .mnu[open]').forEach(d => { if (!d.contains(e.target) || e.target.closest('.mnu a')) d.open = false; });
}, { capture: true });
document.addEventListener('keydown', e => {
  const d = e.key === 'Escape' && $('.lang[open], .mnu[open]');
  if (d) { d.open = false; $('summary', d).focus(); }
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

onPage(() => {
  T = JSON.parse($('#t').textContent);
  syncFavs();
  $$('.shots').forEach(s => s.dispatchEvent(new Event('scroll')));
  $$('[data-new]').forEach(t => { t.hidden = (Date.now() - new Date(t.dataset.new + 'T00:00')) / 864e5 > 3; });
  $$('dialog').forEach(d => {
    d.addEventListener('cancel', e => { e.preventDefault(); closeSheet(d); });
    dragToClose(d);
    grabToClose(d);
  });
});
document.addEventListener('astro:page-load', () => requestAnimationFrame(() => $$('[style*="view-transition-name"]').forEach(el => { el.style.viewTransitionName = ''; })));

// Mülk sahibi formu: alanlardan mesajı yazıp WhatsApp'ı açar
document.addEventListener('submit', e => {
  const f = e.target.closest('form.sf');
  if (!f) return;
  e.preventDefault();
  const d = new FormData(f), text = f.dataset.msg.replace(/\{(\w)\}/g, (_, k) => String(d.get(k)).trim());
  location.href = `${f.action}?text=${encodeURIComponent(text)}`;
});
