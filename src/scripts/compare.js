// Karşılaştırma. Favori gerekmez: ilan sayfasında o ilan, listede son bakılanlar, favorilerde favoriler seçili açılır.
// Paneldeki küçük fotoğraflara basarak ilan eklenir, çıkarılır (en çok 4)
import { $, $$, T, onPage, favs, store, toast, openSheet, readySheet, pageText, warm } from './ui.js';

const MAX = 4;
let seen = store('fdg-seen') || [], picks = [];
onPage(() => {
  const id = document.body.dataset.page === 'ilan' && $('.gal')?.dataset.id;
  if (id) store('fdg-seen', seen = [id, ...seen.filter(x => x !== id)].slice(0, 6));
});
document.addEventListener('astro:after-swap', () => window.fdgRecent?.());

const home = () => $('#toast').dataset.favs;
async function sheet() {
  if ($('#compare')) return $('#compare');
  const text = await pageText(home()), d = text && new DOMParser().parseFromString(text, 'text/html').getElementById('compare');
  if (!d || $('#compare')) return $('#compare');
  $('main').append(document.adoptNode(d));
  readySheet(d);
  return d;
}
// Nereden açıldığına göre hazır seçim; satılıkla kiralık karışmasın diye ilkiyle aynı türden olanlar öne alınır
function choose(from, d) {
  const deal = id => $(`[data-pick="${id}"]`, d)?.dataset.deal, me = from === 'this' && $('.gal')?.dataset.id;
  const known = ids => [...new Set(ids)].filter(deal);
  if (from === 'favs' && favs.size > 1) return known([...favs]).slice(-MAX);
  const near = $$('.similar .card').map(c => c.dataset.id), pool = known(me ? [me, ...seen, ...favs] : [...seen, ...favs]);
  const same = pool.filter(id => deal(id) === deal(pool[0]));
  if (me) return known([...same.slice(0, 3), ...(same.length < 2 ? near : [])]).slice(0, Math.max(2, Math.min(3, same.length)));
  return (same.length > 1 ? same : pool).slice(0, 3);
}
function draw(d) {
  for (const b of $$('.pick', d)) {
    const on = picks.includes(b.dataset.pick);
    b.setAttribute('aria-pressed', on);
    b.disabled = !on && picks.length >= MAX;
  }
  const box = $('.scroll-x', d), table = $('.cmp', d);
  box.hidden = !picks.length;
  table.classList.toggle('one', picks.length === 1);
  table.style.setProperty('--n', Math.max(2, picks.length));
  for (const c of $$('[data-fid]', table)) {
    const i = picks.indexOf(c.dataset.fid);
    c.hidden = i < 0;
    c.style.order = i + 1;
    c.classList.remove('best');
  }
  // Aynı türden ilanlarda en iyi değer öne çıkar
  for (const row of $$('[data-best]', table)) {
    const cells = $$('[data-v]:not([hidden])', row), vals = cells.map(c => +c.dataset.v);
    if (new Set(cells.map(c => c.dataset.kind)).size !== 1 || new Set(vals).size < 2) continue;
    const best = row.dataset.best === 'low' ? Math.min(...vals) : Math.max(...vals);
    cells.forEach(c => c.classList.toggle('best', +c.dataset.v === best));
  }
}
async function open(from) {
  const d = await sheet();
  if (!d) return void (location.href = home());
  picks = choose(from, d);
  const row = $('.picks', d), rank = id => { const i = [...picks, ...seen, ...favs].indexOf(id); return i < 0 ? 99 : i; };
  row.append(...$$('.pick', row).sort((a, b) => rank(a.dataset.pick) - rank(b.dataset.pick)));
  draw(d);
  openSheet(d);
  row.scrollLeft = $('.scroll-x', d).scrollLeft = $('.scroll-y', d).scrollTop = 0;
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-cmp]'), p = e.target.closest?.('[data-pick]');
  if (b) { $('#toast').classList.remove('on'); open(b.dataset.cmp); }
  if (!p) return;
  const id = p.dataset.pick;
  picks = picks.includes(id) ? picks.filter(x => x !== id) : [...picks, id];
  draw($('#compare'));
});
for (const type of ['pointerover', 'touchstart']) document.addEventListener(type, e => { if (e.target.closest?.('[data-cmp]') && !$('#compare')) warm(home()); }, { passive: true });
// Kalbe basınca karşılaştırma da öğrenilir
document.addEventListener('fdg:fav', () => {
  if (document.body.dataset.page === 'favoriler') return;
  if (favs.size < 2) return toast(T.cmpMore);
  toast(T.cmpFavs.replace('{n}', favs.size), Object.assign(document.createElement('button'), { type: 'button', textContent: T.compare, onclick: () => open('favs') }));
});
