// Yorum destesi: oklar, yandan görünen karta dokunma ve klavye. Geniş ekranda deste yerine duvar vardır (duvar.js)
const deck = document.getElementById('yorumlar');
if (deck) {
  const buttons = [...document.querySelectorAll('[data-turn]')], cards = [...deck.querySelectorAll('.note-slide')].sort((a, b) => a.style.getPropertyValue('--i') - b.style.getPropertyValue('--i')), wall = matchMedia('(min-width: 1200px)'), last = cards.length - 1;
  const step = () => (deck.scrollWidth - deck.clientWidth) / last, at = () => deck.scrollLeft / step();
  let goal = null; // üst üste basınca her basış bir kart ilerletir, yarıdaki kayma beklenmez
  const go = i => {
    goal = Math.min(last, Math.max(0, i));
    deck.scrollTo({ left: goal * step(), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  const sync = () => buttons.forEach(b => { b.disabled = +b.dataset.turn < 0 ? at() < .5 : at() > last - .5; });
  for (const b of buttons) b.addEventListener('click', () => go((goal ?? Math.round(at())) + +b.dataset.turn));
  const show = e => {
    if (wall.matches) return;
    const i = cards.findIndex(c => c.contains(e.target));
    if (i >= 0 && i !== Math.round(at())) go(i);
  };
  deck.addEventListener('click', show);
  deck.addEventListener('focusin', e => requestAnimationFrame(() => show(e))); // tarayıcı odağı kendisi kaydırdıktan sonra
  deck.addEventListener('scroll', sync, { passive: true });
  for (const type of ['scrollend', 'pointerdown', 'wheel']) deck.addEventListener(type, () => { goal = null; }, { passive: true });
  sync();
}
