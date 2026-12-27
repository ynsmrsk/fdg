import { $, clamp, desktop, reduced, rtl } from './ui.js';

/* Benzer ilanlar, telefonda üst üste duran kart destesi (hareket: molly.studio).
   Orada bütün kartlar tek bir ilerleme sayısından çizilir; hızlı ters kaydırış o sayıyı geri sarar ve giden kart geri gelir.
   Burada her kaydırışın kendi uçuşu vardır: gönderilen kart yoluna devam eder, yeni kaydırış hep o an üstteki kartı tutar. */
const FULL = 400;   // bir kart için parmağın yolu (px)
const SIDE = 280;   // kart en çok bu kadar yana açılır, sonra alta girer
const last = {};    // sayfa -> üstteki kart; geri gelince deste aynı yerde açılır

let deck, cards = [], base = 0, flights = [], raf = 0, time = 0, press = null, moved = false;
const top = () => base + flights.reduce((s, f) => s + f.to, 0);

function draw() {
  const dir = rtl();
  let at = base, order = base; // derinlik kesintisiz, üstteki kart ise en açıktayken değişir
  for (const f of flights) { at += f.d; if (Math.abs(f.d) >= .5) order += Math.sign(f.d); }
  deck.classList.add('live');
  cards.forEach((c, k) => {
    const deg = k - at;
    let x = 0;
    for (const f of flights) if (f.k === k) x -= Math.sign(f.d) * SIDE * 2 * Math.min(Math.abs(f.d), 1 - Math.abs(f.d));
    c.style.transform = `perspective(300px) translate3d(${dir * x}px, 0, ${-45 * Math.abs(deg)}px) rotate(${dir * 2 * deg}deg) translateX(${dir * 33 * deg}px) rotate(${dir * 8 * x / SIDE}deg) rotateY(${dir * 10 * x / SIDE}deg)`;
    // En üstte parmağın kartı, altında sırası en yakın olan: geri çekerken dönen kart ötekilerin önündedir
    c.style.zIndex = k === order ? 999 : 900 - Math.round(100 * Math.abs(deg));
    c.classList.toggle('front', k === order);
  });
}

function frame(now) {
  const step = Math.min(64, now - time) / (1000 / 60);
  time = now;
  for (const f of flights) if (!f.held) f.d += (f.to - f.d) * (1 - (1 - 1 / f.ease) ** step); // 60 ve 120 Hz'de aynı hız
  flights = flights.filter(f => {
    if (f.held || Math.abs(f.to - f.d) > .0005) return true;
    base += f.to;
  });
  draw();
  raf = flights.length ? requestAnimationFrame(frame) : 0;
}
function run() {
  if (raf) return;
  time = performance.now();
  raf = requestAnimationFrame(frame);
}
function show(k) {
  cancelAnimationFrame(raf);
  raf = 0; flights = []; base = k;
  last[location.pathname] = k;
  draw();
}

function down(e) {
  moved = false;
  if (desktop() || press || !e.isPrimary || e.button) return;
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
}
function move(e) {
  if (press?.id !== e.pointerId) return;
  if (!press.f) {
    const dx = e.clientX - press.x, dy = e.clientY - press.y;
    if (Math.abs(dx) < 4 || Math.abs(dx) <= Math.abs(dy)) return;
    // Yerine dönmekte olan kart yakalanır; gönderilmiş kart yakalanmaz
    let f = flights.at(-1);
    if (!f || f.to) flights.push(f = { k: top(), d: 0, to: 0 });
    f.held = moved = true;
    // Yavaş telefonda çabuk bir fiske tek harekette gelebilir: yol, parmağın değdiği andan başlar
    Object.assign(press, { f, x: press.x + 4 * Math.sign(dx), from: f.d, path: [[press.t, f.d]] });
    deck.setPointerCapture(e.pointerId);
  }
  const { f } = press;
  f.d = clamp(press.from - rtl() * (e.clientX - press.x) / FULL, Math.max(-1, -f.k), Math.min(1, cards.length - 1 - f.k));
  press.path.push([e.timeStamp, f.d]);
  run();
}
function up(e) {
  if (press?.id !== e.pointerId) return;
  const { f, path } = press;
  press = null;
  if (!f) return;
  // Son hareketin yönü kartın nereye gideceğini, hızı ne kadar çabuk gideceğini belirler; bırakmadan önceki kısa duraklama yönü silmez
  const b = path.at(-1), a = path.find((p, i) => b[0] - p[0] < 100 || i === path.length - 2);
  const v = e.timeStamp - b[0] < 250 ? clamp((b[1] - a[1]) / Math.max(.008, (b[0] - a[0]) / 1000) / 6, -1, 1) : 0; // en hızlı: saniyede 6 kart
  f.held = false;
  f.to = clamp(Math.round(f.d + Math.sign(v) / 2), Math.max(-1, -f.k), Math.min(1, cards.length - 1 - f.k)) || 0;
  f.ease = reduced() ? 1 : 9 - 6 * Math.abs(v);
  last[location.pathname] = top();
  run();
}
// Sürükledikten sonra gelen tıklama ilanı açmaz; arkadan görünen karta dokununca o kart öne gelir
function click(e) {
  if (desktop()) return;
  const k = cards.indexOf(e.target.closest('.card')), n = top();
  if (!moved && (k === n || k < 0 || !e.detail)) return;
  e.preventDefault();
  e.stopPropagation();
  if (moved) return;
  flights.push({ k: n, d: 0, to: Math.sign(k - n), ease: reduced() ? 1 : 6 });
  last[location.pathname] = top();
  run();
}
// Klavyeyle gezerken odaklanan kart öndedir
function focus(e) {
  const k = cards.indexOf(e.target.closest('.card'));
  if (!desktop() && k >= 0 && k !== top() && e.target.matches(':focus-visible')) show(k);
}
// Pencere masaüstü genişliğine geçince deste yeniden düz sıradır
function reset() {
  press = null;
  show(top());
  if (desktop()) for (const c of cards) c.style.transform = c.style.zIndex = '';
}

function mount() {
  const el = $('.deck');
  if (el === deck) return;
  cancelAnimationFrame(raf);
  deck = el; raf = 0; flights = []; press = null; base = 0; cards = [];
  if (!deck) return;
  cards = [...deck.querySelectorAll('.card')];
  base = Math.min(last[location.pathname] || 0, cards.length - 1);
  deck.addEventListener('pointerdown', down);
  deck.addEventListener('pointermove', move);
  deck.addEventListener('pointerup', up);
  deck.addEventListener('pointercancel', up);
  deck.addEventListener('click', click, true);
  deck.addEventListener('focusin', focus);
  deck.addEventListener('dragstart', e => { if (!desktop()) e.preventDefault(); });
  if (!desktop()) draw();
}
matchMedia('(min-width: 900px)').addEventListener('change', () => { if (deck) reset(); });
document.addEventListener('astro:after-swap', mount);
document.addEventListener('astro:page-load', mount);
document.addEventListener('fdg:landed', mount);
