// Yorum duvarı: geniş ekranda sütunlar çok yavaş, sırayla yukarı ve aşağı akar. Akışı site.css çizer (.lane); burada yalnız sütunun ucuna
// eklenen eşi (akış baştan alırken boşluk görünmesin diye), durdurma düğmesi ve klavyeyle gelinen yorumun ortaya alınması vardır
const wall = document.getElementById('yorumlar'), hold = document.querySelector('[data-hold]');
if (wall) {
  const lanes = [...wall.children], flows = matchMedia('(min-width: 1200px) and (prefers-reduced-motion: no-preference)');
  const fill = () => {
    if (!flows.matches || wall.querySelector('.twin')) return;
    for (const lane of lanes) lane.append(...[...lane.children].map(card => {
      const twin = card.cloneNode(true);
      twin.classList.add('twin');
      twin.ariaHidden = 'true'; // okuyucu ve klavye her yorumu bir kez görür, fare eşini de açabilir
      for (const b of twin.querySelectorAll('button')) b.tabIndex = -1;
      return twin;
    }));
  };
  fill();
  flows.addEventListener('change', fill);
  hold.addEventListener('click', () => { hold.ariaPressed = String(wall.classList.toggle('held')); });
  wall.addEventListener('focusin', e => {
    const lane = e.target.closest('.lane'), flow = lane.getAnimations()[0];
    if (!flow || !e.target.matches(':focus-visible')) return;
    const a = e.target.getBoundingClientRect(), b = wall.getBoundingClientRect(), { duration, direction } = flow.effect.getComputedTiming();
    const turns = (a.top + a.height / 2 - b.top - b.height / 2) / (lane.offsetHeight / 2) * (direction === 'reverse' ? -1 : 1);
    flow.currentTime += (turns % 1 + 1) % 1 * duration; // hep ileri sarar: başlangıçtan önce hareket yoktur
  });
}
