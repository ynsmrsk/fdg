// Aşağı kaydırınca üstteki yüzen düğmeler biraz küçülür, yukarı kaydırınca yaylanarak geri büyür
let y0 = 0;
const root = document.documentElement;
// Liste sayfasında telefonda sayfanın başı haritadır; liste filtrelerin altına varana dek kaydırılmış sayılmaz
const top0 = () => innerWidth < 900 ? Math.max(0, (document.querySelector('#drawer')?.offsetTop ?? 0) - 112) : 0;
addEventListener('scroll', () => {
  // Safari'nin baştaki ve sondaki esnemesi yön sayılmaz
  const y = Math.max(Math.min(scrollY, root.scrollHeight - innerHeight) - top0(), 0);
  if (y < 24) root.classList.remove('slim');
  else if (Math.abs(y - y0) < 8) return;
  else root.classList.toggle('slim', y > y0);
  y0 = y;
}, { passive: true });

// Sayfanın ya da ilan listesinin başından ayrılınca logo FDG'ye toplanır
// Çok dar ekranda geri düğmesinin yanına tam ad sığmaz, hep kısa durur
const away = () => root.classList.toggle('away', (innerWidth < 375 && !!document.querySelector('.round.tb')) || Math.max(scrollY - top0(), document.querySelector('#drawer')?.scrollTop ?? 0) > 24);
document.addEventListener('scroll', away, { capture: true, passive: true });
document.addEventListener('astro:after-swap', away);
document.addEventListener('astro:page-load', () => { y0 = Math.max(scrollY, 0); root.classList.remove('slim'); away(); });
// Farede üstüne gelince tam ad açılır; kısa bir gecikme yoldan geçen fareyi saymaz
let over;
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const l = e.target.closest?.('.top .logo');
  clearTimeout(over);
  if (l) over = setTimeout(() => l.classList.add('open'), 60);
  else document.querySelector('.top .logo.open')?.classList.remove('open');
});
// Telefondaki menü bütün ekranı kaplar; açıkken arkadaki sayfaya klavyeyle de geçilmez
document.addEventListener('toggle', e => {
  if (e.target.matches('.mnu')) document.querySelectorAll('main, .foot, .sell-end').forEach(x => { x.inert = e.target.open; });
}, { capture: true });
matchMedia('(min-width: 900px)').addEventListener('change', () => { const m = document.querySelector('.mnu[open]'); if (m) { m.classList.remove('show'); m.open = false; } });
// <details> kapanınca içeriği hemen gizlenir; kapanış canlandırması bitsin diye open sonra kalkar. Yarıda yeniden basılırsa olduğu yerden döner
let shut;
export function menu(m, on) {
  clearTimeout(shut);
  if (on) {
    m.open = true;
    m.offsetWidth; // başlangıç durumu çizilsin
    m.classList.add('show');
    return;
  }
  m.classList.remove('show');
  shut = setTimeout(() => {
    const page = document.querySelector('.page'), at = page.style.transform;
    m.open = false;
    // Alt bilgide küçülmüş sayfa eski boyuna sıçramadan döner
    if (at) page.animate([{ transform: 'none' }, { transform: at }], { duration: 220, easing: 'ease-out' });
  }, 620);
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('.mnu summary');
  if (!b) return;
  e.preventDefault();
  menu(b.parentElement, !b.parentElement.classList.contains('show'));
});

// Logonun rengi arkasındakine uyar: fotoğrafın o köşesi koyuysa krem, açıksa marka yeşili. Harita her temada açık renktir
const dot = Object.assign(document.createElement('canvas'), { width: 6, height: 3 }).getContext('2d', { willReadFrequently: true });
function behind(l) {
  const r = l.getBoundingClientRect(), w = Math.min(r.width, 44), x = root.dir === 'rtl' ? r.right - w : r.left, y = r.top + r.height / 2;
  const under = document.elementsFromPoint(x + w / 2, y);
  if (under.some(e => e.closest('.leaflet-container'))) return 'light';
  const img = under.find(e => e.tagName === 'IMG');
  if (!img?.naturalWidth) return '';
  // object-fit: cover, ortalı
  const b = img.getBoundingClientRect(), k = Math.max(b.width / img.naturalWidth, b.height / img.naturalHeight);
  const sx = (x - b.left - (b.width - img.naturalWidth * k) / 2) / k, sy = (y - 8 - b.top - (b.height - img.naturalHeight * k) / 2) / k;
  try {
    dot.clearRect(0, 0, 6, 3);
    dot.drawImage(img, sx, sy, w / k, 16 / k, 0, 0, 6, 3);
    const d = dot.getImageData(0, 0, 6, 3).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
    return sum / 18 < 135 ? 'dark' : 'light';
  } catch { return 'dark'; }
}
let look = 0;
const adapt = () => { look ||= requestAnimationFrame(() => { look = 0; const l = document.querySelector('.top .logo'); if (l) l.dataset.on = behind(l); }); };
document.addEventListener('scroll', adapt, { capture: true, passive: true });
document.addEventListener('load', adapt, { capture: true });
addEventListener('resize', adapt);
document.addEventListener('astro:page-load', adapt);
