// Dokununca hafif titreşim. Android'de tarayıcı titretir. iPhone'da bunu yalnız gerçek bir anahtar (switch) yapar:
// kaymayan düğmelerde görünmez anahtara doğrudan dokunulur (yöntem: github.com/Skywt2003/rounded-drawer, MIT).
// Kayan alanlarda anahtar parmağı yakalayıp kaydırmayı durdurur; orada dokunuşu saydam bir etiket alır, anahtarı o çalıştırır
const FIXED = '.mnu summary, .close';
const MOVING = '.sf button, .cell, .sf label:not(.hap), .mnu a, .mbar button, .sheet label:not(.hap):has(> :is([type=checkbox], [type=radio])), .btn, .fav, .round, .more, .tomap, .langs a';

function add(el, fixed) {
  if (el.querySelector(':scope > .hap')) return;
  const i = Object.assign(document.createElement('input'), { type: 'checkbox', tabIndex: -1 });
  i.setAttribute('switch', '');
  i.setAttribute('aria-hidden', 'true');
  if (!fixed) {
    const l = Object.assign(document.createElement('label'), { className: 'hap' });
    l.setAttribute('aria-hidden', 'true');
    l.append(i);
    return el.append(l);
  }
  i.className = 'hap';
  // Parmak kayarsa dokunuş sayılmaz; yoksa anahtar sürüklenince de açılır
  let x, y;
  i.addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
  i.addEventListener('touchmove', e => { if (Math.hypot(e.touches[0].clientX - x, e.touches[0].clientY - y) > 10) { x = NaN; } if (x !== x) e.preventDefault(); }, { passive: false });
  i.addEventListener('touchend', e => { if (x !== x && e.cancelable) e.preventDefault(); }, { passive: false });
  el.append(i);
}

if (navigator.userAgent.includes('iPhone')) {
  const scan = () => {
    document.querySelectorAll(FIXED).forEach(el => add(el, true));
    document.querySelectorAll(MOVING).forEach(el => add(el));
  };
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
  addEventListener('click', e => { if (e.isTrusted && e.pointerType !== 'mouse' && e.target.closest?.(FIXED + ',' + MOVING)) navigator.vibrate(10); }, { capture: true });
}
