// Alt bilgi ekrana girdikçe sayfa bir kart gibi küçülür: iki yanda aynı boşluk açılır, üst çubuk yukarı çekilir.
// Safari'nin sondaki esnemesinde küçülme de sürer ve onunla geri gelir. Safari hızlı kaydırmada yeri saniyede
// yaklaşık 10 kez bildirir; kısa bir yay aradaki kareleri doldurur. Fare tekerleği basamaklı olduğundan yay orada daha yumuşaktır.
const touch = matchMedia('(pointer: coarse)').matches, W = touch ? 24 : 14;
// Hareketi azalt açıksa kart küçülmez, yalnız Safari çubuğunun altındaki renk alt bilgiye uyar
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let page, foot, top, k = 0, h = 0, x = 0, v = 0, t0 = 0, raf = 0;
function target() {
  if (!foot?.offsetHeight) return 0;
  const f = foot.getBoundingClientRect(), range = Math.min(f.height, innerHeight * .6);
  const over = Math.max(0, innerHeight - f.bottom); // Safari'nin esneme payı
  return Math.min(1, Math.max(0, (innerHeight - f.top) / range - over / range)) + Math.min(.6, over / range);
}
function draw() {
  document.documentElement.classList.toggle('at-foot', x > 1e-4);
  if (still) return;
  // Üst çubuk kart küçülürken yukarı çekilir; durum çubuğunun arkasında düz renkli şerit kalmaz
  top.style.translate = x < 1e-4 ? '' : `0 ${-130 * Math.min(1, x * 1.6)}%`;
  // Safari durum çubuğunu ekrana yapışan öğenin rengine boyar ve ancak öğe düzenden çıkınca bırakır; yeri boşlukla korunur
  const off = touch && x > .62;
  if (off !== (top.style.display === 'none')) {
    page.style.paddingTop = off ? top.offsetHeight + 'px' : '';
    top.style.display = off ? 'none' : '';
  }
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
  page = document.querySelector('.page');
  foot = document.querySelector('.foot');
  top = document.querySelector('.top');
  if (!foot) return void document.documentElement.classList.remove('at-foot');
  size();
  x = target(); v = 0;
  draw();
  watch.observe(page);
}
addEventListener('scroll', update, { passive: true });
addEventListener('resize', () => { size(); update(); });
document.addEventListener('astro:page-load', set);
