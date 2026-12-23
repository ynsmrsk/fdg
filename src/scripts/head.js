// Aşağı kaydırınca üstteki yüzen düğmeler biraz küçülür, yukarı kaydırınca yaylanarak geri büyür
let y0 = 0;
const root = document.documentElement;
addEventListener('scroll', () => {
  // Safari'nin baştaki ve sondaki esnemesi yön sayılmaz
  const y = Math.min(Math.max(scrollY, 0), root.scrollHeight - innerHeight);
  if (y < 24) root.classList.remove('slim');
  else if (Math.abs(y - y0) < 8) return;
  else root.classList.toggle('slim', y > y0);
  y0 = y;
}, { passive: true });

// Sayfanın ya da ilan listesinin başından ayrılınca logo FDG'ye toplanır
// Çok dar ekranda geri düğmesinin yanına tam ad sığmaz, hep kısa durur
const away = () => root.classList.toggle('away', (innerWidth < 375 && !!document.querySelector('.round.tb')) || Math.max(scrollY, ...[...document.querySelectorAll('#drawer, .dbody')].map(x => x.scrollTop)) > 24);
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
matchMedia('(min-width: 900px)').addEventListener('change', () => document.querySelector('.mnu[open]')?.removeAttribute('open'));
