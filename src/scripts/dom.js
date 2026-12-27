// Telefonda ilan, listenin üstünde bir katman olarak açılır (layer.js); o sırada sayfada iki sayfanın öğeleri birden durur.
// Kenarda bekleyen sayfa data-off ile işaretlidir ve hiçbir kod onu görmez; her parça yalnız ekrandaki sayfayla çalışır
let two = false;
export const pair = on => { two = on; };
const here = el => !el.closest('[data-off]');
export const $$ = (s, el = document) => { const all = [...el.querySelectorAll(s)]; return two && el === document ? all.filter(here) : all; };
export const $ = (s, el = document) => two && el === document ? $$(s)[0] ?? null : el.querySelector(s);
