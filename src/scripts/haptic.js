// Dokununca hafif titreşim. Android'de tarayıcı titretir. iPhone'da bunu yalnız gerçek bir anahtar (switch) yapar:
// düğmenin üstündeki saydam etiket dokunuşu alır, içindeki görünmez anahtarı o çalıştırır.
// Anahtara doğrudan dokunulmaz, kaydırmayı durdurur. Etiketin üstünü örten katman (::after gibi) titreşimi keser
const TAPS = '.mnu summary, .close, .sf button, .cell, .sf label:not(.hap), .mnu a, .mbar button, .sheet label:not(.hap):has(> :is([type=checkbox], [type=radio])), .btn, .fav, .round, .more, .tomap, .langs a';

function add(el) {
  if (el.querySelector(':scope > .hap')) return;
  const i = Object.assign(document.createElement('input'), { type: 'checkbox', tabIndex: -1 });
  i.setAttribute('switch', '');
  const l = Object.assign(document.createElement('label'), { className: 'hap' });
  l.setAttribute('aria-hidden', 'true');
  l.append(i);
  el.append(l);
}

if (navigator.userAgent.includes('iPhone')) {
  const scan = () => document.querySelectorAll(TAPS).forEach(add);
  let raf = 0;
  new MutationObserver(() => { raf ||= requestAnimationFrame(() => { raf = 0; scan(); }); }).observe(document.documentElement, { childList: true, subtree: true });
  scan();
  // Öbür dinleyicilerden önce yakalanır; sayfa yalnız asıl öğenin tıklamasını görür
  for (const type of ['click', 'input', 'change']) addEventListener(type, e => {
    const hap = e.target.closest?.('.hap');
    if (!hap) return;
    e.stopImmediatePropagation();
    if (type !== 'click') e.target.checked = false;
    else if (e.target === hap) (hap.parentElement.control || hap.parentElement).click(); // seçenekte doğrudan kutusu
  }, { capture: true });
} else if (navigator.vibrate) {
  addEventListener('click', e => { if (e.isTrusted && e.pointerType !== 'mouse' && e.target.closest?.(TAPS)) navigator.vibrate(10); }, { capture: true });
}
