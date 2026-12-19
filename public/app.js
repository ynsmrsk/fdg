'use strict';

/* ---------- Yardımcılar ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const tl = new Intl.NumberFormat('tr-TR');
const byNo = Object.fromEntries(ILANLAR.map(l => [l.no, l]));
const TURLER = ['Daire', 'Villa', 'Arsa', 'İşyeri'];
const ODALAR = ['1+1', '2+1', '3+1', '4+1'];
// Oda sayısı yalnızca konut için anlamlı; arsa ya da işyeri seçilince gizlenir
const odaFits = tur => !tur.length || tur.some(t => t === 'Daire' || t === 'Villa');
const ILCELER = [...new Set(ILANLAR.map(l => l.ilce))].sort((a, b) => a.localeCompare(b, 'tr'));

// "Karamürsel" ile "karamursel" aynı sonucu versin
const fold = t => String(t).toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const slug = t => fold(t).replace(/[^a-z0-9]+/g, '');
const digits = v => Number(String(v).replace(/\D/g, '')) || 0;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const canMorph = () => document.startViewTransition && !reduced();
let morphing = false;
const transition = fn => (canMorph() && !morphing) ? document.startViewTransition(fn) : fn();
const desktop = () => matchMedia('(min-width: 900px)').matches;
const visible = el => el && el.isConnected && el.getClientRects().length > 0;

// Bir öğe (ör. kart fotoğrafı) yeni ekrandaki karşılığına büyüyerek dönüşür
function morph(from, update, getTo) {
  if (!canMorph() || !visible(from)) return update();
  from.style.viewTransitionName = 'hero';
  morphing = true;
  document.documentElement.classList.add('morph');
  let to;
  const vt = document.startViewTransition(async () => {
    from.style.viewTransitionName = '';
    update();
    to = getTo();
    if (to) to.style.viewTransitionName = 'hero';
    await ready(to);
  });
  vt.finished.finally(() => {
    morphing = false;
    document.documentElement.classList.remove('morph');
    if (!to) return;
    to.style.viewTransitionName = '';
    // WebKit, geçişten sonra resmi bazen çizmiyor; yeniden yerleştirince düzeliyor
    if (to.tagName === 'IMG') { to.style.display = 'none'; to.offsetWidth; to.style.display = ''; }
  });
}
// Hedef fotoğraf yüklenmeden geçiş başlamasın (en çok 300 ms beklenir)
function ready(el) {
  const shots = el && $('.shots', el);
  const img = shots ? shots.children[shotIndex(shots)] : el && el.tagName === 'IMG' ? el : null;
  if (img) return Promise.race([img.decode().catch(() => {}), new Promise(r => setTimeout(r, 300))]);
}

function store(key, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify(value));
  } catch { return null; }
}

function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('on');
  clearTimeout(t.timer);
  t.timer = setTimeout(() => t.classList.remove('on'), 1800);
}

/* ---------- İlan metinleri ---------- */
const price = l => `${tl.format(l.fiyat)} TL${l.durum === 'kiralik' ? ' <small>/ ay</small>' : ''}`;
const floorText = l => !l.kat ? null : /^\d+$/.test(l.kat) ? `${l.kat}. kat` : l.kat.toLocaleLowerCase('tr');
const facts = l => [l.oda || l.tur, `${tl.format(l.brut)} m²`, l.tur === 'Arsa' ? l.imar : floorText(l)].filter(Boolean).join(' · ');
const isNew = l => (Date.now() - new Date(l.tarih + 'T00:00')) / 864e5 <= 3;
const perM2 = l => l.durum === 'satilik' && l.brut ? Math.round(l.fiyat / l.brut) : null;

/* ---------- Favoriler ---------- */
let favs = new Set(store('fdg-fav') || []);
function toggleFav(no) {
  favs.has(no) ? favs.delete(no) : favs.add(no);
  store('fdg-fav', [...favs]);
  $$(`[data-fav="${no}"]`).forEach(b => b.setAttribute('aria-pressed', favs.has(no)));
  renderFavCount();
  // Favorilerde kalp kaldırılınca kart yerinde kalır; yanlışlıkla basılırsa tekrar basmak yeter
  $('#cmpbtn').hidden = favs.size < 2;
}
function renderFavCount() {
  $('#favn').hidden = !favs.size;
  $('#favn').textContent = favs.size;
}

/* ---------- Kart ---------- */
const heart = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';

// Kartlar küçük kopyayı, detay ve tur büyük fotoğrafı yükler
const small = f => f.replace(/\.jpg$/, '-s.jpg');
function photos(l, alt, big) {
  const n = l.foto.length;
  const img = (f, i) => big
    ? `<img src="${f}" alt="${alt} fotoğraf ${i + 1}"${i ? ' loading="lazy"' : ''} decoding="async">`
    : `<img src="${small(f)}" srcset="${small(f)} 640w, ${f} 960w" sizes="(min-width: 680px) 340px, 80vw" alt="${alt} fotoğraf ${i + 1}" loading="lazy" decoding="async">`;
  return `<div class="shots">${l.foto.map(img).join('')}</div>
    ${n > 1 ? `<div class="dots" aria-hidden="true">${l.foto.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>` : ''}`;
}

function card(l) {
  const tag = l.eskiFiyat ? '<span class="tag down">Fiyatı düştü</span>' : isNew(l) ? '<span class="tag">Yeni</span>' : '';
  return `<article class="card" data-no="${l.no}">
    <div class="ph" data-open="${l.no}">${photos(l, l.tur)}${tag}
      <button class="fav" type="button" data-fav="${l.no}" aria-pressed="${favs.has(l.no)}" aria-label="Favorilere ekle">${heart}</button>
    </div>
    <a class="meta" href="#ilan-${l.no}">
      <span class="price">${price(l)}</span>
      <span class="facts">${facts(l)}</span>
      <span class="loc">${l.mahalle}, ${l.ilce}</span>
    </a>
  </article>`;
}

// Fotoğraf kaydıkça noktalar ve oklar güncellenir
document.addEventListener('scroll', e => {
  const el = e.target;
  if (!el.classList || !el.classList.contains('shots')) return;
  const i = Math.round(el.scrollLeft / el.clientWidth);
  const box = el.parentElement;
  $$('.dots i', box).forEach((d, k) => d.classList.toggle('on', k === i));
  const count = $('.count', box);
  if (count) count.textContent = `${i + 1} / ${el.children.length}`;
}, { capture: true, passive: true });

// Masaüstünde fareyi kartın fotoğrafı üzerinde yana gezdirmek fotoğrafları değiştirir
const mouseHover = matchMedia('(hover: hover) and (pointer: fine)');
document.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || e.buttons || !mouseHover.matches) return;
  const shots = e.target.closest && e.target.closest('.card .shots');
  if (!shots || shots.children.length < 2) return;
  const r = shots.getBoundingClientRect();
  const i = Math.min(shots.children.length - 1, Math.floor((e.clientX - r.left) / r.width * shots.children.length));
  slideTo(shots, i);
});
document.addEventListener('pointerout', e => {
  const shots = e.target.closest && e.target.closest('.card .shots');
  if (shots && !shots.contains(e.relatedTarget)) slideTo(shots, 0);
});
// Yeni fotoğraf farenin gittiği yönden hafifçe kayarak gelir
function slideTo(shots, i) {
  const from = +(shots.dataset.i || 0);
  if (from === i) return;
  shots.dataset.i = i;
  shots.scrollLeft = i * shots.clientWidth;
  if (reduced()) return;
  const dir = i > from ? 1 : -1;
  shots.children[i].animate(
    [{ transform: `translateX(${dir * 8}px)`, opacity: 0.85 }, { transform: 'none', opacity: 1 }],
    { duration: 180, easing: 'ease-out' });
}

/* ---------- Ana sayfa ---------- */
const newest = (a, b) => b.tarih.localeCompare(a.tarih);
// Her ilan ana sayfada bir kez görünür; yeniler kartta "Yeni" etiketiyle seçilir
const ROWS = [
  { title: 'Satılık', hash: 'ilanlar-satilik', list: () => ILANLAR.filter(l => l.durum === 'satilik' && l.tur !== 'Arsa') },
  { title: 'Kiralık', hash: 'ilanlar-kiralik', list: () => ILANLAR.filter(l => l.durum === 'kiralik') },
  { title: 'Arsa ve tarla', hash: 'ilanlar-arsa', list: () => ILANLAR.filter(l => l.tur === 'Arsa') }
];

function renderHome() {
  $('#quick').innerHTML = [['Satılık', 'ilanlar-satilik'], ['Kiralık', 'ilanlar-kiralik'],
    ...TURLER.map(t => [t, 'ilanlar-' + slug(t)])].map(([t, h]) => `<a class="chip" href="#${h}">${t}</a>`).join('');
  $('#rows').innerHTML = ROWS.map((r, i) => `<section class="rail-sec">
    <div class="wrap rail-head"><h2>${r.title}</h2>
      <a href="#${r.hash}">Tümü</a></div>
    <blossom-carousel class="rail" id="rail${i}">${r.list().sort(newest).map(l => card(l)).join('')}</blossom-carousel>
  </section>`).join('');
}

/* ---------- Arama, filtre, sıralama ---------- */
const EMPTY = { q: '', durum: '', tur: [], oda: [], min: 0, max: 0, ilce: '', sira: 'yeni' };
let S = { ...EMPTY, liste: store('fdg-view') === 'liste' };

const SORT = {
  yeni: newest,
  artan: (a, b) => a.fiyat - b.fiyat,
  azalan: (a, b) => b.fiyat - a.fiyat,
  m2: (a, b) => b.brut - a.brut
};

function matches(l, s = S) {
  if (s.durum && l.durum !== s.durum) return false;
  if (s.tur.length && !s.tur.includes(l.tur)) return false;
  if (s.oda.length && !s.oda.some(o => o === '4+1' ? parseInt(l.oda) >= 4 : l.oda === o)) return false;
  if (s.min && l.fiyat < s.min) return false;
  if (s.max && l.fiyat > s.max) return false;
  if (s.ilce && l.ilce !== s.ilce) return false;
  if (s.q) {
    const text = fold([l.no, l.baslik, l.il, l.ilce, l.mahalle, l.tur, l.oda, l.durum === 'satilik' ? 'satılık' : 'kiralık'].join(' '));
    if (!fold(s.q).split(/\s+/).every(w => text.includes(w))) return false;
  }
  return true;
}
const results = (s = S) => ILANLAR.filter(l => matches(l, s)).sort(SORT[s.sira]);

// Filtreler adreste durur: #ilanlar-satilik-daire-oda3-karamursel-min2000000-artan
function toHash(s = S) {
  const parts = ['ilanlar', s.durum, ...s.tur.map(slug), ...s.oda.map(o => 'oda' + parseInt(o)),
    s.ilce && slug(s.ilce), s.min && 'min' + s.min, s.max && 'max' + s.max, s.sira !== 'yeni' && s.sira];
  return parts.filter(Boolean).join('-');
}
function fromHash(h) {
  const s = { ...EMPTY, tur: [], oda: [], q: S.q, liste: S.liste };
  for (const p of h.split('-').slice(1)) {
    if (p === 'satilik' || p === 'kiralik') s.durum = p;
    else if (SORT[p]) s.sira = p;
    else if (/^oda\d$/.test(p)) s.oda.push(p[3] + '+1');
    else if (/^min\d+$/.test(p)) s.min = +p.slice(3);
    else if (/^max\d+$/.test(p)) s.max = +p.slice(3);
    else {
      const tur = TURLER.find(t => slug(t) === p), ilce = ILCELER.find(i => slug(i) === p);
      if (tur) s.tur.push(tur); else if (ilce) s.ilce = ilce;
    }
  }
  return s;
}
// Sıralama ya da filtre değişince ekrandaki kartlar yeni yerlerine kayar.
// Yalnızca görünen kartlar adlandırılır, böylece çok ilanda da hafif kalır.
function nameVisibleCards() {
  for (const c of $$('#results .card')) {
    const r = c.getBoundingClientRect();
    c.style.viewTransitionName = r.bottom > 0 && r.top < innerHeight ? 'c' + c.dataset.no : '';
  }
}
function setState(change, animate = true) {
  const apply = () => { Object.assign(S, change); renderList(); };
  if (animate && canMorph() && !morphing) {
    nameVisibleCards();
    document.startViewTransition(() => { apply(); nameVisibleCards(); })
      .finished.finally(() => $$('#results .card').forEach(c => { c.style.viewTransitionName = ''; }));
  } else apply();
  history.replaceState(null, '', '#' + toHash());
}

function activeFilters() {
  return [
    ...S.tur.map(t => ({ label: t, without: { tur: S.tur.filter(x => x !== t) } })),
    ...S.oda.map(o => ({ label: o === '4+1' ? '4+1 ve üstü' : o, without: { oda: S.oda.filter(x => x !== o) } })),
    ...(S.min || S.max ? [{ label: `${S.min ? tl.format(S.min) : '0'} – ${S.max ? tl.format(S.max) : '∞'} TL`, without: { min: 0, max: 0 } }] : []),
    ...(S.ilce ? [{ label: S.ilce, without: { ilce: '' } }] : []),
    ...(S.durum ? [{ label: S.durum === 'satilik' ? 'Satılık' : 'Kiralık', without: { durum: '' }, hidden: true }] : []),
    ...(S.q ? [{ label: `“${S.q}”`, without: { q: '' }, hidden: true }] : [])
  ];
}

function renderList() {
  const list = results();
  const grid = $('#results');
  grid.classList.toggle('compact', S.liste);
  grid.innerHTML = list.length ? list.map(l => card(l)).join('') : emptyState();
  $('#count').textContent = `${list.length} ilan`;
  if ($('#q').value !== S.q) $('#q').value = S.q;
  $('#qx').hidden = !S.q;
  $('#sort').value = S.sira;
  $$('[data-durum]').forEach(b => b.setAttribute('aria-pressed', b.dataset.durum === S.durum));

  const filters = activeFilters().filter(f => !f.hidden);
  $('#fbtn').textContent = filters.length ? `Filtre (${filters.length})` : 'Filtre';
  $('#fbtn').classList.toggle('on', filters.length > 0);
  $('#active').innerHTML = filters.map((f, i) => `<button class="chip soft" type="button" data-drop="${i}">${f.label} ×</button>`).join('');
  $('#fgo').textContent = list.length ? `${list.length} ilanı göster` : 'Uygun ilan yok';

  const nextView = S.liste ? 'kart' : 'liste';
  $('#vbtn').innerHTML = nextView === 'liste'
    ? '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="6" height="5" rx="1"/><rect x="3" y="14" width="6" height="5" rx="1"/><path d="M13 7h8M13 16h8"/></svg>'
    : '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M3 20h12"/></svg>';
  $('#vbtn').setAttribute('aria-label', nextView === 'liste' ? 'Liste görünümü' : 'Büyük kart görünümü');
}

// Sonuç yoksa: hangi filtre kalkarsa kaç ilan çıkacağını göster
function emptyState() {
  const tips = activeFilters()
    .map((f, i) => ({ ...f, i, n: results({ ...S, ...f.without }).length }))
    .filter(f => f.n > 0)
    .sort((a, b) => b.n - a.n);
  return `<div class="empty"><p>Bu aramaya uyan ilan yok.</p>
    ${tips.length ? `<p>Şunu kaldırırsanız ilan çıkıyor:</p><div class="chips">${tips.map(t =>
      `<button class="chip" type="button" data-loosen="${t.i}">${t.label} olmadan: ${t.n} ilan</button>`).join('')}</div>` : ''}
    <div class="actions" style="justify-content:center"><button class="btn" type="button" data-reset>Her şeyi temizle</button></div></div>`;
}

/* ---------- Filtre paneli ---------- */
const option = (type, name, value, text) =>
  `<label><input type="${type}" name="${name}" value="${value}">${text}</label>`;

function buildFilterForm() {
  $('#o-tur').innerHTML = TURLER.map(t => option('checkbox', 'tur', t, t)).join('');
  $('#o-oda').innerHTML = ODALAR.map(o => option('checkbox', 'oda', o, o === '4+1' ? '4+1 ve üstü' : o)).join('');
  $('#o-ilce').innerHTML = option('radio', 'ilce', '', 'Tümü') + ILCELER.map(i => option('radio', 'ilce', i, i)).join('');
}
function fillFilterForm() {
  $$('#fform input[name=tur]').forEach(i => { i.checked = S.tur.includes(i.value); });
  $$('#fform input[name=oda]').forEach(i => { i.checked = S.oda.includes(i.value); });
  $('#o-oda').parentElement.hidden = !odaFits(S.tur);
  $$('#fform input[name=ilce]').forEach(i => { i.checked = i.value === S.ilce; });
  const ay = S.durum === 'kiralik' ? ' (aylık)' : '';
  $('#pmin').placeholder = 'En az' + ay;
  $('#pmax').placeholder = 'En çok' + ay;
  $('#pmin').value = S.min ? tl.format(S.min) : '';
  $('#pmax').value = S.max ? tl.format(S.max) : '';
}
$('#fform').addEventListener('input', e => {
  const t = e.target;
  if (t.name === 'tur') {
    const tur = $$('#fform input[name=tur]:checked').map(i => i.value);
    setState(odaFits(tur) ? { tur } : { tur, oda: [] }, false);
    fillFilterForm();
  }
  else if (t.name === 'oda') setState({ oda: $$('#fform input[name=oda]:checked').map(i => i.value) }, false);
  else if (t.name === 'ilce') setState({ ilce: t.value }, false);
  else if (t.id === 'pmin' || t.id === 'pmax') {
    const n = digits(t.value);
    t.value = n ? tl.format(n) : '';
    setState({ [t.id === 'pmin' ? 'min' : 'max']: n }, false);
  }
});

/* ---------- Detay ---------- */
const FIELDS = [
  ['no', 'İlan no'], ['tarih', 'İlan tarihi'], ['tur', 'Emlak tipi'], ['brut', 'm² (brüt)'], ['net', 'm² (net)'],
  ['oda', 'Oda sayısı'], ['kat', 'Bulunduğu kat'], ['katSayisi', 'Kat sayısı'], ['binaYasi', 'Bina yaşı'],
  ['isitma', 'Isıtma'], ['imar', 'İmar durumu'], ['banyo', 'Banyo'], ['mutfak', 'Mutfak'], ['balkon', 'Balkon'],
  ['asansor', 'Asansör'], ['otopark', 'Otopark'], ['esya', 'Eşya'], ['kullanim', 'Kullanım durumu'],
  ['site', 'Site içinde'], ['aidat', 'Aidat'], ['depozito', 'Depozito'], ['kredi', 'Krediye uygun'],
  ['tapu', 'Tapu durumu'], ['takas', 'Takas']
];
function fieldValue(l, key) {
  const v = l[key];
  if (v == null || v === '') return null;
  if (key === 'tarih') return new Date(v + 'T00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  if (key === 'tur') return `${l.durum === 'satilik' ? 'Satılık' : 'Kiralık'} ${v.toLocaleLowerCase('tr')}`;
  if (key === 'brut' || key === 'net') return tl.format(v);
  if (key === 'aidat' || key === 'depozito') return `${tl.format(v)} TL`;
  return v;
}

function similar(l) {
  const gap = x => Math.abs(Math.log(x.fiyat / l.fiyat));
  return ILANLAR.filter(x => x.no !== l.no && x.durum === l.durum && x.tur === l.tur).sort((a, b) => gap(a) - gap(b)).slice(0, 6);
}

function renderDetail(l) {
  const rows = FIELDS.map(([k, label]) => [label, fieldValue(l, k)]).filter(r => r[1] != null);
  const dl = list => `<dl class="kv">${list.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const m2 = perM2(l);
  const n = Math.min(l.foto.length, 5) === 4 ? 3 : Math.min(l.foto.length, 5);
  $('#dbody').innerHTML = `
    <div class="gal">${photos(l, l.baslik, true)}${l.foto.length > 1 ? `<span class="count">1 / ${l.foto.length}</span>` : ''}</div>
    <div class="mosaic" data-n="${n}">${l.foto.slice(0, n).map((f, i) => `<img src="${f}" alt="${l.baslik} fotoğraf ${i + 1}" data-tour="${i}">`).join('')}
      ${l.foto.length > 1 ? '<button class="btn" type="button" data-tour="0">Tüm fotoğraflar</button>' : ''}</div>
    <div class="d">
      <aside class="d-side">
        <div class="d-top">
          <p class="price">${price(l)}</p>
          <div>
            <button class="fav" type="button" data-fav="${l.no}" aria-pressed="${favs.has(l.no)}" aria-label="Favorilere ekle">${heart}</button>
            <button class="fav" type="button" data-share aria-label="Paylaş"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg></button>
          </div>
        </div>
        ${m2 || l.eskiFiyat ? `<p class="sub">${m2 ? `m² başına ${tl.format(m2)} TL` : ''}${l.eskiFiyat ? `<s>${tl.format(l.eskiFiyat)} TL</s>` : ''}</p>` : ''}
        <div class="side-actions">${$('#detail > .actions').innerHTML}</div>
      </aside>
      <div class="d-main">
        <h1>${l.baslik}</h1>
        <p class="loc">${l.mahalle} Mah., ${l.ilce} / ${l.il}</p>
        ${dl(rows.slice(0, 8))}
        ${rows.length > 8 ? `<details><summary>Tüm bilgiler</summary>${dl(rows.slice(8))}</details>` : ''}
        ${l.ozellikler ? `<h3>Özellikler</h3><dl class="oz">${Object.entries(l.ozellikler).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}
        <h3>Konum</h3>
        <p>${l.mahalle} Mahallesi, ${l.ilce} / ${l.il}. Tam adres görüşmede paylaşılır.</p>
      </div>
    </div>
    ${similar(l).length ? `<section class="similar"><h3 class="wrap">Benzer ilanlar</h3><blossom-carousel class="rail">${similar(l).map(x => card(x)).join('')}</blossom-carousel></section>` : ''}`;
  detailNo = l.no;
  // WhatsApp mesajı hangi ilan olduğunu söyleyerek açılır
  const text = `Merhaba, "${l.baslik}" ilanıyla ilgileniyorum (ilan no ${l.no}): ${location.origin}${location.pathname}#ilan-${l.no}`;
  $$('#detail a[href^="https://wa.me/"]').forEach(a => { a.href = 'https://wa.me/905394280683?text=' + encodeURIComponent(text); });
}

/* ---------- Favoriler ve karşılaştırma ---------- */
function renderFavs() {
  const list = ILANLAR.filter(l => favs.has(l.no));
  $('#favlist').innerHTML = list.length ? list.map(l => card(l)).join('')
    : '<div class="empty"><p>Henüz favori yok. Bir ilanın kalbine basınca burada görünür.</p><div class="actions" style="justify-content:center"><a class="btn" href="#ilanlar">İlanlara bak</a></div></div>';
  $('#cmpbtn').hidden = list.length < 2;
}

const COMPARE = [
  ['Fiyat', l => price(l), 'fiyat', 'low'],
  ['m² (brüt)', l => tl.format(l.brut), 'brut', 'high'],
  ['m² başına', l => perM2(l) ? tl.format(perM2(l)) + ' TL' : '–', perM2, 'low'],
  ['Oda', l => l.oda || '–'], ['Kat', l => floorText(l) || '–'], ['Bina yaşı', l => l.binaYasi || '–'],
  ['Isıtma', l => l.isitma || '–'], ['Aidat', l => l.aidat != null ? tl.format(l.aidat) + ' TL' : '–'],
  ['Konum', l => `${l.mahalle}, ${l.ilce}`]
];
function renderCompare() {
  const list = ILANLAR.filter(l => favs.has(l.no));
  const best = (get, dir) => {
    const vals = list.map(l => typeof get === 'function' ? get(l) : l[get]).filter(v => v != null);
    return dir === 'low' ? Math.min(...vals) : Math.max(...vals);
  };
  $('#cbody').innerHTML = `<table class="cmp">
    <thead><tr><td></td>${list.map(l => `<th scope="col"><img src="${l.foto[0]}" alt=""><a href="#ilan-${l.no}">${l.oda || l.tur} · ${l.mahalle}</a></th>`).join('')}</tr></thead>
    <tbody>${COMPARE.map(([label, show, key, dir]) => {
      const b = key && list.every(l => l.durum === list[0].durum) ? best(key, dir) : null;
      return `<tr><th scope="row">${label}</th>${list.map(l => {
        const v = key ? (typeof key === 'function' ? key(l) : l[key]) : null;
        return `<td${b != null && v === b ? ' class="best"' : ''}>${show(l)}</td>`;
      }).join('')}</tr>`;
    }).join('')}</tbody></table>`;
}

/* ---------- Alttan açılan paneller ---------- */
let detailNo = null, heroFrom = null;

function openSheet(d) {
  $$('dialog[open]').forEach(o => o !== d && closeNow(o));
  d.classList.remove('closing');
  if (!d.open) d.showModal();
}
function closeNow(d) {
  d.classList.remove('closing');
  d.close();
  d.style.transform = d.style.backgroundColor = '';
  if (d.id === 'tour') $('#tshots').style.transform = '';
}
// Detay ve fotoğraf turu adrese bağlı: kapatmak bir önceki adrese döner
function closeSheet(d) {
  if (!d.open) return;
  if (d.id === 'tour') return back('#ilan-' + detailNo);
  if (d.id === 'detail') return back('#' + returnTo);
  hideSheet(d);
}
function back(fallback) {
  if (cameFromPage) history.back(); else location.replace(fallback);
}
function hideSheet(d) {
  if (!d.open || d.classList.contains('closing')) return;
  if (reduced()) return closeNow(d);
  d.classList.add('closing');
  setTimeout(() => { if (d.classList.contains('closing')) closeNow(d); }, 200);
}

// Aşağı çekince kapanır; yana kaydırma (fotoğraflar) ve içerik kaydırma bozulmaz
function dragToClose(d, target = d) {
  let x0, y0, dy, lastY, lastT, speed, state = 'off';
  d.addEventListener('touchstart', e => {
    const scroller = e.target.closest('.scroll-y');
    state = !d.open || (scroller && scroller.scrollTop > 0) ? 'off' : 'wait';
    x0 = e.touches[0].clientX; y0 = lastY = e.touches[0].clientY; lastT = performance.now(); dy = speed = 0;
  }, { passive: true });
  d.addEventListener('touchmove', e => {
    if (state === 'off') return;
    const x = e.touches[0].clientX, y = e.touches[0].clientY, mx = x - x0, my = y - y0;
    if (state === 'wait') {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      state = my > 0 && my > Math.abs(mx) ? 'drag' : 'off';
      if (state === 'off') return;
    }
    e.preventDefault();
    const now = performance.now();
    speed = (y - lastY) / Math.max(1, now - lastT);
    lastY = y; lastT = now;
    dy = Math.max(0, my);
    target.style.transition = 'none';
    target.style.transform = `translateY(${dy}px)`;
    if (d.id === 'tour') d.style.backgroundColor = `rgba(0,0,0,${Math.max(0.2, 1 - dy / 400)})`;
  }, { passive: false });
  d.addEventListener('touchend', () => {
    if (state !== 'drag') return void (state = 'off');
    state = 'off';
    target.style.transition = '';
    // Yeterince çekildiyse ya da hızla aşağı fırlatıldıysa kapanır
    if (dy > 140 || (speed > 0.8 && dy > 40)) return closeSheet(d);
    target.style.transform = '';
    d.style.backgroundColor = '';
  });
}

$$('dialog').forEach(d => {
  d.addEventListener('cancel', e => { e.preventDefault(); closeSheet(d); });
  d.addEventListener('click', e => {
    if (e.target !== d || d.id === 'tour') return;
    const r = d.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) closeSheet(d);
  });
  dragToClose(d, d.id === 'tour' ? $('#tshots') : d);
  // Fareyle tutamaktan çekmek için
  const grab = $('[data-grab]', d);
  if (!grab) return;
  let startY = null, dy = 0;
  grab.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; startY = e.clientY; dy = 0; grab.setPointerCapture(e.pointerId); });
  grab.addEventListener('pointermove', e => { if (startY == null) return; dy = Math.max(0, e.clientY - startY); d.style.transform = `translateY(${dy}px)`; });
  const end = () => { if (startY == null) return; startY = null; if (dy > 100) return closeSheet(d); d.style.transform = ''; };
  grab.addEventListener('pointerup', end);
  grab.addEventListener('pointercancel', end);
});

/* ---------- Fotoğraf turu ---------- */
const shotIndex = shots => shots ? Math.round(shots.scrollLeft / (shots.clientWidth || 1)) : 0;
const goToShot = (shots, i) => { if (shots) shots.scrollLeft = i * shots.clientWidth; };
// Detayda görünen fotoğraf: telefonda kaydırmalı galeri, masaüstünde mozaik
function detailPhoto(i = 0) {
  if (desktop()) return $(`#dbody .mosaic img[data-tour="${i}"]`) || $('#dbody .mosaic img');
  return $('#dbody .gal');
}
function openTour(l, i) {
  const t = $('#tour');
  $('#tshots').innerHTML = l.foto.map((f, k) => `<div class="slide"><img src="${f}" alt="${l.baslik} fotoğraf ${k + 1}"${Math.abs(k - i) > 1 ? ' loading="lazy"' : ''}></div>`).join('');
  $('#tcount').textContent = `${i + 1} / ${l.foto.length}`;
  t.showModal();
  goToShot($('#tshots'), i);
}
function tourShown() { return $(`#tshots .slide:nth-child(${shotIndex($('#tshots')) + 1}) img`); }

/* ---------- Detay açma ve kapama ---------- */
function showDetail(l, photo) {
  const d = $('#detail');
  const from = heroFrom;
  const open = () => {
    renderDetail(l);
    d.classList.toggle('vt', morphing);
    openSheet(d);
    goToShot($('#dbody .gal .shots'), photo);
    $('#dbody').scrollTop = 0;
  };
  heroFrom = null;
  morph(from, open, () => detailPhoto(photo));
}
function cardPhoto(no) {
  return $$(`.ph[data-open="${no}"]`).find(visible);
}

async function share() {
  const url = location.href;
  try { if (navigator.share) return await navigator.share({ title: document.title, url }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('Bağlantı kopyalandı'); } catch { toast('Bu önizlemede paylaşım kapalı'); }
}

/* ---------- Tıklamalar ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  const on = s => t.closest(s);
  let el;
  if ((el = on('[data-fav]'))) return toggleFav(el.dataset.fav);
  if ((el = on('.card')) && (on('[data-open]') || on('a.meta'))) heroFrom = $('.ph', el);
  if ((el = on('[data-tour]'))) return void (location.hash = `ilan-${detailNo}-foto${el.dataset.tour}`);
  if ((el = on('#dbody .gal img'))) return void (location.hash = `ilan-${detailNo}-foto${shotIndex(el.parentElement)}`);
  // Benzer ilandan geçiş geçmişe eklenmez; kapatınca listeye dönülür
  if ((el = on('.similar [data-open], .similar a[href^="#ilan-"]'))) { e.preventDefault(); return location.replace('#ilan-' + (el.dataset.open || el.hash.slice(6))); }
  if ((el = on('[data-open]'))) return void (location.hash = 'ilan-' + el.dataset.open);
  if ((el = on('[data-durum]'))) return setState({ durum: el.dataset.durum });
  if ((el = on('[data-drop]'))) return setState(activeFilters().filter(f => !f.hidden)[el.dataset.drop].without);
  if ((el = on('[data-loosen]'))) return setState(activeFilters()[el.dataset.loosen].without);
  if (on('[data-reset]')) return setState({ ...EMPTY, liste: S.liste });
  if (on('[data-close]')) return closeSheet(t.closest('dialog'));
  if (on('[data-share]')) return share();
  if (on('#fbtn')) { fillFilterForm(); return openSheet($('#filters')); }
  if (on('#fgo')) return closeSheet($('#filters'));
  if (on('#fclear')) { setState({ tur: [], oda: [], min: 0, max: 0, ilce: '' }, false); return fillFilterForm(); }
  if (on('#vbtn')) { store('fdg-view', S.liste ? 'kart' : 'liste'); return setState({ liste: !S.liste }); }
  if (on('#cmpbtn')) { renderCompare(); return openSheet($('#compare')); }
  if (on('[data-focus]')) focusSearch = true;
});

$('#q').addEventListener('input', e => setState({ q: e.target.value }, false));
$('#q').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$('#qx').addEventListener('click', () => { setState({ q: '' }, false); $('#q').focus(); });
$('#sort').addEventListener('change', e => setState({ sira: e.target.value }));

/* ---------- Sayfalar (adresteki # kısmı) ---------- */
let view = null, returnTo = 'ilanlar', cameFromPage = false, focusSearch = false;

function show(name) {
  if (view === name) return;
  const go = () => {
    for (const id of ['home', 'list', 'favs']) $('#' + id).hidden = id !== name;
    document.body.dataset.view = name;
    view = name;
    scrollTo(0, 0);
  };
  view ? transition(go) : go();
}

function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  const m = h.match(/^ilan-(\d+)(?:-foto(\d+))?$/);
  const d = $('#detail'), t = $('#tour');
  if (m && byNo[m[1]]) {
    const l = byNo[m[1]], photo = m[2] == null ? null : Math.min(+m[2], l.foto.length - 1);
    if (!view) { S = { ...S, ...fromHash('ilanlar') }; renderList(); show('list'); }
    if (!d.open || detailNo !== l.no) showDetail(l, photo || 0);
    if (photo != null && !t.open) {
      const from = d.open ? (desktop() ? detailPhoto(photo) : $('#dbody .gal')) : null;
      return morph(from, () => openTour(l, photo), tourShown);
    }
    if (photo == null && t.open) {
      const i = shotIndex($('#tshots'));
      return morph(tourShown(), () => { closeNow(t); goToShot($('#dbody .gal .shots'), i); }, () => detailPhoto(i));
    }
    return;
  }
  if (d.open && detailNo) {
    // Detay kapanırken fotoğraf geldiği karta geri küçülür
    const no = detailNo;
    detailNo = null;
    if (t.open) closeNow(t);
    return morph(detailPhoto(shotIndex($('#dbody .gal .shots'))), () => {
      if (morphing) $$('dialog[open]').forEach(closeNow); else $$('dialog[open]').forEach(hideSheet);
      routePage(h);
    }, () => cardPhoto(no));
  }
  $$('dialog[open]').forEach(hideSheet);
  routePage(h);
}

function routePage(h) {
  if (h === 'favoriler') { renderFavs(); returnTo = 'favoriler'; return show('favs'); }
  if (h.startsWith('ilanlar')) {
    S = { ...S, ...fromHash(h) };
    renderList();
    returnTo = toHash();
    show('list');
    if (focusSearch) { focusSearch = false; $('#q').focus(); }
    return;
  }
  returnTo = '';
  show('home');
  if (h === 'iletisim') requestAnimationFrame(() => $('#iletisim').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' }));
}

// Turda klavye okları
addEventListener('keydown', e => {
  if (!$('#tour').open || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const s = $('#tshots');
  s.scrollBy({ left: (e.key === 'ArrowLeft' ? -1 : 1) * s.clientWidth, behavior: reduced() ? 'auto' : 'smooth' });
});

addEventListener('hashchange', () => { cameFromPage = true; route(); });

buildFilterForm();
renderHome();
renderFavCount();
route();

addEventListener('claude:export', e => e.detail.setRows('#results', results().map(l => ({
  'İlan no': l.no, 'Başlık': l.baslik, 'Durum': l.durum === 'satilik' ? 'Satılık' : 'Kiralık', 'Tür': l.tur,
  'Fiyat (TL)': l.fiyat, 'Oda': l.oda || '', 'm²': l.brut, 'Konum': `${l.mahalle}, ${l.ilce}`
}))));
