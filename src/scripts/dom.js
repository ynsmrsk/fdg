// Üstünde ilan açılan sayfa kapanmaz, altta bekler (gecis.js). Bütün sayfada yapılan aramalar ona bakmaz; betikler onu yok sayar
export const under = new Set();
const live = x => { for (const u of under) if (u.contains(x)) return false; return true; };
export const $$ = (s, el = document) => { const all = [...el.querySelectorAll(s)]; return under.size && el === document ? all.filter(live) : all; };
export const $ = (s, el = document) => under.size && el === document ? $$(s)[0] ?? null : el.querySelector(s);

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
    const free = () => {
      if (landing || Math.abs(scrollY - left) < 3) return;
      removeEventListener('scroll', free);
      b.style.translate = b.style.animation = '';
      repin();
      addEventListener('scrollend', repin, { once: true }); // Safari tek seferde uzağa atlayınca tülü yine eski yerinde bırakabiliyor
    };
    addEventListener('scroll', free, { passive: true });
  }
  save();
});
// Sayfanın yeri; yeniden yüklenirse oradan açılır (Base.astro, kept)
export const placeKey = () => 'fdg-y:' + location.pathname + location.search;
export const save = () => { try { sessionStorage[placeKey()] = scrollY + ' ' + ($('#drawer')?.scrollTop || 0); } catch {} };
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

/* iPhone Safari, sayfa birden kısalınca ya da başka yere atlayınca kaydırmayı izleyen katmanları (üst tül, harita)
   eski yerinde bırakabiliyor: tül ekranın ortasına düşüyor. Canlandırma yeniden kurulunca yerini baştan ölçer */
export function repin() {
  const all = $$('.veil b, .mapview').filter(x => getComputedStyle(x).animationName !== 'none');
  if (!all.length) return;
  // Yeniden kurulan canlandırma bir kare sonra işler; o karede ikisi de sayfanın başına sıçramasın diye yerlerinde tutulur
  for (const x of all) { x.style.translate = `0 ${x.matches('.mapview') ? Math.min(scrollY, 200 + innerHeight) : scrollY}px`; x.style.animationName = 'none'; }
  all[0].offsetWidth;
  for (const x of all) x.style.animationName = '';
  requestAnimationFrame(() => requestAnimationFrame(() => { for (const x of all) if (!x.style.animationName) x.style.translate = ''; }));
}
