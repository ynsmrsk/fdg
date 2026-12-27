export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// Geri dönülünce tarayıcı sayfayı bıraktığı gibi gösterir. Safari o sırada kaydırmayı önce 0 bildirir, asıl yeri biraz sonra gelir;
// yer oturana dek (landing) kaydırmayı dinleyenler bekler, yoksa logo ve filtreler boşuna açılıp kapanır
export let landing = false;
let left = 0;
addEventListener('pagehide', () => { left = scrollY; landing = true; });
export const onLanded = fn => addEventListener('pageshow', e => {
  if (!e.persisted) return;
  const t = performance.now(), wait = () => {
    if (Math.abs(scrollY - left) > 1 && performance.now() - t < 500) return requestAnimationFrame(wait);
    landing = false;
    fn(left);
  };
  wait();
});
