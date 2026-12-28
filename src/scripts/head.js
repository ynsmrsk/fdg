import { $, $$, landing } from './dom.js';

const root = document.documentElement;
// Sayfanın başından ayrılınca logo FDG'ye toplanır. Masaüstünde liste kendi kutusunda kayar; telefonda liste sayfasında logoyu filtrelerle birlikte list.js, sayfa geçişinde (.over) gecis.js yönetir
export const away = () => {
  const list = $('#drawer');
  if (landing || document.querySelector('.over') || (list && innerWidth < 900)) return;
  root.classList.toggle('away', (list ? list.scrollTop : scrollY) > (root.classList.contains('away') ? 8 : 32));
};
// Kısa adda her harfin duracağı yeri bir kez ölçer; em olduğu için yazı boyu değişse de geçerli kalır
export function measure(lg = $('.top .lg')) {
  if (!lg) return;
  const em = parseFloat(getComputedStyle(lg).fontSize), dir = document.dir === 'rtl' ? -1 : 1, wide = el => el.getBoundingClientRect().width / em;
  let full = 0, short = 0;
  const spot = [...lg.children].map(el => {
    if (el.className === 'r') full += wide(el);
    const at = [el, short - full];
    if (el.className === 's') short += wide(el.firstChild);
    else if (el.localName === 'b') short += .055;
    return at;
  });
  const all = [...lg.children].reduce((n, el) => n + (el.localName === 'b' ? wide(el) : 0), short);
  lg.classList.add('still'); // yer değişince harfler kaymasın: yeni açılan ilanın logosu dağılıp toplanıyordu
  for (const [el, x] of spot) el.style.setProperty('--x', x * dir + 'em');
  lg.style.setProperty('--x', (short - full) * dir + 'em');
  lg.closest('.logo').style.setProperty('--w', all + 'em');
  lg.offsetWidth;
  lg.classList.remove('still');
}
document.fonts.addEventListener('loadingdone', () => measure());
measure();
document.addEventListener('scroll', away, { capture: true, passive: true });
away();
// Farede üstüne gelince tam ad açılır; kısa bir gecikme yoldan geçen fareyi saymaz
let over;
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const l = e.target.closest?.('.top .logo');
  clearTimeout(over);
  if (l) over = setTimeout(() => l.classList.add('open'), 60);
  else $('.top .logo.open')?.classList.remove('open');
});
// Telefondaki menü bütün ekranı kaplar; açıkken arkadaki sayfaya klavyeyle de geçilmez
document.addEventListener('toggle', e => {
  if (e.target.matches('.mnu')) $$('main, .foot, .sell-end').forEach(x => { x.inert = e.target.open; });
}, { capture: true });
matchMedia('(min-width: 900px)').addEventListener('change', () => { const m = $('.mnu[open]'); if (m) { m.classList.remove('show'); m.open = false; cap.remove(); } });
// <details> kapanınca içeriği hemen gizlenir; kapanış canlandırması bitsin diye open sonra kalkar. Yarıda yeniden basılırsa olduğu yerden döner
let shut;
const cap = Object.assign(document.createElement('div'), { className: 'cap' }); // menünün zemini (site.css)
const seat = () => cap.style.setProperty('--y', scrollY + 'px');
addEventListener('scroll', () => { if (cap.isConnected) seat(); }, { passive: true });
export function menu(m, on) {
  clearTimeout(shut);
  if (on) {
    m.open = true;
    if (!cap.isConnected) {
      seat();
      $('.page').append(cap);
    }
    m.offsetWidth; // başlangıç durumu çizilsin
    m.classList.add('show');
    return;
  }
  m.classList.remove('show');
  shut = setTimeout(() => {
    const page = $('.page'), at = page.style.transform;
    m.open = false;
    cap.remove();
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
