// Ofisin belgeleri: dokununca resmin kendisi büyür. İkinci bir resim yoktur, bu yüzden açılıp kapanırken değişen bir şey de yoktur.
// Resim düğmesinden çıkıp bulanık zemine (.shade) geçer, kapanınca yerine döner; nereye (çarpıya, belgeye, dışına) dokunulsa kapanır.
// Resim büyük boyuyla yerleşir, küçük yerine küçültülerek oturur: tersi olsa Safari'de büyüğü bulanık kalırdı.
// Zemin sabit değil sayfaya konur, ekranın üstünden ve altından taşar: Safari sabit olanı ve en üst katmanı (popover, dialog) saat ile adres çubuğunun kenarında keser
const shade = Object.assign(document.createElement('div'), { className: 'shade', innerHTML: '<div><span class="shut" aria-hidden="true">×</span></div>' });
const big = shade.firstElementChild;
let doc, img, from; // büyüyen belgenin düğmesi, resmi ve açıldığı andaki kaydırma

const opened = () => doc && !shade.classList.contains('off');

// Zemini ve ekranın ortasındaki büyük boyu ölçer
function place() {
  const top = Math.max(0, scrollY - 120), end = Math.min(document.documentElement.scrollHeight, scrollY + innerHeight + 120);
  const box = doc.getBoundingClientRect(), w = document.documentElement.clientWidth, h = innerHeight, edge = Math.max(12, Math.min(w, h) * .05);
  const scale = Math.min((w - 2 * edge) / box.width, (h - 2 * edge) / box.height), width = box.width * scale;
  Object.assign(shade.style, { top: top + 'px', height: end - top + 'px' });
  Object.assign(big.style, { left: (w - width) / 2 + 'px', top: (h - box.height * scale) / 2 + scrollY - top + 'px', width: width + 'px' });
}
// Büyük resmi küçük yerine oturtan dönüşüm
function home() {
  const small = doc.getBoundingClientRect(), box = big.getBoundingClientRect();
  return `translate(${small.left - box.left}px, ${small.top - box.top}px) scale(${small.width / box.width})`;
}
// Resmi geçişsiz taşır
function move(to, transform) {
  img.style.transition = 'none';
  to.prepend(img);
  img.style.transform = transform();
  img.getBoundingClientRect();
  img.style.transition = '';
}
function land() {
  move(doc, () => '');
  shade.remove();
  doc = null;
}
function open(next) {
  if (doc && doc !== next) land();
  shade.classList.remove('off');
  if (!doc) {
    doc = next;
    img = doc.firstElementChild;
    document.body.append(shade);
    place();
    move(big, home);
  }
  from = scrollY;
  doc.setAttribute('aria-expanded', 'true');
  img.style.transform = '';
}
async function close() {
  doc.setAttribute('aria-expanded', 'false');
  shade.classList.add('off');
  img.style.transform = home();
  await Promise.allSettled(img.getAnimations().map(a => a.finished));
  if (doc && !opened() && !img.getAnimations().length) land(); // dönerken yeniden açılmadıysa
}

document.addEventListener('click', e => {
  if (opened()) return close();
  const next = e.target.closest?.('.doc');
  if (next) open(next);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && opened()) close(); });
addEventListener('scroll', () => { if (opened() && Math.abs(scrollY - from) > 24) close(); }, { passive: true });
addEventListener('resize', () => { if (opened()) place(); });
addEventListener('popstate', () => { if (doc) { doc.setAttribute('aria-expanded', 'false'); land(); } }); // ileri ya da geri gidilince sayfa değişir
