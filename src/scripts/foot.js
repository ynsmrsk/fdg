// Alt bilgi ekrana girdikçe sayfa bir kart gibi küçülür: iki yanda aynı boşluk açılır.
// Safari'nin sondaki esnemesinde küçülme de sürer ve onunla geri gelir. Safari hızlı kaydırmada yeri saniyede
// yaklaşık 10 kez bildirir; kısa bir yay aradaki kareleri doldurur. Fare tekerleği basamaklı olduğundan yay orada daha yumuşaktır.
import { $ } from './dom.js';

const touch = matchMedia('(pointer: coarse)').matches, W = touch ? 24 : 14;
// Hareketi azalt açıksa kart küçülmez
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let page, foot, k = 0, h = 0, x = 0, v = 0, t0 = 0, raf = 0;
function target() {
  if (!foot?.offsetHeight) return 0;
  const f = foot.getBoundingClientRect(), range = Math.min(f.height, innerHeight * .6);
  const over = Math.max(0, innerHeight - f.bottom); // Safari'nin esneme payı
  return Math.min(1, Math.max(0, (innerHeight - f.top) / range - over / range)) + Math.min(.6, over / range);
}
function draw() {
  document.documentElement.classList.toggle('at-foot', x > 1e-4);
  if (still) return;
  if (x < 1e-4) { page.style.transform = page.style.transformOrigin = ''; return; }
  // Küçülme ekranın üst kenarından olur; ne kadar uzun olursa olsun her sayfada aynı görünür
  page.style.transformOrigin = `50% ${h - foot.getBoundingClientRect().top}px`;
  page.style.transform = `scale(${1 - k * x})`;
}
function tick(t) {
  const to = target();
  const dt = Math.min(Math.max(t - t0, 0), 50) / 1000, d = x - to, a = v + W * d, e = Math.exp(-W * dt); t0 = t;
  x = to + (d + a * dt) * e;
  v = (v - W * a * dt) * e;
  if (Math.abs(to - x) < 1e-4 && Math.abs(v) < 1e-3) { x = to; v = 0; raf = 0; } else raf = requestAnimationFrame(tick);
  draw();
}
function update() {
  if (!page || !foot) return;
  if (raf || target() === x) return void (x && !raf && draw());
  t0 = performance.now();
  raf = requestAnimationFrame(tick);
}
function size() {
  if (!page) return;
  // Yanlarda telefonda 14, geniş ekranda 32 piksel
  k = 2 * Math.min(32, Math.max(14, innerWidth * .025)) / innerWidth;
  h = page.offsetHeight;
}
const watch = new ResizeObserver(() => { size(); update(); });
function set() {
  cancelAnimationFrame(raf); raf = 0;
  watch.disconnect();
  page = $('.page');
  foot = $('.foot');
  if (!foot) return void document.documentElement.classList.remove('at-foot');
  size();
  x = target(); v = 0;
  draw();
  watch.observe(page);
}
addEventListener('scroll', update, { passive: true });
addEventListener('resize', () => { size(); update(); });
for (const type of ['astro:page-load', 'fdg:landed']) document.addEventListener(type, set);
// İlan kartına dönerken (layer.js) altbilgi yoktur; liste yerine oturunca yeniden kurulur
document.addEventListener('fdg:return', () => { cancelAnimationFrame(raf); raf = x = v = 0; watch.disconnect(); page = foot = null; document.documentElement.classList.remove('at-foot'); });
