export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// Geri dönülünce tarayıcı sayfayı bıraktığı gibi gösterir. Safari o sırada kaydırmayı önce 0 bildirir, asıl yeri biraz sonra gelir;
// beklenirse bir an sayfanın başı (listede harita) görünür. O yüzden yer hemen elle konur; oturana dek (landing) kaydırmayı
// dinleyenler bekler, yoksa logo ve filtreler boşuna açılıp kapanır. Sayfa saklanmadıysa yeri Base.astro (kept) koyar
export let landing = false;
let left = 0;
addEventListener('pagehide', () => {
  left = scrollY;
  landing = true;
  // iPhone'da üst tülü kaydırma taşır (site.css, .veil); geri dönülünce Safari onu kaydırılana dek yerine koymuyor ve gölge kayboluyordu.
  // Sayfa saklanırken olduğu yere sabitlenir, ilk kaydırmada yeniden kaydırmaya bağlanır
  const b = $('.veil b');
  if (b && getComputedStyle(b).animationName === 'veil') {
    b.style.animation = 'none'; b.style.translate = `0 ${left}px`;
    let t;
    const free = () => { if (landing || Math.abs(scrollY - left) < 3) return; b.style.translate = `0 ${scrollY}px`; b.style.animation = ''; if (performance.now() - (t ||= performance.now()) > 400) removeEventListener('scroll', free); }; // kaydırmaya bağlanana dek bir iki kare elle taşınır
    addEventListener('scroll', free, { passive: true });
  }
  try { sessionStorage['fdg-y:' + location.pathname + location.search] = left + ' ' + ($('#drawer')?.scrollTop || 0) + ($('.mbar.mini') ? ' mini' : ''); } catch {}
});
export const onLanded = fn => addEventListener('pageshow', e => {
  if (!e.persisted) return;
  const t = performance.now(), wait = () => {
    if (Math.abs(scrollY - left) > 1) scrollTo({ top: left, behavior: 'instant' });
    if (Math.abs(scrollY - left) > 1 && performance.now() - t < 500) return requestAnimationFrame(wait);
    landing = false;
    fn(left);
  };
  wait();
});
