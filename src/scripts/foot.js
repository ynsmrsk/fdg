// Sayfanın son yarım ekranında sayfa küçülür. Hedef kaydırmayla doğrusal değişir,
// ölçek ona bir yayla (sertlik 100, sönüm 20) gecikerek ulaşır. Yalnız hareket sürerken çalışır.
let page, foot, k, to = 0, x = 0, v = 0, t0 = 0, raf = 0;
const target = () => foot?.offsetHeight ? Math.min(1, Math.max(0, 1 - (foot.getBoundingClientRect().bottom - innerHeight) / (innerHeight / 2))) : 0;
const draw = () => { page.style.scale = x > 1e-4 ? 1 - k * x : ''; };
const tick = t => {
  const dt = Math.min(Math.max(t - t0, 0), 50) / 1000; t0 = t;
  v += (100 * (to - x) - 20 * v) * dt;
  x += v * dt;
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
const set = () => {
  cancelAnimationFrame(raf); raf = 0;
  page = document.querySelector('.page');
  foot = document.querySelector('.foot');
  k = Math.min(.032, Math.max(.02, innerWidth / 45000));
  x = to = target(); v = 0;
  if (page) { page.style.willChange = ''; draw(); }
};
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', set);
  document.addEventListener('astro:page-load', set);
}
