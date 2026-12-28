// Karşılaştırma. Favori gerekmez: ilan sayfasında o ilan, listede son bakılanlar, favorilerde favoriler seçili açılır.
// Panel ya tabloyu ya da seçme ekranını gösterir. Seçme ekranı sekmeli ilan listesidir; seçilenler altta dört yerde durur,
// tabloya yalnız Karşılaştır düğmesiyle geçilir (en az 2, en çok 4 ilan)
import { $, $$, T, onPage, onReturn, favs, store, toast, openSheet, closeSheet, readySheet, pageText, warm } from './ui.js';

const MAX = 4;
let seen = store('fdg-seen') || [], picks = [], adding = false, tab = '', chosen = [];
onPage(() => {
  const id = document.body.dataset.page === 'ilan' && $('.gal')?.dataset.id;
  if (id) store('fdg-seen', seen = [id, ...seen.filter(x => x !== id)].slice(0, 6));
});
onReturn(() => { seen = store('fdg-seen') || []; window.fdgRecent?.(); });

const home = () => $('#toast').dataset.favs;
async function sheet() {
  if ($('#compare')) return $('#compare');
  const text = await pageText(home()), d = text && new DOMParser().parseFromString(text, 'text/html').getElementById('compare');
  if (!d || $('#compare')) return $('#compare');
  document.body.append(document.adoptNode(d)); // .page'in dışında: alt bilgi görünürken sayfa küçülür, panel küçülmez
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
// Seçme ekranı açılırken bir kez kurulur; seçerken satırlar yer değiştirmez. Baştaki seçim zaten altta durduğu için listede yinelenmez
function setup(d) {
  const box = $('.adds', d), bar = $('.tabs > div', d), base = $(`[data-pick="${picks[0]}"]`, d);
  chosen = picks;
  // Önce favoriler, sonra son bakılanlar, sonra fiyatı ilk seçilene yakın olanlar
  const rank = b => { const i = [...favs].reverse().indexOf(b.dataset.pick), j = seen.indexOf(b.dataset.pick); return i >= 0 ? i - 1e4 : j >= 0 ? j - 1e3 : base?.dataset.of === b.dataset.of ? Math.abs(Math.log(b.dataset.price / base.dataset.price)) : 0; };
  box.append(...$$('.add', box).map(b => [rank(b), b]).sort((x, y) => x[0] - y[0]).map(x => x[1]));
  // İlk sekme seçilenle aynı tür, ardından favoriler ve son bakılanlar
  const order = b => (b.dataset.tab === base?.dataset.of ? 0 : ['favs', 'seen'].includes(b.dataset.tab) ? 1 : 2);
  bar.append(...$$('button', bar).sort((x, y) => order(x) - order(y)));
  for (const b of $$('button', bar)) b.hidden = !$$('.add', box).some(x => inTab(x, b.dataset.tab) && !chosen.includes(x.dataset.pick));
  tab = $('button:not([hidden])', bar)?.dataset.tab;
  bar.parentElement.scrollLeft = 0;
}
const inTab = (b, k) => (k === 'favs' ? favs.has(b.dataset.pick) : k === 'seen' ? seen.includes(b.dataset.pick) : b.dataset.of === k);
function draw(d) {
  if (picks.length < 2) adding = true;
  const list = adding, head = $('#c-h', d), tray = $('.tray', d), full = picks.length >= MAX;
  if (list && (tray.hidden || !d.open)) setup(d);
  d.classList.toggle('picking', list);
  $('.adds', d).hidden = tray.hidden = !list;
  $('[data-cmp-add]', d).hidden = list || full;
  const title = list ? JSON.parse(head.dataset.how)[full ? 3 : Math.min(picks.length, 2)] : head.dataset.title;
  if (head.textContent !== title) head.textContent = title;
  for (const b of $$('[data-tab]', d)) b.setAttribute('aria-pressed', b.dataset.tab === tab);
  for (const b of $$('.add', d)) {
    const id = b.dataset.pick, on = picks.includes(id);
    b.setAttribute('aria-pressed', on);
    b.hidden = !inTab(b, tab) || (on && chosen.includes(id));
    b.disabled = full && !on;
  }
  $$('.slot', d).forEach((s, i) => {
    const id = picks[i], img = $('img', s);
    s.disabled = !id;
    s.dataset.slot = id || '';
    img.hidden = !id;
    if (!id) return s.removeAttribute('aria-label');
    img.src = $(`[data-pick="${id}"] img`, d).getAttribute('src');
    s.setAttribute('aria-label', $(`[data-drop="${id}"]`, d).getAttribute('aria-label'));
  });
  $('[data-cmp-go]', d).disabled = picks.length < 2;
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
  openSheet(d, () => {
    $('.scroll-x', d).scrollLeft = back?.x || 0;
    $('.scroll-y', d).scrollTop = back?.y || 0;
  }, back ? 0 : undefined);
}
// Liste ile tablo arasında geçerken başa dönülür; seçerken liste yerinde kalır
function set(next, more = adding) {
  const d = $('#compare'), was = adding;
  picks = next;
  adding = more;
  draw(d);
  if (was === adding) return;
  $('.scroll-y', d).scrollTop = 0;
  $('.scroll-y', d).focus({ preventScroll: true });
}
document.addEventListener('click', e => {
  const on = s => e.target.closest?.(s);
  let b;
  if ((b = on('[data-cmp]'))) {
    $('#toast').classList.remove('on');
    open(b.dataset.cmp);
  } else if ((b = on('[data-pick]'))) {
    const id = b.dataset.pick;
    if (picks.includes(id) || picks.length < MAX) set(picks.includes(id) ? picks.filter(x => x !== id) : [...picks, id]);
  } else if ((b = on('[data-drop]'))) set(picks.filter(x => x !== b.dataset.drop));
  else if ((b = on('[data-slot]'))) set(picks.filter(x => x !== b.dataset.slot));
  else if (on('[data-cmp-add]')) set(picks, true);
  else if (on('[data-cmp-go]')) set(picks, false);
  else if ((b = on('[data-tab]'))) {
    tab = b.dataset.tab;
    draw($('#compare'));
    $('#compare .scroll-y').scrollTop = 0;
    b.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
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
const kept = () => {
  const { cmp, ...rest } = history.state || {};
  if (cmp) history.replaceState(rest, '');
  return cmp;
};
const resume = () => { const cmp = kept(); if (cmp && !$('#compare[open]')) requestAnimationFrame(() => open('', cmp)); }; // sayfa bıraktığı gibi döndüyse tablo zaten açıktır
onPage(resume);
onReturn(resume);
for (const type of ['pointerover', 'touchstart']) document.addEventListener(type, e => { if (e.target.closest?.('[data-cmp]') && !$('#compare')) warm(home()); }, { passive: true });
// Kalbe basınca karşılaştırma da öğrenilir
document.addEventListener('fdg:fav', () => {
  if (document.body.dataset.page === 'favoriler') return;
  const btn = favs.size > 1 && Object.assign(document.createElement('button'), { type: 'button', textContent: T.compare, onclick: () => open('favs') });
  toast(T.favAdded, { btn, saved: true });
});
