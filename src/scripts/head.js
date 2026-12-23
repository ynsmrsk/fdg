const root = document.documentElement;
// Liste sayfasında telefonda sayfanın başı haritadır; liste filtrelerin altına varana dek kaydırılmış sayılmaz
const top0 = () => innerWidth < 900 ? Math.max(0, (document.querySelector('#drawer')?.offsetTop ?? 0) - 112) : 0;

// Sayfanın ya da ilan listesinin başından ayrılınca logo FDG'ye toplanır
// Çok dar ekranda geri düğmesinin yanına tam ad sığmaz, hep kısa durur
const away = () => root.classList.toggle('away', (innerWidth < 375 && !!document.querySelector('.round.tb')) || Math.max(scrollY - top0(), document.querySelector('#drawer')?.scrollTop ?? 0) > 24);
document.addEventListener('scroll', away, { capture: true, passive: true });
document.addEventListener('astro:after-swap', away);
document.addEventListener('astro:page-load', away);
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
  }, 520);
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('.mnu summary');
  if (!b) return;
  e.preventDefault();
  menu(b.parentElement, !b.parentElement.classList.contains('show'));
});
