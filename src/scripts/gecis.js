// Sayfa geçişi: ilan, açık sayfanın üstünde açılır. Alttaki sayfa olduğu gibi bekler; geri dönünce yeniden yüklenmez, kaldığı yerde durur.
// Her ilanın kendi adresi ve kendi sayfası vardır (arama motorları, paylaşılan bağlantı, yenileme); burada o sayfa alınıp yerine konur.
// Telefonda ilanın kendi fotoğrafı, fiyatı ve yeri karttaki yerinden kayar. Yalnız transform ve opacity oynar.
// Masaüstünde fotoğraflar ızgarada durduğu için büyümeyi tarayıcı çizer (startViewTransition)
import { $, $$, under, repin, save, placeKey } from './dom.js';
import { away, measure } from './head.js';
import { desktop, reduced, rtl, opened, returned, pageText, shut, shotIndex, goToShot, showShot } from './ui.js';
import { mount } from './deck.js';
import { set as foot } from './foot.js';

const MOVE = { duration: 460, easing: 'cubic-bezier(.35, 0, .2, 1)' };
// Logo, kaydırırken nasıl toplanıp açılıyorsa öyle kayar (site.css, .lg --move)
const LOGO = { duration: 500, easing: 'cubic-bezier(.4, 0, .1, 1)' };
const HEAD = 'title, meta[name=description], meta[name=robots], meta[property], link[rel=canonical], link[rel=alternate], script[type="application/ld+json"]';
const root = document.documentElement;
const isAd = url => url.origin === location.origin && /\/(ilan|listing)\/\d/.test(url.pathname);

/* ---------- Üst üste duran sayfalar ---------- */
const read = doc => ({ page: doc.querySelector('.page'), foot: doc.querySelector('.foot'), head: [...doc.head.querySelectorAll(HEAD)], type: doc.body.dataset.page });
// n: geçmişteki adımın sırası; adresle değil onunla bulunur
const stack = [{ ...read(document), n: history.state?.n ?? 0 }];
const parts = l => [l.page, l.foot].filter(Boolean);
// Başlık ve arama bilgileri görünen sayfanınkidir
function dress(l) {
  document.head.querySelectorAll(HEAD).forEach(x => x.remove());
  document.head.append(...l.head);
  document.body.dataset.page = l.type;
}
const drop = l => { parts(l).forEach(p => { under.delete(p); p.remove(); }); document.dispatchEvent(new Event('astro:after-swap')); }; // galerinin React'ı da kapanır
const hide = l => parts(l).forEach(x => { under.add(x); x.classList.add('waiting'); });
const reveal = l => parts(l).forEach(x => { under.delete(x); x.classList.remove('waiting'); });
const go = y => scrollTo({ top: y, behavior: 'instant' });
// Alınan sayfanın içindeki betikler kendiliğinden çalışmaz; galeriyi canlandıranlar yeniden konur
const wake = l => l.page.querySelectorAll('.gal script').forEach(s => s.replaceWith(Object.assign(document.createElement('script'), { textContent: s.textContent })));

/* ---------- Hareket ---------- */
/* Dokununca önce yalnız fotoğraf yola çıkar; ağır iş (ilanı kurmak ya da listeyi yeniden göstermek) o yoldayken yapılır.
   transform ve opacity'yi tarayıcı ayrı yürüttüğü için bu iş hareketi durdurmaz, dokunuş da beklemez */
let motion = null; // süren hareket. all: canlandırmalar, end: bitince ya da yarıda kesilince yapılacak iş
function stop() {
  const m = motion;
  motion = null;
  m?.end();
  m?.all.forEach(a => a.cancel());
}
const ended = m => Promise.allSettled(m.all.map(a => a.finished)).then(() => motion === m);
const frame = () => new Promise(ok => { requestAnimationFrame(ok); setTimeout(ok, 100); }); // arkada kalan sekmede kare gelmez
// Sayfanın yeni hâli bir kez çizildikten sonra başlar; yoksa ağır kare sürerken hareketin başı atlanır
async function begin(m, all) {
  all.forEach(a => a.pause());
  await frame();
  if (motion === m) all.forEach(a => a.play());
}
const box = el => { const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, r: b.right, size: parseFloat(getComputedStyle(el).fontSize) }; };
const seen = el => { const b = el?.getBoundingClientRect(); return !!b?.width && b.bottom > 0 && b.top < innerHeight; };
const REST = 'translate(0px, 0px) scale(1)';
// Fotoğrafın başka kutudaki görünüşü. O kutu daha basıksa (haritadaki kart) üstü ve altı kırpılır, görüntü ezilmez
function photoAt(at, own) {
  const k = at.w / own.w, cut = Math.max(0, (own.h - at.h / k) / 2), flat = cut > 1;
  return [{ transform: `translate(${at.x - own.x}px, ${at.y - own.y - cut * k}px) scale(${k})`, ...(flat && { clipPath: `inset(${cut}px 0px)` }) }, { transform: REST, ...(flat && { clipPath: 'inset(0px 0px)' }) }];
}
// Logo: geri düğmesi yokken durduğu yer ve boy
const logoAt = (at, own) => [{ transform: `translate(${rtl() < 0 ? at.r - own.r : at.x - own.x}px, 0px) scale(${at.size / own.size})` }, { transform: REST }];
// Fotoğrafın üstünde duran noktalar ve sayaç onunla gider ama büyüyüp küçülmez, alt kenara uzaklığı değişmez. side: 0 sol, .5 orta, 1 sağ
function ride(el, at, own, side) {
  const k = at.w / own.w, cut = Math.max(0, (own.h - at.h / k) / 2), b = box(el);
  el.style.transformOrigin = `${own.x + own.w * side - b.x}px ${own.y + own.h - b.y}px`;
  return [{ transform: `translate(0px, ${-cut}px) scale(${1 / k})` }, { transform: REST }];
}
// Kartta da ilanda da olan yazılar: fiyat ve yer. Sözcük sözcük kayar; ilanda yerin adı uzundur (Mah., il), fazla sözcükler yanlarında belirir
const WORDS = [['.meta .price', '.d-top .price'], ['.meta .loc', '.d-main > .loc']];
const texts = el => { const all = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (w.nextNode()) all.push(w.currentNode); return all; };
const key = s => s.replace(/[^\p{L}\p{N}]/gu, '') || s;
const wordsOf = el => texts(el).flatMap(node => [...node.data.matchAll(/\S+/g)].map(m => {
  const range = document.createRange();
  range.setStart(node, m.index);
  range.setEnd(node, m.index + m[0].length);
  const b = range.getBoundingClientRect();
  return { text: m[0], x: b.x, y: b.y + b.height / 2, size: parseFloat(getComputedStyle(node.parentElement).fontSize) };
}));
// from: karttaki sözcükler, el: ilandaki yazı. Dönen: [öge, kareler]
function slide(from, el) {
  const left = [...from], spans = [];
  el.querySelectorAll('bdi').forEach(b => { b.dir = getComputedStyle(b).direction; }); // sözcükler ayrılınca yön kendiliğinden bulunamaz
  for (const node of texts(el)) node.replaceWith(...node.data.split(/(\s+)/).filter(Boolean).map(s => {
    if (!s.trim()) return s;
    const w = Object.assign(document.createElement('span'), { className: 'w', textContent: s });
    spans.push(w);
    return w;
  }));
  const own = spans.map(s => wordsOf(s)[0]), all = [];
  let near = REST;
  spans.forEach((s, n) => {
    const { text, x, y, size } = own[n], i = left.findIndex(f => key(f.text) === key(text));
    if (i < 0) return all.push([s, [{ transform: near, opacity: 0 }, { opacity: 0, offset: .6 }, { transform: REST, opacity: 1 }]]);
    const [f] = left.splice(i, 1), tail = f.text !== text && f.text.startsWith(text) && f.text.slice(text.length);
    near = `translate(${f.x - x}px, ${f.y - y}px) scale(${f.size / size})`;
    all.push([s, [{ transform: near }, { transform: REST }]]);
    if (!tail) return;
    const t = Object.assign(document.createElement('i'), { textContent: tail }); // karttaki virgül
    s.append(t);
    all.push([t, [{ opacity: 1 }, { opacity: 0, offset: .4 }, { opacity: 0 }]]);
  });
  return all;
}
// İki sayfada da olanlar, kart ile ilan arasında. page: fotoğrafı ve yazıları gerçek yerinde duran sayfa ya da onun eşi
function shared(page, l) {
  const gal = $('.gal', page), own = box(gal), dots = $('.dots', gal), count = $('.count', gal);
  return [
    ...(dots ? [[dots, ride(dots, l.photo, own, .5)]] : []),
    ...(count ? [[count, ride(count, l.photo, own, rtl() < 0 ? 0 : 1)]] : []),
    ...(l.words?.flatMap((from, i) => slide(from, $(WORDS[i][1], page))) ?? []),
    [gal, photoAt(l.photo, own)]
  ];
}
const carry = (page, l, out) => shared(page, l).map(([el, frames]) => el.animate(out ? turned(frames) : frames, { ...MOVE, fill: 'both' }));
const turned = frames => frames.toReversed().map(f => f.offset === undefined ? f : { ...f, offset: 1 - f.offset });
const hush = (l, on) => { if (l.words) for (const [, s] of WORDS) $(s, l.page).style.visibility = on ? 'hidden' : ''; };
// Dokununca kayan eş: ilanın galerisi, fiyatı ve yeri, ilandaki yerlerinde. İlan arkada kurulurken bu yoldadır
function twin(doc, tile, img, l) {
  const el = Object.assign(document.createElement('div'), { className: 'copy', inert: true }), gal = Object.assign(document.createElement('div'), { className: 'gal' });
  gal.append(Object.assign(new Image(), { src: img.currentSrc, alt: '', decoding: 'sync' }), ...[...$('.ph', tile).querySelectorAll('.dots, .count, .fav, .tag')].map(x => x.cloneNode(true)));
  el.append(gal);
  if (l.words) {
    const d = $('.d', doc).cloneNode(), main = $('.d-main', doc).cloneNode();
    main.append(...['h1', '.loc'].map(s => $('.d-main > ' + s, doc).cloneNode(true)));
    d.append($('.d-side', doc).cloneNode(true), main);
    el.append(d);
  }
  el.style.top = scrollY + $('.top').offsetHeight + 8 + 'px';
  under.add(el);
  document.body.append(el);
  return el;
}
// İlanın kendisi (l), alttaki sayfanın üstünde belirir ya da söner. out: geri dönülüyor
function blend(m, l, logo, out) {
  const { page } = l, todo = [], play = (el, frames, how) => todo.push([el, frames, how]);
  const name = $('.top .logo', page), text = { duration: out ? 180 : 360, easing: 'ease-out' };
  if (logo) play(name, logoAt(logo, box(name)), LOGO);
  const rest = ['.round.tb', '.sub', '.similar', '.bottom-actions', '.sell-end', '.veil', ...(l.words ? ['.d-top > div', '.d-main > :not(.loc)'] : ['.d-top', '.d-main']), ...(!l.photo ? ['.gal'] : out ? ['.d-badges', '.views'] : [])];
  // Açılırken önce alttaki yazılar kapanır, fiyat ve yer de geçer; yazılar üst üste okunmaz
  for (const el of page.querySelectorAll(rest)) if (seen(el)) {
    const under = l.words && el.matches('.d-main > *, .sub');
    play(el, out ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0 }, { opacity: 0, offset: under ? .55 : .3 }, { opacity: 1 }], under ? { ...text, duration: out ? 110 : 480 } : text);
  }
  for (const [el, frames, how] of todo) m.all.push(el.animate(out ? frames.toReversed() : frames, { fill: 'both', ...how }));
}
function cover(m, l, out) {
  const el = Object.assign(document.createElement('i'), { className: 'cover' });
  el.style.top = scrollY - parseFloat(l.page.style.top) - 100 + 'px';
  l.page.prepend(el);
  m.all.push(el.animate({ opacity: out ? [1, 0] : [0, 1] }, { duration: out ? 260 : 200, easing: 'ease-out', fill: 'both' }));
}
// Masaüstü: fotoğraf büyür, sayfanın kalanı solarak değişir
function morph(from, swap, to) {
  if (from) from.style.viewTransitionName = 'shot';
  const vt = document.startViewTransition(() => {
    if (from) from.style.viewTransitionName = '';
    swap();
    root.style.viewTransitionName = 'none';
    from &&= to();
    if (from) from.style.viewTransitionName = 'shot';
  });
  const m = motion = { all: [], end: () => vt.skipTransition() };
  vt.ready.catch(() => {});
  vt.finished.catch(() => {}).then(() => { if (from) from.style.viewTransitionName = ''; root.style.viewTransitionName = ''; if (motion === m) motion = null; });
}

/* ---------- Açmak ---------- */
let turn = 0;
// push: yeni adım; tarayıcının ileri düğmesinde adım zaten vardır. plain: close'daki gibi
async function open(href, tile, push = true, plain = false) {
  const mine = ++turn, url = new URL(href, location.href), fail = () => { push ? location.href = href : location.reload(); };
  const text = await Promise.race([pageText(href), new Promise(ok => setTimeout(ok, 5000))]);
  if (mine !== turn) return;
  if (!text) return fail();
  stop();
  const sheets = $$('dialog[open]'), last = stack.at(-1);
  sheets.forEach(shut);
  if (push) {
    save();
    history.replaceState({ ...history.state, n: last.n }, '');
    history.scrollRestoration = 'manual';
    history.pushState({ n: last.n + 1, back: last.type === 'liste' || sheets.length > 0 }, '', href);
    history.scrollRestoration = 'manual';
  }
  // Benzer ilanlar destesindeki kartlar eğik durur, oradan fotoğraf kaymaz
  if (tile?.closest('.similar')) tile = null;
  const ph = tile && $('.ph', tile), shots = tile && $('.shots', tile), i = shotIndex(shots), img = tile && $$('img', shots)[i], l = { n: history.state.n, path: url.pathname };
  Object.assign(last, { y: scrollY, side: $('#drawer')?.scrollTop, wide: innerWidth, away: root.classList.contains('away'), logo: box($('.top .logo')), to: l.path, tile });
  l.photo = last.photo = img?.currentSrc && seen(ph) ? box(ph) : null;
  l.words = last.words = l.photo && tile.matches('.card:not(.similar *)') ? WORDS.map(([s]) => wordsOf($(s, tile))) : null; // haritadaki ve benzer ilanlardaki yazı başka renktedir, kaymaz
  stack.push(l);
  // İlan kurulur ve yerine konur; altta kalan sayfa hemen susar
  const doc = new DOMParser().parseFromString(text, 'text/html');
  const add = over => {
    Object.assign(l, read(doc));
    if (over) { l.page.classList.add('over'); l.page.style.top = scrollY + 'px'; l.foot?.classList.add('waiting'); }
    parts(last).forEach(x => under.add(x));
    last.page.before(...parts(l));
    dress(l);
    opened();
    measure();
    mount();
    const gal = $('.gal'), row = $('.shots', gal), big = $$('img', row)[i];
    goToShot(row, i);
    // Büyük fotoğraf inene dek karttaki görünür
    if (l.photo && big && !big.complete) {
      gal.style.background = `center / cover url("${img.currentSrc}")`;
      big.loading = 'eager';
      big.addEventListener('load', () => { gal.style.background = ''; }, { once: true });
    }
    return big;
  };
  const land = () => { hide(last); go(0); away(); foot(); };
  const ready = () => { wake(l); l.page.tabIndex = -1; l.page.focus({ preventScroll: true }); };
  if (plain || reduced()) { add(); land(); return ready(); }
  if (desktop()) return morph(l.photo && ph, () => { if (stack.includes(l)) { add(); land(); ready(); } }, () => $('.gal .shot'));

  let copy;
  const lift = () => { if (copy) { under.delete(copy); copy.remove(); } };
  const clear = () => { removeEventListener('touchstart', l.land); lift(); tile?.classList.remove('gone', 'sent'); last.page.classList.remove('below', 'dim'); };
  const m = motion = { all: [], end: clear };
  // Yarıda geri dönülürse aynı hareket geriye oynar; alttaki sayfa hiç gizlenmediği için kaldığı yerdedir
  l.undo = () => {
    last.page.classList.remove('dim');
    root.classList.toggle('away', last.away);
    motion = { all: m.all, end: () => {
      clear();
      if (!l.page) return;
      drop(l);
      parts(last).forEach(x => under.delete(x));
      dress(last);
      returned();
      mount();
      foot();
    } };
    m.all.forEach(a => a.reverse());
    return motion;
  };
  if (l.photo) {
    copy = twin(doc, tile, img, l);
    tile.classList.add('gone', ...(l.words ? ['sent'] : []));
    m.all.push(...carry(copy, l), ...[...copy.querySelectorAll('.gal > .fav, .gal > .tag')].map(x => x.animate({ opacity: [1, 0] }, { duration: 160, fill: 'both' })));
    await begin(m, m.all);
    await frame();
    await frame();
    if (motion !== m) return;
  }
  // Alttaki sayfa kıpırdamaz; ilan önce onun o anki yerinde, üstünde durur. Hareket bitince (ya da parmak değince) sayfanın kendisi olur
  const big = add(true);
  if (copy) { l.page.classList.add('opening'); hush(l, true); }
  last.page.classList.add('below', 'dim');
  l.land = () => {
    removeEventListener('touchstart', l.land);
    delete l.land;
    delete l.undo;
    l.page.classList.remove('over');
    $('.cover', l.page).remove();
    l.page.style.top = '';
    l.foot?.classList.remove('waiting');
    last.page.classList.remove('below', 'dim');
    tile?.classList.remove('gone', 'sent');
    if (copy) copy.style.top = parseFloat(copy.style.top) - scrollY + 'px';
    land();
  };
  // Eşin yerini ilanın kendisi alır
  const settle = () => { l.land?.(); if (copy) { l.page.classList.remove('opening'); hush(l); $('.d', copy)?.remove(); } };
  m.end = () => { settle(); lift(); ready(); };
  addEventListener('touchstart', l.land, { passive: true });
  const from = m.all.length;
  blend(m, l, last.logo);
  cover(m, l);
  await begin(m, m.all.slice(from));
  if (motion !== m) return;
  root.classList.remove('away'); // logo, alttakinin durumundan başlayıp kaydırırkenki gibi açılır
  if (!await ended(m)) return;
  settle();
  if (copy) {
    await Promise.race([big?.decode().catch(() => {}), new Promise(ok => setTimeout(ok, 600))]);
    if (motion !== m) return;
    m.all = [copy.animate({ opacity: [1, 0] }, { duration: 140, fill: 'both' })];
    if (!await ended(m)) return;
  }
  stop();
}

/* ---------- Geri dönmek ---------- */
// plain: parmakla geri kaydırırken sayfayı Safari kendi oynatır; ikinci bir hareket olmaz
async function close(to, plain) {
  const { undo } = stack.at(-1);
  if (undo && to === stack.length - 2) {
    stack.pop();
    const m = undo();
    if (plain || await ended(m)) stop();
    return;
  }
  stop(); // açılış yarıdaysa ilan yerine oturur
  const l = stack.at(-1), at = stack[to], gal = $('.gal'), i = shotIndex($('.shots', gal)), s = scrollY;
  $$('dialog[open]').forEach(shut);
  for (const x of stack.splice(to + 1)) if (x !== l) drop(x);
  const tile = at.to === l.path && at.photo && at.wide === innerWidth && at.tile.isConnected && seen(gal) && !gal.matches('.on-map, .on-street') ? at.tile : null;
  const show = () => {
    parts(l).forEach(p => under.add(p));
    l.foot?.classList.add('waiting');
    reveal(at);
    dress(at);
    go(at.y);
    if (at.side) $('#drawer').scrollTop = at.side;
    for (const a of at.page.getAnimations({ subtree: true })) if (a.transitionProperty) a.finish(); // logosu beklerken değişti, şimdi oynamasın
    repin();
    returned();
    away();
    mount();
    foot();
    if (tile) showShot($('.shots', tile), i);
  };
  if (plain || reduced() || history.state?.cmp) { show(); return drop(l); }
  if (desktop()) return morph($('.gal .shot'), () => { show(); drop(l); }, () => tile && $('.ph', tile));

  l.photo = tile && at.photo;
  l.words = tile && at.words;
  const m = motion = { all: [], end: () => { show(); drop(l); } };
  l.page.classList.add('leaving');
  if (tile) m.all.push(...carry(l.page, l, true));
  blend(m, l, at.logo, true);
  root.classList.toggle('away', at.away);
  await frame();
  await frame();
  if (motion !== m) return;
  l.page.classList.add('over');
  l.page.style.top = at.y - s + 'px';
  show();
  at.page.classList.add('below');
  tile?.classList.add('gone', ...(l.words ? ['sent'] : []));
  m.end = () => { tile?.classList.remove('gone', 'sent'); at.page.classList.remove('below'); drop(l); };
  const from = m.all.length;
  cover(m, l, true);
  await begin(m, m.all.slice(from));
  if (!await ended(m)) return;
  // Fotoğraf yerine oturunca karttakiyle yumuşakça değişir
  if (tile) {
    tile.classList.remove('gone', 'sent');
    hush(l, true); // karttaki yazı aynı yerde, ikisi birden okunmasın
    m.all.push(gal.animate({ opacity: [1, 0] }, { duration: 140, fill: 'both' }));
    if (!await ended(m)) return;
  }
  stop();
}

/* ---------- Tıklamalar ve geçmiş ---------- */
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const on = s => e.target.closest?.(s);
  const a = on('a[href]'), href = a ? !a.target && !a.hasAttribute('data-lang') && a.href : !on('[data-fav], [data-step]') && on('[data-go]')?.dataset.go;
  if (!href || !isAd(new URL(href, location.href)) || href.includes('#')) return;
  e.preventDefault();
  open(href, on('.card, .mslide'));
});
// Geri düğmesi, ilana listeden (ya da karşılaştırmadan) gelindiyse geri gider. Araya benzer ilanlar girdiyse altta bekleyen listeye döner.
// Altta liste yoksa düğme sıradan bağlantıdır, listeyi açar. back geçmişteki adımda durur, sayfa yenilenince de unutulmaz
document.addEventListener('click', e => {
  if (e.target.closest?.('.leaving')) { e.preventDefault(); e.stopPropagation(); return; } // kapanmakta olan ilana dokunuldu
  if (e.metaKey || e.ctrlKey || e.shiftKey || !e.target.closest?.('[data-back]')) return;
  const last = stack.length - 1, to = history.state?.back ? last - 1 : stack.findLastIndex(l => l.type === 'liste');
  if (!history.state?.back && (to < 0 || to === last)) return;
  e.preventDefault();
  history.go(Math.min(-1, to - last));
}, { capture: true });
addEventListener('popstate', e => {
  const n = history.state?.n, top = stack.at(-1);
  if (n === undefined || n === top.n) return; // sayfanın içindeki bir yere gidildi
  turn++;
  const to = stack.findLastIndex(l => l.n === n);
  if (to >= 0) close(to, e.hasUAVisualTransition);
  else if (n > top.n && isAd(location)) open(location.href, top.to === location.pathname ? top.tile : null, false, e.hasUAVisualTransition);
  else { // yenilenmiş ilandan geri: liste kendi adresinden yüklenir. Kapanırken save ilanın yerini listeninkinin üstüne yazmasın
    const key = placeKey(), y = sessionStorage[key];
    addEventListener('pagehide', () => { if (y) sessionStorage[key] = y; });
    location.reload();
  }
});
