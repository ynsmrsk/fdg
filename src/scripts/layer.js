// Telefonda karttan açılan ilan, listenin üstüne bir katman olarak gelir; liste altta canlı bekler. Sayfa değişmediği için ne açarken
// ne dönerken listenin yeniden kurulup çizilmesi beklenir: iPhone'da hareketten önceki duraklama bundandı.
// Adres ve geri tuşu her zamanki gibidir. Doğrudan açılan ilanda, masaüstünde, katmandan başka sayfaya gidince Astro'nun geçişi çalışır
import { navigate } from 'astro:transitions/client';
import { pair } from './dom.js';
import { $, $$, atShot, cover, desktop, hasPage, pageText, reduced, syncFavs } from './ui.js';
import { scan } from './haptic.js';

const root = document.documentElement;
const MOVE = { duration: 420, easing: 'cubic-bezier(.3, .2, .1, 1)', fill: 'both' };
let ready = null, open = null; // ready: dokununca hazırlanan, daha görünmeyen ilan; open: açık olan
let timer, x0, y0;
const frame = () => new Promise(requestAnimationFrame);
// Hareket, telefon ilk kareyi çizip yetişince başlar. Hemen başlatılınca iPhone'da çizim sürerken (0,1 sn) yolun yarısı görünmeden bitiyor, sıçrıyordu
async function drawn() {
  for (let i = 0, last = await frame(); i < 4; i++) {
    const now = await frame();
    if (now - last < 25) return;
    last = now;
  }
}
const tell = name => document.dispatchEvent(new Event(name));

// Yalnız telefonda ve başka bir şey açık değilken; olmazsa Astro'nun geçişi çalışır
const fits = card => !open && !desktop() && !reduced() && document.body.dataset.page !== 'ilan' && history.state?.index !== undefined
  && !card.closest('dialog') && !$('dialog[open], .mnu[open]') && !root.matches('.at-foot, [data-astro-transition]');
const linkOf = card => $('a.meta', card)?.href;

/* ---------- Hazırlık ---------- */
// Ekranda duran kartların sayfası parmak değmeden, boş anda çözülüp hazır tutulur; dokununca yalnız yerine konur
const made = new Map();
async function make(href) {
  const text = await pageText(href);
  if (!text) return null;
  const doc = new DOMParser().parseFromString(text, 'text/html'), from = $('.page', doc);
  if (!from) return null;
  scan(doc);
  // Galerinin fotoğraf görüntüleyicisi büyük bir koddur: tam ilan yerine otururken değil, hareket bittikten sonra başlar
  $('astro-island[client=idle]', from)?.setAttribute('opts', '{"value":{"timeout":1000}}');
  dress(doc);
  const page = document.importNode(from, true), bg = document.createElement('i');
  bg.className = 'sheet-bg';
  page.append(bg);
  page.classList.add('sheet-page', 'layer', 'waits', 'brief');
  page.inert = true; // görünmese de dokunuşu etkiler: hızlı ikinci dokunuş kayboluyordu
  page.dataset.off = '';
  return { href, page, bg, title: doc.title,
    doc: { head: doc.head },
    rest: [...doc.body.children].filter(el => el !== from && el.localName !== 'script').map(el => document.importNode(el, true)),
    scripts: [...doc.body.querySelectorAll('script:not([src], [type])')].map(s => s.textContent) };
}
// Galerinin birkaç satırlık biçimi yalnız ilan sayfasının başındadır. Dokunmadan önce eklenir: biçim eklemek bütün sayfayı yeniden hesaplatır
const dress = doc => {
  const have = new Set([...document.head.querySelectorAll('style')].map(s => s.textContent));
  document.head.append(...[...doc.head.querySelectorAll('style')].filter(s => !have.has(s.textContent)).map(s => document.importNode(s, true)));
};
// Görüntüleyicinin kodu da liste dururken alınır
let viewer = false;
const fetchViewer = page => {
  const el = $('astro-island[client=idle]', page);
  if (viewer || !el || navigator.connection?.saveData) return;
  viewer = true;
  setTimeout(() => ['component-url', 'renderer-url'].forEach(a => import(/* @vite-ignore */ el.getAttribute(a)).catch(() => {})), 1200);
};
let spare;
function stock(wait = 120) {
  clearTimeout(spare);
  spare = setTimeout(async () => {
    if (open || ready || desktop() || reduced() || document.hidden || document.body.dataset.page === 'ilan') return;
    const seen = $$('.card, .mslide').filter(c => { const r = c.getBoundingClientRect(); return r.height && r.bottom > 120 && r.top < innerHeight - 120 && r.left < innerWidth && r.right > 0; }).map(linkOf).filter(Boolean).slice(0, 4);
    for (const href of made.keys()) if (!seen.includes(href)) made.delete(href);
    const next = seen.find(href => !made.has(href) && hasPage(href));
    if (!next) return;
    made.set(next, make(next));
    const l = await made.get(next);
    if (!l) return made.delete(next);
    fetchViewer(l.page);
    stock(40);
  }, wait);
}
for (const type of ['scroll', 'astro:page-load', 'fdg:landed', 'fdg:page']) document.addEventListener(type, () => stock(), { passive: true });

async function build(card, href) {
  const l = await (made.get(href) ?? make(href));
  made.delete(href);
  if (!l) return null;
  dress(l.doc); // arada sayfa değiştiyse eklenen biçim gitmiştir
  syncFavs(l.page);
  l.page.style.top = scrollY + 'px';
  pair(true);
  document.body.prepend(l.page);
  // Uçacak parçalar dokununca hazır olsun: açılırken yalnız hareket kalır
  const photo = atShot($('.ph', card));
  cover($('.gal', l.page), photo);
  return Object.assign(l, { card, photoAt: photo.i });
}
function drop() {
  clearTimeout(timer);
  ready?.then(l => { if (l && l !== open) { l.page.remove(); made.set(l.href, Promise.resolve(l)); } });
  ready = null;
  if (!open) pair(false);
}
function prepare(card) {
  const href = linkOf(card);
  if (ready?.card === card) return ready;
  drop();
  const mine = ready = build(card, href).then(l => { if (l && ready !== mine) l.page.remove(); return l; });
  mine.card = card;
  return mine;
}
// Parmak değince hazırlanır; sayfa kayarken durduran dokunuş sayılmaz.
document.addEventListener('touchstart', e => {
  const card = e.touches.length === 1 && e.target.closest?.('.card, .mslide');
  clearTimeout(timer);
  // Geri düğmesine basılırken altta bekleyen liste açılır; hareket parmak kalkınca hemen başlar
  if (open?.set && e.target.closest?.('[data-back]')) return void (timer = setTimeout(() => { if (open?.set && !open.closing) unclip(open); }));
  // Safari'nin kenardan geri kaydırması: liste, altta beklerken baştan çizilsin, dönünce boş kutular görünmesin
  if (open?.set && Math.min(e.touches[0].clientX, innerWidth - e.touches[0].clientX) < 32) return void (timer = setTimeout(() => { if (open?.set && !open.closing) unclip(open); }));
  if (!card || performance.now() - moved < 120 || !linkOf(card) || e.target.closest('.fav, .step') || !fits(card)) return;
  [x0, y0] = [e.touches[0].clientX, e.touches[0].clientY];
  timer = setTimeout(() => { if (!open) prepare(card); });
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (Math.hypot(e.touches[0].clientX - x0, e.touches[0].clientY - y0) < 8) return;
  clearTimeout(timer);
  if (ready && !ready.used) setTimeout(() => { if (ready && !ready.used) drop(); }, 300);
}, { passive: true });

/* ---------- Hareket ---------- */
// Kartta da ilanda da olanlar: fotoğraf, fiyat, başlık, yer. İlandaki öğenin kendisi karttakinin yerinden kalkar, resmi çekilmez
const PARTS = [['.ph', '.gal'], ['.meta .price', '.d-top .price'], ['.meta .facts', '.d-main > h1'], ['.meta .loc', '.d-main > .loc']];
const rect = el => el.getBoundingClientRect();
const onScreen = r => r.width && r.bottom > 80 && r.top < innerHeight - 40 && r.right > 40 && r.left < innerWidth - 40;
function pairs(l) {
  const all = PARTS.map(([a, b], i) => ({ i, a: $(a, l.card), b: $(b, l.page) })).filter(p => p.a && p.b);
  for (const p of all) { p.ra = rect(p.a); p.rb = rect(p.b); }
  if (all[0]?.i !== 0 || !onScreen(all[0].ra) || !onScreen(all[0].rb)) return null;
  // Yazı ilanda ekranın dışına kaydırılmışsa uçmaz
  return all.filter(p => !p.i || (p.ra.width && p.rb.width && p.rb.bottom > 64));
}
// k: sayfanın kendisi o an ne kadar küçükse (aşağı çekilip bırakılınca)
function shift({ i, ra, rb }, k = 1) {
  const s = i === 0 ? [ra.width / rb.width, ra.height / rb.height] : i === 1 ? [ra.height / rb.height, ra.height / rb.height] : [1 / k, 1 / k];
  const dx = document.dir === 'rtl' ? ra.right - rb.left - rb.width * s[0] : ra.left - rb.left;
  return `translate(${dx / k}px, ${(ra.top - rb.top) / k}px) scale(${s})`;
}
const soft = l => [l.bg, ...$$('.veil, .top, .d-top > :not(.price), .d-side > :not(.d-top), .d-main > :not(h1, .loc), .d-bar, .bottom-actions .btn, .sell-end', l.page)];
const fade = (els, to, opt) => els.map(el => el.animate({ opacity: to ? [0, 1] : [1, 0] }, { duration: 200, easing: 'ease-out', fill: 'both', ...opt }));
const gone = l => { l.anims.forEach(a => a.cancel()); l.anims = []; l.page.classList.remove('flies'); if (l.price) l.price.style.visibility = l.photo.style.visibility = ''; };
const done = anims => Promise.all(anims.map(a => a.finished)).then(() => true, () => false);

/* ---------- Açılış ---------- */
async function show(card, el) {
  clearTimeout(timer);
  const href = linkOf(card), wait = prepare(card);
  wait.used = true;
  const l = await wait;
  if (ready !== wait) { l?.page.remove(); return; }
  ready = null;
  if (!l || !card.isConnected) { l?.page.remove(); return navigate(href, { sourceElement: el }); }
  open = l;
  l.y = scrollY;
  l.url = location.pathname + location.search;
  l.was = { title: document.title, page: document.body.dataset.page, index: history.state.index };
  // Liste: katmanın altında bekleyen her şey
  l.list = [...document.body.children].filter(x => x !== l.page && x.localName !== 'script');
  l.page.style.top = l.y + 'px';
  const photo = atShot($('.ph', card));
  history.replaceState({ ...history.state, scrollX: 0, scrollY: l.y }, '');
  history.pushState({ ...history.state, index: l.was.index + .5, scrollX: 0, scrollY: 0, back: l.was.page === 'liste' }, '', href);
  document.title = l.title;
  document.body.dataset.page = 'ilan';
  l.away = root.classList.contains('away');
  l.list.find(x => x.matches('.page')).dataset.name = root.classList.contains('away') ? 'short' : 'full';
  l.page.dataset.name = 'full';
  root.classList.remove('away', 'turned', 'arriving');
  root.classList.add('flying');
  l.list.forEach(x => { x.dataset.off = ''; });
  delete l.page.dataset.off;
  if (photo.i !== l.photoAt) cover($('.gal', l.page), photo);
  const flies = pairs(l);
  l.page.classList.remove('waits');
  l.page.inert = false;
  l.page.classList.add('flies');
  l.anims = fade(soft(l), true);
  if (flies) {
    [l.photo, l.price] = [$('.ph', card), $('.meta .price', card)];
    l.photo.style.visibility = l.price.style.visibility = 'hidden';
    for (const p of flies) {
      l.anims.push(p.b.animate({ transform: [shift(p), 'none'] }, MOVE));
      if (p.i > 1) l.anims.push(...fade([p.b], true, { delay: 60 }), ...fade([p.a], false, { duration: 100 }));
    }
  } else l.anims.push(...fade([$('.gal', l.page), ...$$('.price, h1, .loc', l.page)], true));
  l.anims.forEach(a => a.pause());
  await drawn();
  if (l.closing) return;
  l.moves = true;
  l.anims.forEach(a => a.play());
  if (await done(l.anims) && open === l && !l.closing) settle(l);
}
// Hareket bitince ilan sayfanın kendisi olur: baştan başlar, kendi boyundadır; liste ekranda durduğu yerde, altta bekler
async function settle(l) {
  while (touching || performance.now() - moved < 120) { await frame(); if (open !== l || l.closing) return; }
  const at = Math.max(0, scrollY - l.y);
  gone(l);
  l.page.classList.remove('layer', 'brief');
  l.page.classList.add('lands');
  l.page.style.top = '';
  l.bg.remove();
  l.page.after(...l.rest);
  delete l.page.dataset.name; // listeninki kalır: altta beklerken logosu açılıp kapanmaz
  l.set = true;
  park(l, at);
  scrollTo({ top: at, behavior: 'instant' });
  root.classList.remove('flying');
  steady(l);
  // Kodlar, yerine oturmuş ilan ekrana geldikten sonra başlar
  await frame();
  await frame();
  if (open !== l || l.closing) return;
  for (const s of l.scripts) if (!ran.has(s)) { ran.add(s); const el = document.createElement('script'); el.textContent = s; document.body.append(el); el.remove(); }
  tell('astro:page-load');
  tell('fdg:landed');
}
const ran = new Set();
// Liste kaydırılmışken açılan ilan en başa gelince Safari'nin çubuğu geri büyür. Alttaki düğmeler baştan büyük çubuğa göre durur (.lands), yukarı sıçramaz
async function steady(l) {
  for (let i = 0, tall = innerHeight, still = 0; i < 90 && still < 30 && !touching; i++) {
    await frame();
    still = innerHeight === tall ? still + 1 : 0;
    tall = innerHeight;
  }
  l.page.classList.remove('lands');
}
// Liste ilanın arkasında tam bir ekranlık yer tutar; sayfayı uzatmaz
const BAR = 160;
// Üst tül (.veil) kırpılan kutuda görünmez
function unclip(l) {
  const page = l.list.find(x => x.matches('.page'));
  page.style.height = '';
  page.style.overflow = 'visible';
  return page;
}
function park(l, at) {
  const page = l.list.find(x => x.matches('.page'));
  page.classList.add('parked');
  page.ariaHidden = 'true'; // inert bütün listenin biçimini yeniden hesaplatır
  // Safari'nin alttaki çubuğunun arkası da dolu kalır; ilanın altından, altbilginin üstüne taşmaz
  const tall = l.page.offsetHeight;
  at = Math.max(0, Math.min(at, tall - innerHeight));
  const more = Math.min(BAR, Math.max(0, tall - at - innerHeight));
  page.style.cssText = `top: ${at - l.y}px; height: ${l.y + innerHeight + more}px`;
}
// İlan okunurken liste de ekranın hizasında tutulur; Safari uzakta kalanı siler, dönünce yeniden çizmek gerekirdi
let touching = false, moved = 0, still;
for (const t of ['touchstart', 'touchend', 'touchcancel']) addEventListener(t, e => { touching = e.touches.length > 0; }, { capture: true, passive: true });
addEventListener('scroll', () => {
  moved = performance.now();
  if (!open?.set) return;
  clearTimeout(still);
  still = setTimeout(() => { if (open?.set && !open.closing) park(open, Math.max(0, Math.min(scrollY, root.scrollHeight - innerHeight))); }, 250);
}, { passive: true });

// Aşağı çekerken (pull.js): arkada listenin kendisi görünür, açık ilanın kartı boş durur
const unpull = l => { root.classList.remove('pulling', 'let-go'); if (l.card) l.card.style.visibility = ''; };
// Ekranın dibine yapışan düğmeler sayfayla birlikte iner: yapışık kalıp dibe değerlerse Safari alt çubuğunun arkasını düz renge boyuyor
function loosen(page) {
  const bar = $('.bottom-actions', page), at = bar && rect(bar).top;
  page.classList.add('brief'); // ekranın altında kalanlar parmağı izlerken çizilmez
  if (!bar?.offsetHeight) return;
  bar.style.cssText = 'position: relative; bottom: auto';
  bar.style.top = at - rect(bar).top + 'px';
}
function tighten(page) {
  page.classList.remove('brief');
  const bar = $('.bottom-actions', page);
  if (bar) bar.style.cssText = '';
}
export const canPull = () => !!open?.set && !open.closing && open.card.isConnected;
export function lift() {
  clearTimeout(still);
  park(open, 0);
  unclip(open);
  open.card.style.visibility = 'hidden';
  open.page.classList.remove('lands');
  loosen(open.page);
  root.classList.add('pulling');
}
export function sink() {
  if (!open || open.closing) return;
  unpull(open);
  tighten(open.page);
  park(open, 0);
}

/* ---------- Dönüş ---------- */
async function close(fast) {
  const l = open, T = l.pull;
  l.closing = true;
  delete l.list.find(x => x.matches('.page')).dataset.name;
  if (l.set) l.page.dataset.name = root.classList.contains('away') ? 'short' : 'full';
  clearTimeout(still);
  tell('fdg:leave');
  if (!l.set) { // daha açılırken vazgeçildi: aynı yoldan geri döner
    back(l);
    if (fast || !l.moves) return end(l);
    l.anims.forEach(a => a.reverse());
    await done(l.anims);
    return end(l);
  }
  const at = scrollY, photo = atShot($('.gal', l.page));
  root.classList.add('flying');
  // Liste yerine, ilan onun üstüne: ekranda hiçbir şey kıpırdamaz. Biçimi son âna kadar değişmez; yeniden yerleştirmek ilk kareyi geciktirirdi (end)
  unclip(l).style.top = 0;
  for (const x of [...document.body.children]) if (x !== l.page && !l.list.includes(x) && x.localName !== 'script') x.remove();
  l.page.style.cssText = `top: ${l.y - at}px${T ? `; transform-origin: ${T.origin}; transform: ${T.now}` : ''}`;
  if (T) l.bg.style.cssText = 'inset: 0; border-radius: calc(40px * var(--k))';
  unpull(l);
  l.page.classList.add('layer', 'flies');
  l.page.append(l.bg);
  if (fast) root.classList.add('held');
  scrollTo({ top: l.y, behavior: 'instant' }); // önce: alt bilgi ve üst çubuk listenin yerine göre kurulur
  back(l);
  const box = $('.ph', l.card);
  if (l.card.isConnected && box) cover(box, photo);
  const flies = !fast && l.card.isConnected && pairs(l);
  if (fast) {
    root.classList.toggle('away', l.away);
    end(l);
    return hold(l);
  }
  l.anims = fade(soft(l), false, { duration: 180 });
  // Bırakılan sayfa olduğu yerde solar; fotoğraf ve yazılar parmağın bıraktığı yerden kartlarına uçar
  const k = T ? new DOMMatrixReadOnly(getComputedStyle(l.page).transform).a : 1, move = T ? { ...MOVE, easing: 'cubic-bezier(.2, .7, .1, 1)' } : MOVE;
  if (T) l.anims.push(l.list.find(x => x.matches('.page')).animate({ opacity: [.5, 1] }, { duration: 250, easing: 'ease-out', fill: 'both' }));
  if (flies) {
    [l.photo, l.price] = [box, $('.meta .price', l.card)];
    l.price.style.visibility = 'hidden';
    for (const p of flies) {
      l.anims.push(p.b.animate({ transform: ['none', shift(p, k)] }, move));
      if (p.i > 1) l.anims.push(...fade([p.b], false, { duration: 120 }), ...fade([p.a], true, { delay: T ? 220 : 100 }));
    }
    // Yerine varan fotoğraf kartınkine karışır: kalbi, rozetleri birden belirmez
    const only = flies.map(p => p.i);
    l.anims.push(...fade([flies[0].b], false, { delay: 350, duration: 90 }), ...fade([box], true, { delay: 340, duration: 10 }));
    if (!only.includes(1)) l.price.style.visibility = '';
    l.anims.push(...fade(PARTS.filter((_, i) => i && !only.includes(i)).map(([, b]) => $(b, l.page)).filter(Boolean), false, { duration: 120 }));
  } else l.anims.push(...fade([l.page], false));
  // Hareket ilk kare ekrana gelince başlar
  l.anims.forEach(a => a.pause());
  await (T ? frame() : drawn()); // çekerken her şey zaten çizilmiştir, parmak kalkınca beklemez
  l.anims.forEach(a => a.playState === 'paused' && a.play());
  await done(l.anims);
  end(l);
}
// Kenardan geri kaydırınca Safari bir an ilanın kaydırma yerini bildirir; üst çubuk ona uyup açılıp kapanmasın (.held: head.js, list.js)
async function hold(l) {
  root.classList.add('flying');
  for (let i = 0, ok = 0; i < 60 && ok < 6 && !open && !touching; i++) {
    await frame();
    ok = Math.abs(scrollY - l.y) < 2 ? ok + 1 : 0;
    if (!ok && i % 10 === 9) scrollTo({ top: l.y, behavior: 'instant' });
  }
  root.classList.remove('held');
  if (!open) root.classList.remove('flying');
}
// Sayfanın adı, kodların gördüğü öğeler ve üst çubuk yeniden listenin olur
function back(l) {
  delete l.list.find(x => x.matches('.page')).dataset.off;
  l.page.dataset.off = '';
  document.title = l.was.title;
  document.body.dataset.page = l.was.page;
  tell('fdg:return');
}
function end(l) {
  if (l.over) return;
  l.over = true;
  l.page.classList.add('waits');
  l.page.inert = true;
  gone(l);
  for (const x of l.list) {
    delete x.dataset.off;
    if (!x.matches('.page')) continue;
    x.classList.remove('parked');
    x.ariaHidden = null;
    x.style.cssText = '';
  }
  if (open === l) open = null;
  root.classList.remove('flying');
  // Büyük parça ekrandan sonra, boş anda atılır
  setTimeout(() => { l.page.remove(); if (!open && !ready) pair(false); }, 200);
  window.fdgRecent?.();
  tell('fdg:landed');
}

/* ---------- Dokunuş ve geri tuşu ---------- */
document.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || e.defaultPrevented) return;
  const el = e.target.closest?.('a.meta, [data-go], a[href]');
  if (!el) return;
  // Listenin kendisine giden bağlantı listeyi yeniden açmaz, ona döner
  if (open) {
    const url = el.href && new URL(el.href);
    if (el.matches('[data-back]') && open.was.page === 'liste') { e.preventDefault(); e.stopPropagation(); return leave(); }
    if (!url || el.target || el.hasAttribute('data-astro-reload') || url.origin !== location.origin || url.hash || url.pathname + url.search !== open.url) return;
    e.preventDefault();
    e.stopPropagation();
    return leave();
  }
  const card = el.matches('a.meta, [data-go]') && el.closest('.card, .mslide');
  if (!card || !linkOf(card) || !fits(card)) return;
  e.preventDefault();
  e.stopPropagation();
  if (!ready?.used) show(card, el);
}, { capture: true });
// Sayfadaki geri düğmesi tarayıcının haberini beklemez: hareket hemen başlar, adres arkadan gelir
export function leave(pull) {
  if (!open || open.closing) return;
  open.pull = pull;
  history.back();
  close();
}
// Astro'dan önce çağrılır (Base.astro). Safari kendi kaydırma hareketini oynattıysa ikinci bir hareket olmaz
window.fdgPop = e => {
  drop();
  if (!open || e.state?.index !== open.was.index) return;
  e.stopImmediatePropagation();
  if (open.closing) return;
  close(e.hasUAVisualTransition || document.hidden);
};
// Katmandan başka bir sayfaya gidildi: liste de gider, geri gelince Astro yeniden açar
document.addEventListener('astro:before-preparation', () => { drop(); });
document.addEventListener('astro:after-swap', () => { open = null; pair(false); root.classList.remove('flying'); }, { capture: true });
addEventListener('resize', () => { if (desktop() && open?.set) location.reload(); });
