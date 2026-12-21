// Sayfanın son yarım ekranında sayfa küçülür. Hedef kaydırmayla doğrusal değişir; ölçek ona
// Safari'nin esneme dönüşüyle aynı yayla ulaşır: kritik sönümlü, ω = 12.5/sn (yaklaşık 0.5 sn).
// Adım kesin çözümle atılır, 60 ve 120 Hz ekranda aynı hızda çalışır. Yalnız hareket sürerken çalışır.
const W = 12.5;
let page, foot, k, to = 0, x = 0, v = 0, t0 = 0, raf = 0;
const target = () => foot?.offsetHeight ? Math.min(1, Math.max(0, 1 - (foot.getBoundingClientRect().bottom - innerHeight) / (innerHeight / 2))) : 0;
const draw = () => { page.style.scale = x > 1e-4 ? 1 - k * x : ''; };
const tick = t => {
  const dt = Math.min(Math.max(t - t0, 0), 50) / 1000, d = x - to, a = v + W * d, e = Math.exp(-W * dt); t0 = t;
  x = to + (d + a * dt) * e;
  v = (v - W * a * dt) * e;
  if (Math.abs(to - x) < 1e-4 && Math.abs(v) < 1e-3) { x = to; v = 0; raf = 0; page.style.willChange = ''; }
  else raf = requestAnimationFrame(tick);
  draw();
};
const update = () => {
  to = target();
  if (raf || to === x) return;
  page.style.willChange = 'scale';
  t0 = performance.now();
  raf = requestAnimationFrame(tick);
};
const size = () => { k = Math.min(.032, Math.max(.02, innerWidth / 45000)); };
const set = () => {
  cancelAnimationFrame(raf); raf = 0;
  page = document.querySelector('.page');
  foot = document.querySelector('.foot');
  size();
  x = to = target(); v = 0;
  if (page) { page.style.willChange = ''; draw(); }
};
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', () => { size(); update(); }); // iOS araç çubuğu kayarken yay kesilmesin
  document.addEventListener('astro:page-load', set);
}
