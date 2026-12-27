// Dokununca hafif titreşim. Android'de tarayıcı titretir. iPhone'da bunu yalnız gerçek bir anahtar (switch) yapar:
// düğmenin üstündeki saydam etiket dokunuşu alır, içindeki görünmez anahtarı o çalıştırır.
// Anahtara doğrudan dokunulmaz, kaydırmayı durdurur. Etiketin üstünü örten katman (::after gibi) titreşimi keser
// Titreşir: sonucu olan her dokunuş. Sayfa açan (kart, geri, bölge, menü), seçen (kalp, filtre, iğne, dil), panel ya da fotoğraf açıp kapatan, arayan.
// Titreşmez: kaydırmak, fotoğrafları yana çevirmek, yazı alanları, oklar (art arda basılır) ve zaten seçili olan seçenek (QUIET)
const TAPS = [
  '.card .shots, .mslide .shots, .card .meta, .mslide .meta, .round, .spot, .cell, .more, .mnu a',
  '.fav, .views button, .mbar button, .pin-box, .langs a, .sf label:not(.hap), .sheet label:not(.hap):has(> :is([type=checkbox], [type=radio]))',
  '.mnu summary, .close, .dhead, .tomap, .shot',
  '.btn, .sf button, .recent, .add, .drop-it, .toast button, .cmp a'
].join();
const QUIET = '.seg [aria-pressed=true], .langs [aria-current]';

// Eklediyse true
function add(el) {
  // React'ın kurmadığı galeriye dokunulmaz: fazladan öğe görürse bütün galeriyi baştan çizer
  if (el.querySelector(':scope > .hap') || el.closest('astro-island[ssr]')) return;
  const i = Object.assign(document.createElement('input'), { type: 'checkbox' }); // tabindex verilmez: verilirse dokunuş odağı buna taşır, açılan panelden çalar
  i.setAttribute('switch', '');
  const l = Object.assign(document.createElement('label'), { className: 'hap' });
  l.setAttribute('aria-hidden', 'true');
  l.append(i);
  el.append(l);
  return true;
}
// Etiket son fotoğrafı geçmez: uçta esnerken peşinden giderse satırı uzatır, Safari de kartı boşlukta bırakır
const spot = el => {
  const end = [...el.querySelectorAll(':scope > img')].at(-1)?.offsetLeft || 0;
  return Math.max(Math.min(0, end), Math.min(Math.max(0, end), el.scrollLeft));
};
const place = (el, x) => el.querySelector(':scope > .hap')?.style.setProperty('--x', x + 'px');

// Katmanda açılacak ilanın anahtarları da sayfaya konmadan eklenir (layer.js)
export let scan = () => {};
if (navigator.userAgent.includes('iPhone')) {
  // Önce hepsi eklenir, sonra kaydırılmış fotoğraflar bir kerede ölçülür: kart kart ölçmek listeyi 0,1 saniye donduruyordu
  scan = (root = document) => {
    const rows = [...root.querySelectorAll(TAPS)].filter(add).filter(el => root === document && el.matches('.shots') && el.scrollLeft);
    rows.map(el => [el, spot(el)]).forEach(p => place(...p));
  };
  let raf = 0, busy = null;
  const soon = () => { raf ||= requestAnimationFrame(() => { raf = 0; if (!busy && !document.documentElement.classList.contains('flying')) scan(); }); };
  // Yeni sayfanınkiler sayfa yerine konmadan eklenir; geçiş oynarken beklenir
  document.addEventListener('astro:before-swap', e => {
    scan(e.newDocument);
    const mine = busy = e.viewTransition, done = () => { if (busy === mine) { busy = null; soon(); } };
    mine.finished.then(done, done);
  });
  document.addEventListener('fdg:landed', soon);
  document.addEventListener('astro:hydrate', () => setTimeout(soon, 100), { capture: true });
  new MutationObserver(soon).observe(document.documentElement, { childList: true, subtree: true });
  scan();
  addEventListener('scroll', e => { if (e.target.matches?.('.ph .shots')) place(e.target, spot(e.target)); }, { capture: true, passive: true });
  // Öbür dinleyicilerden önce yakalanır; sayfa yalnız asıl öğenin tıklamasını görür
  for (const type of ['click', 'input', 'change']) addEventListener(type, e => {
    const hap = e.target.closest?.('.hap');
    if (!hap) return;
    e.stopImmediatePropagation();
    if (type !== 'click') e.target.checked = false;
    else if (e.target === hap) (hap.parentElement.control || hap.parentElement).click(); // seçenekte doğrudan kutusu
  }, { capture: true });
} else if (navigator.vibrate) {
  addEventListener('click', e => { if (e.isTrusted && e.pointerType !== 'mouse' && e.target.closest?.(TAPS) && !e.target.closest('.step, ' + QUIET)) navigator.vibrate(10); }, { capture: true });
}
