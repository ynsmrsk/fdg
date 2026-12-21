// Sayfanın son ~400 pikselinde sayfa küçülür (vladsavruk.com gibi). Hedef kaydırmayla doğrusal,
// ölçek ona Motion'ın useSpring yayıyla ulaşır (sertlik 100, sönüm 30): sekmez, yumuşak oturur.
// Aralık sayfa açılınca bir kez ölçülür; iOS araç çubuğu açılıp kapanınca değişmez, zıplama olmaz.
const K = 100, C = 30, H = 1 / 240;
let page, foot, k, range, to = 0, x = 0, v = 0, t0 = 0, raf = 0, w = 0;
const target = () => foot ? Math.min(1, Math.max(0, 1 - (foot.getBoundingClientRect().bottom - innerHeight) / range)) : 0;
const draw = () => { page.style.scale = x > 1e-4 ? 1 - k * x : ''; };
const tick = t => {
  for (let dt = Math.min(Math.max(t - t0, 0), 50) / 1000; dt > 0; dt -= H) {
    const h = Math.min(H, dt);
    v += (K * (to - x) - C * v) * h;
    x += v * h;
  }
  t0 = t;
  if (Math.abs(to - x) < 1e-3 && Math.abs(v) < 1e-2) { x = to; v = 0; raf = 0; } else raf = requestAnimationFrame(tick);
  draw();
};
const update = () => {
  to = target();
  if (raf || to === x) return;
  t0 = performance.now();
  raf = requestAnimationFrame(tick);
};
const size = () => {
  w = innerWidth;
  k = Math.min(.032, Math.max(.02, w / 45000));
  range = Math.min(400, Math.round(innerHeight / 2));
};
const set = () => {
  cancelAnimationFrame(raf); raf = 0;
  page = document.querySelector('.page');
  foot = document.querySelector('.foot');
  if (!foot) return;
  size();
  x = to = target(); v = 0;
  draw();
};
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', () => { if (foot && innerWidth !== w) { size(); update(); } });
  document.addEventListener('astro:page-load', set);
}
