import { $, $$, onPage, favs } from './ui.js';

// Kalbi kaldırılan kart yerinde kalır; yanlışlıkla basılırsa tekrar basmak yeter
function show() {
  if (!$('#favlist')) return;
  $$('[data-fid]', $('#favlist')).forEach(c => { c.hidden = !favs.has(c.dataset.fid); });
  $('#nofav').hidden = favs.size > 0;
  $('.sum [data-cmp]').hidden = !favs.size;
}
onPage(show);
document.addEventListener('fdg:return', show);
document.addEventListener('astro:after-swap', show, { capture: true }); // kartlar, geri uçan fotoğraf yerini ararken (ui.js) hazır olsun
