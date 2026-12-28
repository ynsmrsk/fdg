// Sayfa geçişi: ilan, açık sayfanın üstünde açılır. Alttaki sayfa olduğu gibi bekler; geri dönünce yeniden yüklenmez, kaldığı yerde durur.
// Her ilanın kendi adresi ve kendi sayfası vardır (arama motorları, paylaşılan bağlantı, yenileme); burada o sayfa alınıp yerine konur.
// Telefonda ilanın kendi fotoğrafı, fiyatı ve yeri karttaki yerinden kayar. Yalnız transform ve opacity oynar.
// Masaüstünde fotoğraflar ızgarada durduğu için büyümeyi tarayıcı çizer (startViewTransition)
import { $, $$, under, repin, save, placeKey } from './dom.js';
import { away } from './head.js';
import { desktop, reduced, rtl, opened, returned, pageText, shut, shotIndex, goToShot, showShot } from './ui.js';
import { mount } from './deck.js';
import { set as foot } from './foot.js';

// Her şey dokunuşla başlar ve birlikte biter. Logo, kaydırırkenki gibi toplanıp açılır (site.css, .lg --move)
const T = 500, MOVE = { duration: T, easing: 'cubic-bezier(.35, 0, .2, 1)', fill: 'both' }, LOGO = { ...MOVE, easing: 'cubic-bezier(.4, 0, .1, 1)' };
// Beliren ve sönen: hareketin from. ve to. anları arasında (0-1)
const fadeIn = (el, from, to, length = T) => el.animate([{ opacity: 0 }, { opacity: 0, offset: from }, { opacity: 1, offset: to }, { opacity: 1 }], { duration: length, fill: 'both' });
const fadeOut = (el, ms) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in-out', fill: 'both' });
const HEAD = 'title, meta[name=description], meta[name=robots], meta[property], link[rel=canonical], link[rel=alternate], script[type="application/ld+json"]';
const root = document.documentElement;
const isAd = url => url.origin === location.origin && /\/(ilan|listing)\/\d/.test(url.pathname);

/* ---------- Üst üste duran sayfalar ---------- */
const read = doc => ({ top: doc.querySelector('.top'), page: doc.querySelector('.page'), foot: doc.querySelector('.foot'), head: [...doc.head.querySelectorAll(HEAD)], type: doc.body.dataset.page });
// n: geçmişteki adımın sırası; adresle değil onunla bulunur
const stack = [{ ...read(document), top: $('.top').cloneNode(true), n: history.state?.n ?? 0 }];
const parts = l => [l.page, l.foot].filter(Boolean);
// Başlık ve arama bilgileri görünen sayfanınkidir
function dress(l) {
  document.head.querySelectorAll(HEAD).forEach(x => x.remove());
  document.head.append(...l.head);
  document.body.dataset.page = l.type;
}
// Kalkan sayfanın galerisi (React) de kapanır. Daha kurulurken kapatılırsa React hata verir; o zaman kurulması beklenir (Gallery.jsx haber verir).
// Haber bütün kalkmış galerileri birden kapattığı için hepsinin kurulmuş olması gerekir
const starting = new Set();
const shutDown = () => { if (!starting.size) document.dispatchEvent(new Event('astro:after-swap')); };
function drop(l) {
  parts(l).forEach(p => { under.delete(p); p.remove(); });
  const gal = $('.gal', l.page);
  if (gal && !gal.dataset.live && !$('astro-island[ssr]', gal)) { // ssr: kurulmaya hiç başlamamış, sayfada olmadığı için başlamayacak da
    starting.add(gal);
    gal.addEventListener('live', () => { starting.delete(gal); shutDown(); }, { once: true });
  }
  shutDown();
}
const hide = l => parts(l).forEach(x => { under.add(x); x.classList.add('waiting'); });
const reveal = l => parts(l).forEach(x => { under.delete(x); x.classList.remove('waiting'); });
const go = y => scrollTo({ top: y, behavior: 'instant' });
// Telefonda ilan sayfanın başından bir piksel aşağıda açılır: iPhone Safari küçülmüş alt çubuğunu sayfa tam başa (0) gelince büyütür, alttaki düğmeler de onunla yukarı sıçrardı
const TOP = 1;
// Alınan sayfanın içindeki betikler kendiliğinden çalışmaz; galeriyi canlandıranlar yeniden konur
const wake = l => l.page.querySelectorAll('.gal script').forEach(s => s.replaceWith(Object.assign(document.createElement('script'), { textContent: s.textContent })));

/* ---------- Hareket ---------- */
/* Dokununca iki sayfada da olanlar yola çıkar; ağır iş (ilanı kurmak ya da listeyi yeniden göstermek) o yoldayken yapılır.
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
const framed = el => ({ ...box(el), round: parseFloat(getComputedStyle(el).borderTopLeftRadius) }); // kutu ve köşesi
// Fotoğrafın başka kutudaki görünüşü. O kutu daha basıksa (haritadaki kart) fotoğrafın üstü ve altı görünmez, görüntü ezilmez.
// Bunu iki yuvarlak çerçeve yapar: dıştaki (.gal) yukarı kayar, alt köşeler onundur; içteki (.pane, .shots) aşağı kayar, üst köşeler onundur. Kesilen köşe olmaz
const between = (x, y, k = 1) => [{ transform: `translate(${x}px, ${y}px) scale(${k})` }, { transform: REST }];
// round: çerçeveler küçülürken köşeleri de küçülür; bu yüzden köşe, kartta kendi ölçüsünde duracak biçimde yol boyunca değişir. transform'dan
// ayrı canlandırmadır, yoksa tarayıcı ikisini birden ana işe alır ve kayma sayfa kurulurken takılır
// ratio: fotoğrafın kendi eni/boyu. Çerçeveden genişse her kutuda yanlarından başka türlü kırpılır; full (çerçevedeki kırpılmamış eni)
// ile ölçek, yoldayken bir kırpılıştan ötekine geçirir. Yoksa yerine oturunca fotoğraf birden büyür ya da küçülür
function photoAt(at, own, ratio) {
  const k = at.w / own.w, extra = Math.max(0, own.h - at.h / k), flat = extra > 1;
  const full = Math.max(own.w, own.h * ratio), there = Math.max(own.w, (own.h - extra) * ratio);
  return { outer: between(at.x - own.x, at.y - own.y - extra * k, k), inner: flat && between(0, extra), photo: flat && between(0, -extra / 2, there / full), full, round: [{ borderRadius: at.round / k + 'px' }, { borderRadius: own.round + 'px' }] };
}
// Logo: önceki yeri ve boyu
const logoAt = (at, own) => [{ transform: `translate(${rtl() < 0 ? at.r - own.r : at.x - own.x}px, 0px) scale(${at.size / own.size})` }, { transform: REST }];
// Üst çubuk bütün sayfalarda aynı öğedir, yerinden kalkmaz; sayfa değişince bağlantıları ve geri düğmesi değişir. top: o sayfanın çubuğu.
// m varsa logo eski yerinden kayar, geri düğmesi belirir ya da söner; hareket bitince m'siz bir kez daha çağrılır, sönen düğme kalkar
function bar(top, m) {
  const own = $('.top'), logo = $('.logo', own), was = m && box(logo), links = el => [...el.querySelectorAll('a:not(.tb)')], next = links(top);
  const same = (a, b) => { for (const n of ['href', 'aria-current']) b.hasAttribute(n) ? a.setAttribute(n, b.getAttribute(n)) : a.removeAttribute(n); };
  links(own).forEach((a, i) => same(a, next[i]));
  const to = $('.tb', top);
  let tb = $('.tb', own);
  const had = !!tb;
  if (to) {
    if (tb) same(tb, to);
    else $('.row', own).prepend(tb = to.cloneNode(true));
  }
  if (tb) tb.classList.toggle('out', tb.inert = !to);
  if (!m) return void (to || tb?.remove());
  m.all.push(logo.animate(logoAt(was, box(logo)), LOGO));
  if (tb && had !== !!to) m.all.push(to ? fadeIn(tb, .1, .8) : fadeOut(tb, 220));
}
// Fotoğrafın üstünde duran noktalar, sayaç, kalp ve etiket onunla gider ama büyüyüp küçülmez, kenara uzaklığı değişmez. side: 0 sol, .5 orta, 1 sağ; end: 0 üst, 1 alt
function ride(el, at, own, side, end = 1) {
  const b = box(el);
  el.style.transformOrigin = `${own.x + own.w * side - b.x}px ${own.y + own.h * end - b.y}px`;
  return between(0, 0, own.w / at.w);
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
    if (i < 0) return all.push([s, [{ transform: near, opacity: 0 }, { opacity: 0, offset: .4 }, { transform: REST, opacity: 1 }]]);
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
  const gal = $('.gal', page), own = framed(gal), dots = $('.dots', gal), count = $('.count', gal), row = $('.shots', gal), img = $$('img', row || gal)[shotIndex(row)];
  const { outer, inner, photo, full, round } = photoAt(l.photo, own, img.getAttribute('width') / img.getAttribute('height'));
  if (inner && full > own.w) Object.assign(img.style, { width: full + 'px', maxWidth: 'none', margin: `0 ${(own.w - full) / 2}px` });
  // Üstte duranlar (kalp, düğmeler) içteki çerçeveyle gider; eşte zaten onun içindedirler
  const tops = row ? [row, ...$$('.marks, .views', gal)] : [$('.pane', gal)];
  return [
    ...(dots ? [[dots, ride(dots, l.photo, own, .5)]] : []),
    ...(count ? [[count, ride(count, l.photo, own, rtl() < 0 ? 0 : 1)]] : []),
    ...$$('.marks > *', gal).map(x => [x, ride(x, l.photo, own, x.matches('.fav') === rtl() > 0 ? 1 : 0, 0)]),
    ...(l.words?.flatMap((from, i) => slide(from, $(WORDS[i][1], page))) ?? []),
    ...(inner ? [...tops.map(x => [x, inner]), [img, photo]] : []),
    [gal, round],
    [row || $('.pane', gal), round],
    [gal, outer]
  ];
}
const carry = (page, l, out) => shared(page, l).map(([el, frames]) => el.animate(out ? turned(frames) : frames, MOVE));
const turned = frames => frames.toReversed().map(f => f.offset === undefined ? f : { ...f, offset: 1 - f.offset });
const hush = (l, on) => { if (l.words) for (const [, s] of WORDS) $(s, l.page).style.visibility = on ? 'hidden' : ''; };
// Karttaki kalp ve etiket, ilanın fotoğrafının üstünde
function marks(tile, pressed) {
  const el = Object.assign(document.createElement('div'), { className: 'marks', inert: true });
  el.append(...[...$('.ph', tile).querySelectorAll('.fav, .tag')].map(x => x.cloneNode(true)));
  if (pressed) $('.fav', el)?.setAttribute('aria-pressed', pressed);
  return el;
}
// Dokununca kayan eş: ilanın galerisi, fiyatı ve yeri, ilandaki yerlerinde. İlan arkada kurulurken bu yoldadır
function twin(m, doc, l, tile, img) {
  const el = Object.assign(document.createElement('div'), { className: 'copy', inert: true });
  if (l.photo) {
    const gal = Object.assign(document.createElement('div'), { className: 'gal' }), pane = Object.assign(document.createElement('div'), { className: 'pane' });
    pane.append(Object.assign(new Image(), { src: img.currentSrc, alt: '', decoding: 'sync', width: img.naturalWidth, height: img.naturalHeight }), marks(tile));
    gal.append(pane, ...[...$('.ph', tile).querySelectorAll('.dots, .count')].map(x => x.cloneNode(true)));
    el.append(gal);
    if (l.words) {
      const d = $('.d', doc).cloneNode(), main = $('.d-main', doc).cloneNode();
      main.append(...['h1', '.loc'].map(s => $('.d-main > ' + s, doc).cloneNode(true)));
      d.append($('.d-side', doc).cloneNode(true), main);
      el.append(d);
    }
  }
  el.style.top = scrollY - TOP + 'px';
  under.add(el);
  document.body.append(el);
  if (l.photo) m.all.push(...carry(el, l), fadeOut($('.marks', el), 160));
  return el;
}
// Eşin kartta olmayanları: fotoğrafın üstündeki düğmeler belirir
function dressUp(m, doc, copy, tile) {
  const gal = $('.gal', copy), tag = gal && $('.tag[data-new]', tile);
  if (gal) for (const x of $('.gal', doc).querySelectorAll('.d-badges, .views')) {
    const own = x.cloneNode(true);
    own.querySelectorAll('[data-new]').forEach(b => { b.hidden = !tag || tag.hidden; });
    (x.matches('.views') ? $('.pane', gal) : gal).append(own);
    m.all.push(fadeIn(own, .25, .9));
  }
}
// Yazılar, düğmeler: ilanda olup kartta olmayanlar. Fiyat ve yer önce üstlerinden geçer, yazılar üst üste okunmaz
const others = l => {
  const all = s => [...l.page.querySelectorAll(s)], shown = s => all(s).filter(seen);
  return { under: shown(l.words ? '.d-main > :not(.loc), .sub' : '.d-main, .sub'), rest: [...shown(`.similar, .bottom-actions, .sell-end, .veil, ${l.words ? '.d-top > div' : '.d-top'}`), ...(l.photo ? [] : shown('.gal'))], tools: all('.gal > .d-badges, .gal .views') };
};
// Sayfanın zemini, iki sayfanın arasında
function cover(m, ms, out) {
  const el = Object.assign(document.createElement('i'), { className: 'cover' });
  el.style.top = scrollY - 100 + 'px';
  document.body.append(el);
  m.all.push(el.animate({ opacity: out ? [1, 0] : [0, 1] }, { duration: ms, easing: 'ease-out', fill: 'both' }));
  return el;
}
// Bekleyen sayfanın ekranda olmayan kartları: geri dönerken yalnız görünenler çizilir, kalanı hareket bitince
const far = l => { for (const x of l.page.querySelectorAll('.card, .sell-end')) { const b = x.getBoundingClientRect(); x.classList.toggle('far', b.bottom < -40 || b.top > innerHeight + 40); } };
const whole = l => l.page.querySelectorAll('.far').forEach(x => x.classList.remove('far'));
// Fotoğrafın dört köşesi: kartta çerçevenin, ilanda resmin kendisinindir
const corners = el => { const s = getComputedStyle(el.matches('.shot') ? $('img', el) : el); return ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(c => s[`border${c}Radius`]).join(' '); };
// Masaüstü: fotoğraf büyür, sayfanın kalanı solarak değişir. Yoldayken köşeler fotoğrafın çerçevesinindir (site.css, corners)
function morph(from, swap, to) {
  const mark = (el, side) => { el.style.viewTransitionName = 'shot'; root.style.setProperty(side, corners(el)); };
  if (from) mark(from, '--from');
  root.classList.add('morph');
  const vt = document.startViewTransition(() => {
    if (from) from.style.viewTransitionName = '';
    swap();
    root.style.viewTransitionName = 'none';
    from &&= to();
    if (from) mark(from, '--to');
  });
  const m = motion = { all: [], end: () => vt.skipTransition() };
  vt.ready.catch(() => {});
  vt.finished.catch(() => {}).then(() => { if (from) from.style.viewTransitionName = ''; root.style.viewTransitionName = ''; if (motion === m || !motion) root.classList.remove('morph'); if (motion === m) motion = null; });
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
  Object.assign(last, { y: scrollY, side: $('#drawer')?.scrollTop, wide: innerWidth, away: root.classList.contains('away'), to: l.path, tile });
  l.photo = last.photo = img?.currentSrc && seen(ph) ? framed(ph) : null;
  l.words = last.words = l.photo && tile.matches('.card:not(.similar *)') ? WORDS.map(([s]) => wordsOf($(s, tile))) : null; // haritadaki ve benzer ilanlardaki yazı başka renktedir, kaymaz
  stack.push(l);
  // İlan kurulur ve yerine konur; altta kalan sayfa hemen susar
  const doc = new DOMParser().parseFromString(text, 'text/html');
  l.top = $('.top', doc);
  const add = over => {
    Object.assign(l, read(doc));
    if (over) { l.page.classList.add('over'); l.page.style.top = scrollY - TOP + 'px'; l.foot?.classList.add('waiting'); }
    parts(last).forEach(x => under.add(x));
    last.page.before(...parts(l));
    dress(l);
    opened();
    mount();
    const row = $('.gal .shots'), big = $$('img', row)[i];
    goToShot(row, i);
    // Büyük fotoğraf inene dek karttaki görünür
    if (l.photo && big && !big.complete) {
      row.style.background = `center / cover url("${img.currentSrc}")`;
      big.loading = 'eager';
      big.addEventListener('load', () => { row.style.background = ''; }, { once: true });
    }
    return big;
  };
  const land = () => { hide(last); go(desktop() ? 0 : TOP); away(); foot(); };
  const ready = () => { wake(l); l.page.tabIndex = -1; l.page.focus({ preventScroll: true }); };
  if (plain || reduced()) { bar(l.top); add(); land(); return ready(); }
  if (desktop()) return morph(l.photo && ph, () => { if (stack.includes(l)) { bar(l.top); add(); land(); ready(); } }, () => $('.gal .shot'));

  // Kart dokunulan karede yola çıkar. Zemin, logo ve düğmeler iki kare sonra katılır, hepsi birlikte biter: aynı karede hepsi dokunuşu geciktiriyordu
  const m = motion = { all: [] }, copy = twin(m, doc, l, tile, img);
  let back;
  const clear = () => { removeEventListener('touchstart', l.land); under.delete(copy); copy.remove(); back?.remove(); tile?.classList.remove('gone', 'sent'); last.page.classList.remove('below', 'dim'); };
  m.end = clear;
  // Yarıda geri dönülürse aynı hareket geriye oynar; alttaki sayfa hiç gizlenmediği için kaldığı yerdedir
  l.undo = () => {
    last.page.classList.remove('dim');
    root.classList.toggle('away', last.away);
    const tb = $('.top .tb');
    if (tb) tb.inert = true; // sönerken basılmaz
    motion = { all: m.all, end: () => {
      clear();
      bar(last.top);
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
  if (l.photo) tile.classList.add('gone', ...(l.words ? ['sent'] : []));
  if (m.all.length) {
    await begin(m, m.all);
    await frame();
    await frame();
    if (motion !== m) return;
  }
  const first = m.all.length;
  back = cover(m, l.photo ? 300 : 460); // kayan fotoğraf yoksa yeni sayfa gelene dek ekran boş kalmasın
  dressUp(m, doc, copy, tile);
  last.page.classList.add('below', 'dim');
  bar(l.top, m);
  root.classList.remove('away');
  await begin(m, m.all.slice(first));
  if (motion !== m) return;
  await frame();
  await frame();
  if (motion !== m) return;
  // Alttaki sayfa kıpırdamaz; ilan önce onun o anki yerinde, üstünde durur. Hareket bitince (ya da parmak değince) sayfanın kendisi olur
  const big = add(true);
  if (l.photo) l.page.classList.add('carried');
  hush(l, true);
  l.land = () => {
    removeEventListener('touchstart', l.land);
    delete l.land;
    delete l.undo;
    far(last);
    l.page.classList.remove('over');
    back.remove();
    l.page.style.top = '';
    l.foot?.classList.remove('waiting');
    last.page.classList.remove('below', 'dim');
    tile?.classList.remove('gone', 'sent');
    copy.style.top = parseFloat(copy.style.top) - scrollY + TOP + 'px';
    land();
  };
  // Eşin yerini ilanın kendisi alır
  const settle = () => { l.land?.(); l.page.classList.remove('carried'); hush(l); copy.classList.add('done'); };
  m.end = () => { settle(); clear(); ready(); };
  addEventListener('touchstart', l.land, { passive: true });
  const from = m.all.length, late = m.all[0].currentTime ?? 0, length = Math.max(200, T - late), at = t => Math.max(0, Math.min(.9, (t * T - late) / length)), { under: slow, rest } = others(l);
  m.all.push(...slow.map(x => fadeIn(x, at(.5), 1, length)), ...rest.map(x => fadeIn(x, at(l.photo ? .3 : .1), 1, length)));
  await begin(m, m.all.slice(from));
  if (!await ended(m)) return;
  settle();
  if (l.photo) {
    await Promise.race([big?.decode().catch(() => {}), new Promise(ok => setTimeout(ok, 600))]);
    if (motion !== m) return;
    m.all.push(copy.animate({ opacity: [1, 0] }, { duration: 140, fill: 'both' }));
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
    for (const a of at.page.getAnimations({ subtree: true })) if (a.transitionProperty) a.finish(); // beklerken değişenler şimdi oynamasın
    repin();
    returned();
    away();
    mount();
    foot();
    if (tile) showShot($('.shots', tile), i);
  };
  if (plain || reduced() || history.state?.cmp) { whole(at); bar(at.top); show(); return drop(l); }
  if (desktop()) return morph($('.gal .shot'), () => { whole(at); bar(at.top); show(); drop(l); }, () => tile && $('.ph', tile));

  l.photo = tile && at.photo;
  l.words = tile && at.words;
  const m = motion = { all: [], end: () => { whole(at); bar(at.top); show(); drop(l); } }, { under: quick, rest, tools } = others(l);
  l.page.classList.add('leaving');
  if (tile) {
    const own = marks(tile, $('[data-fav]', l.page)?.getAttribute('aria-pressed'));
    gal.append(own);
    m.all.push(...carry(l.page, l, true), fadeIn(own, .3, .9), ...tools.map(x => fadeOut(x, 180)));
  }
  // İlanın yazıları alttaki sayfa hazır olunca, onunla aynı anda çözülür: dokununca sönseydi yavaş telefonda arada boş ekran kalırdı.
  // Kayan fiyat ve yerin üstünden geçtiği yazılar beklemez, üst üste okunmasınlar
  const melt = l.words ? rest : [...quick, ...rest];
  if (l.words) m.all.push(...quick.map(x => fadeOut(x, 130)));
  bar(at.top, m);
  root.classList.toggle('away', at.away);
  await frame();
  await frame();
  if (motion !== m) return;
  l.page.classList.add('over');
  l.page.style.top = at.y - s + 'px';
  show();
  at.page.classList.add('below', 'dim');
  tile?.classList.add('gone', ...(l.words ? ['sent'] : []));
  const from = m.all.length, back = cover(m, 260, true);
  m.all.push(...melt.map(x => fadeOut(x, 180)));
  m.end = () => { tile?.classList.remove('gone', 'sent'); at.page.classList.remove('below', 'dim'); back.remove(); whole(at); bar(at.top); drop(l); };
  await begin(m, m.all.slice(from));
  at.page.classList.remove('dim');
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
