// Karşılaştırma. Favori gerekmez: ilan sayfasında o ilan, listede son bakılanlar, favorilerde favoriler seçili açılır.
// Panel ya tabloyu ya da ilan listesini gösterir: iki ilan seçiliyse tablo, değilse ya da Ekle'ye basılınca liste (en çok 4 ilan)
import { $, $$, T, onPage, favs, store, toast, openSheet, closeSheet, readySheet, pageText, warm } from './ui.js';

const MAX = 4;
let seen = store('fdg-seen') || [], picks = [], adding = false;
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
// Liste: seçilenler, favoriler, son bakılanlar, ötekiler. Her ilan bir kez geçer; boş grubun başlığı görünmez
function group(d) {
  const box = $('.adds', d), heads = $$('h3', box), rows = new Map($$('.add', box).map(b => [b.dataset.pick, b]));
  [picks, [...favs].reverse(), seen, [...rows.keys()]].forEach((ids, i) => {
    const own = ids.filter(id => rows.has(id)).map(id => { const b = rows.get(id); rows.delete(id); return b; });
    heads[i].hidden = !own.length;
    box.append(heads[i], ...own);
  });
  // Tek grup varsa başlığa gerek yok
  const shown = heads.filter(h => !h.hidden);
  if (shown.length === 1) shown[0].hidden = true;
}
function draw(d) {
  const list = adding || picks.length < 2, add = $('[data-cmp-add]', d), note = $('#c-n', d);
  for (const b of $$('.add', d)) b.setAttribute('aria-pressed', picks.includes(b.dataset.pick));
  // Sıra yalnız liste açılırken kurulur; seçerken satırlar yer değiştirmez
  if (list && ($('.adds', d).hidden || !d.open)) group(d);
  $('.adds', d).hidden = !list;
  note.textContent = picks.length ? note.dataset.one : note.dataset.two;
  add.hidden = picks.length < 2 || (!list && picks.length >= MAX);
  add.textContent = list ? add.dataset.cancel : add.dataset.add;
  const box = $('.scroll-x', d), table = $('.cmp', d);
  box.hidden = list;
  table.style.setProperty('--n', Math.max(2, picks.length));
  for (const c of $$('[data-fid]', table)) {
    const i = picks.indexOf(c.dataset.fid);
    c.hidden = i < 0;
    c.style.order = i + 1;
    c.classList.remove('best');
  }
  // Seçilenlerin hiçbirinde olmayan bilgi satırı görünmez (m² fiyatı yalnız arsada vardır)
  for (const row of $$('.tr', table)) { const c = $$('[role=cell][data-fid]:not([hidden])', row); row.hidden = c.length > 0 && c.every(x => x.textContent === '–'); }
  // Aynı türden ilanlarda en iyi değer öne çıkar
  for (const row of $$('[data-best]', table)) {
    const cells = $$('[data-v]:not([hidden])', row), vals = cells.map(c => +c.dataset.v);
    if (new Set(cells.map(c => c.dataset.kind)).size !== 1 || new Set(vals).size < 2) continue;
    const best = row.dataset.best === 'low' ? Math.min(...vals) : Math.max(...vals);
    cells.forEach(c => c.classList.toggle('best', +c.dataset.v === best));
  }
}
// back: ilandan geri dönülünce aynı ilanlar aynı yerde, yeniden kaymadan açılır
async function open(from, back) {
  const d = await sheet();
  if (!d) return void (location.href = home());
  picks = back ? back.picks : choose(from, d);
  adding = false;
  draw(d);
  d.classList.toggle('still', !!back);
  openSheet(d);
  $('.scroll-x', d).scrollLeft = back?.x || 0;
  $('.scroll-y', d).scrollTop = back?.y || 0;
}
function set(next, more = false) {
  const d = $('#compare');
  picks = next;
  adding = more;
  draw(d);
  $('.scroll-y', d).scrollTop = 0;
}
document.addEventListener('click', e => {
  const on = s => e.target.closest?.(s);
  let b;
  if ((b = on('[data-cmp]'))) {
    $('#toast').classList.remove('on');
    open(b.dataset.cmp);
  } else if ((b = on('[data-pick]'))) {
    const id = b.dataset.pick;
    set(picks.includes(id) ? picks.filter(x => x !== id) : [...picks, id]);
  } else if ((b = on('[data-drop]'))) set(picks.filter(x => x !== b.dataset.drop));
  else if (on('[data-cmp-add]')) set(picks, !adding);
});
// Tablodan açılan ilandan geri dönünce karşılaştırma kaldığı yerden sürer; bilgi tarayıcı geçmişinin o adımında durur
document.addEventListener('click', e => {
  const a = e.target.closest?.('.cmp a');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const d = $('#compare');
  if (a.pathname === location.pathname) {
    e.preventDefault();
    e.stopPropagation();
    return closeSheet(d);
  }
  history.replaceState({ ...history.state, cmp: { picks, x: $('.scroll-x', d).scrollLeft, y: $('.scroll-y', d).scrollTop } }, '');
}, { capture: true });
document.addEventListener('astro:page-load', () => {
  const { cmp, ...rest } = history.state || {};
  if (!cmp) return;
  history.replaceState(rest, '');
  requestAnimationFrame(() => open('', cmp));
});
for (const type of ['pointerover', 'touchstart']) document.addEventListener(type, e => { if (e.target.closest?.('[data-cmp]') && !$('#compare')) warm(home()); }, { passive: true });
// Kalbe basınca karşılaştırma da öğrenilir
document.addEventListener('fdg:fav', () => {
  if (document.body.dataset.page === 'favoriler') return;
  const btn = favs.size > 1 && Object.assign(document.createElement('button'), { type: 'button', textContent: T.compare, onclick: () => open('favs') });
  toast(T.favAdded, { btn, saved: true });
});
