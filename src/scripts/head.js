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
// İletişim menüsü açıkken dışarı dokunmak yalnız menüyü kapatır, alttaki ilanı açmaz
let shut = false;
document.addEventListener('pointerdown', e => {
  shut = !!document.querySelector('.tel[open]') && !e.target.closest('.tabs');
}, { capture: true });
document.addEventListener('click', e => {
  if (!shut) return;
  shut = false;
  e.preventDefault(); e.stopPropagation();
}, { capture: true });
