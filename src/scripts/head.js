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
document.addEventListener('astro:page-load', () => { y0 = Math.max(scrollY, 0); root.classList.remove('slim'); });
// İletişim menüsü açıkken dışarı dokunmak yalnız menüyü kapatır, alttaki ilanı açmaz
let shut = false;
document.addEventListener('pointerdown', e => {
  shut = !!document.querySelector('#p-contact:popover-open') && !e.target.closest('#p-contact, .tabs');
}, { capture: true });
document.addEventListener('click', e => {
  if (!shut) return;
  shut = false;
  e.preventDefault(); e.stopPropagation();
}, { capture: true });
