// Bu işlevler hem list.js'te kullanılır hem de List.astro'da sayfanın içine yazılır; böylece filtreli adres
// ilk çizimde doğru listeyle açılır. Bu yüzden kendi dışlarındaki hiçbir şeyi kullanmazlar.
export function readFilters(search, key) {
  const q = new URLSearchParams(search), list = s => s ? s.split(',') : [], [durum, tur, bolge] = key.split('/'), sira = q.get('sira');
  return {
    durum, tur: tur ? [tur] : list(q.get('tur')), bolge: bolge ? [bolge] : list(q.get('bolge')), oda: list(q.get('oda')).map(Number),
    min: +q.get('min') || 0, max: +q.get('max') || 0, sira: sira === 'artan' || sira === 'azalan' ? sira : 'yeni'
  };
}
export function filtered(all, s) {
  // En az, en çoktan büyük yazıldıysa ikisi yer değiştirir
  const [min, max] = s.min && s.max && s.min > s.max ? [s.max, s.min] : [s.min, s.max];
  return all.filter(l => (!s.durum || l.durum === s.durum) && (!s.tur.length || s.tur.includes(l.tur)) && (!s.bolge.length || s.bolge.includes(l.bolge))
    && (!s.oda.length || s.oda.some(o => o === 4 ? l.oda >= 4 : l.oda === o)) && (!min || l.fiyat >= min) && (!max || l.fiyat <= max))
    .sort((a, b) => s.sira === 'artan' ? a.fiyat - b.fiyat : s.sira === 'azalan' ? b.fiyat - a.fiyat : b.sira - a.sira);
}
// Sayfadaki kartlar seçimlere göre gizlenir ve sıralanır
// Sayıya uyan sözcük: 1 listing, 2 listings
export function noun(words, lang, n) { return words[new Intl.PluralRules(lang).select(n)] || words.other; }
export function arrange(list, count) {
  const grid = document.getElementById('mlist'), n = document.getElementById('mcount'), cards = {};
  for (const c of grid.children) cards[c.dataset.id] = c;
  const shown = list.map(l => cards[l.id]).filter(Boolean), rest = [...grid.children].filter(c => !shown.includes(c)), order = [...rest, ...shown];
  for (const c of rest) c.hidden = true;
  for (const c of shown) c.hidden = false;
  // Sırası değişmeyen karta dokunulmaz: yerinden sökülen karta büyüyen fotoğrafın geçişi yarıda kesilir
  if (order.some((c, i) => c !== grid.children[i])) grid.append(...order);
  document.getElementById('empty').hidden = list.length > 0;
  for (const x of document.querySelectorAll('.want, .dcmp, .tomap')) x.hidden = !list.length;
  const words = JSON.parse(n.dataset.n);
  // Telefonda listenin başında, masaüstünde filtre satırında
  document.getElementById('dcount').textContent = n.textContent = `${count} ${noun(words, document.documentElement.lang, list.length)}`;
}
