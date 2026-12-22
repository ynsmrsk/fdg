import { $, $$, onPage, favs, onFavs, openSheet } from './ui.js';

// Kalbi kaldırılan kart yerinde kalır; yanlışlıkla basılırsa tekrar basmak yeter
function show() {
  if (!$('#favlist')) return;
  $$('[data-fid]', $('#favlist')).forEach(c => { c.hidden = !favs.has(c.dataset.fid); });
  $('#nofav').hidden = favs.size > 0;
  update();
}
onPage(show);
document.addEventListener('astro:after-swap', show);
onFavs.add(update);
function update() {
  if ($('#cmpbtn')) $('#cmpbtn').hidden = favs.size < 2;
}

// Karşılaştırmada yalnız favoriler görünür; aynı türdeyse en iyi değer öne çıkar
document.addEventListener('click', e => {
  if (!e.target.closest('#cmpbtn')) return;
  const table = $('#compare table');
  $$('[data-fid]', table).forEach(c => { c.hidden = !favs.has(c.dataset.fid); c.classList.remove('best'); });
  for (const row of $$('tr[data-best]', table)) {
    const cells = $$('td:not([hidden])', row).filter(c => c.dataset.v);
    if (new Set(cells.map(c => c.dataset.kind)).size !== 1) continue;
    const vals = cells.map(c => +c.dataset.v);
    if (new Set(vals).size < 2) continue;
    const best = row.dataset.best === 'low' ? Math.min(...vals) : Math.max(...vals);
    cells.forEach(c => c.classList.toggle('best', +c.dataset.v === best));
  }
  openSheet($('#compare'));
});
