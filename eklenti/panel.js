import { liste, ilan, kucult, fark } from './oku.js';

const ALICI = 'http://127.0.0.1:4480';
const $ = id => document.getElementById(id);
const tl = n => n.toLocaleString('tr') + ' TL';
const adi = s => s.replace(/^Furkan Demir['’]?den\s+/i, '');

// secmeli: işaretle, güncelle. Diğerlerinde ilanın fotoğrafları seçilince ilan güncellemeye girer.
const GRUP = {
  fiyat: { ad: 'fiyatı değişen', secmeli: true, alt: x => `${tl(x.eski)} → ${tl(x.fiyat)}` },
  kalkan: { ad: 'ilan Emlakjet’ten kalkmış', secmeli: true, alt: () => 'Siteden de kaldırılır' },
  yeni: { ad: 'yeni ilan', alt: x => tl(x.fiyat) },
  foto: { ad: 'fotoğrafı eksik', alt: x => tl(x.fiyat) }
};
const dosyalar = new Map(); // ilan no: seçilen fotoğraflar
let f, calisiyor = false;

function yaz(baslik, alt = '', oran = null) {
  $('durum').textContent = baslik;
  $('alt').textContent = alt;
  $('cubuk').hidden = oran === null;
  if (oran !== null) $('cubuk').value = oran;
}

async function alici(yol, secenek = {}) {
  let r;
  try { r = await fetch(ALICI + yol, { ...secenek, headers: { 'X-FDG': '1' } }); }
  catch { throw new Error('Siteye bağlanılamadı. Bilgisayarda “npm run al” çalışıyor olmalı.'); }
  const v = await r.json();
  if (!r.ok) throw new Error(v.hata);
  return v;
}

const secili = k => [...document.querySelectorAll(`[data-grup="${k}"] label input:checked`)].map(i => i.value);

function say() {
  for (const d of document.querySelectorAll('details')) {
    const k = d.dataset.grup, hepsi = f[k].length, n = GRUP[k].secmeli ? secili(k).length : f[k].filter(x => dosyalar.has(x.no)).length;
    const tum = d.querySelector('summary input');
    if (tum) { tum.checked = n === hepsi; tum.indeterminate = n > 0 && n < hepsi; }
    d.querySelector('summary small').textContent = !n || (tum && n === hepsi) ? '' : `${n} seçili`;
  }
  $('git').disabled = !dosyalar.size && !secili('fiyat').length && !secili('kalkan').length;
}

const el = (ad, ozellik = {}, ...ic) => { const e = Object.assign(document.createElement(ad), ozellik); e.append(...ic); return e; };

function satir(k, g, x) {
  const yazi = el('span', {}, adi(x.baslik), el('small', { textContent: g.alt(x) }));
  if (g.secmeli) return el('label', {}, el('input', { type: 'checkbox', value: x.no, checked: true, onchange: say }), yazi);
  const sec = el('b', { textContent: 'Fotoğraf seç' });
  return el('label', {}, yazi, sec, el('input', {
    type: 'file', accept: 'image/*', multiple: true, className: 'dosya',
    onchange() {
      const d = [...this.files].slice(0, 60);
      if (d.length) dosyalar.set(x.no, d); else dosyalar.delete(x.no);
      sec.textContent = d.length ? `${d.length} fotoğraf` : 'Fotoğraf seç';
      sec.className = d.length ? 'var' : '';
      say();
    }
  }));
}

function goster() {
  $('gruplar').replaceChildren(...Object.entries(GRUP).filter(([k]) => f[k].length).map(([k, g]) => {
    const s = el('summary', {}, `${f[k].length} ${g.ad}`, el('small'));
    const d = el('details', { open: f[k].length <= 5 }, s, ...f[k].map(x => satir(k, g, x)));
    d.dataset.grup = k;
    if (g.secmeli) s.prepend(el('input', {
      type: 'checkbox', ariaLabel: `${g.ad}: tümünü seç`,
      onchange() { d.querySelectorAll('label input').forEach(i => i.checked = this.checked); say(); }
    }));
    return d;
  }));
  say();
}

const hata = e => { yaz('Olmadı', e.message); $('yenile').hidden = false; };

async function tek(is) { // aynı anda tek iş; dokunuşlar üst üste binmesin
  if (calisiyor) return;
  calisiyor = true;
  $('git').hidden = $('yenile').hidden = true;
  try { await is(); } catch (e) { hata(e); } finally { calisiyor = false; }
}

const kontrol = () => tek(async () => {
  $('gruplar').replaceChildren();
  dosyalar.clear();
  yaz('Emlakjet okunuyor', '', 0);
  const site = await alici('/ilanlar');
  const oradaki = await liste((n, t) => yaz('Emlakjet okunuyor', `${n} / ${t} ilan`, n / t));
  f = fark(oradaki, site);
  if (!Object.values(f).some(x => x.length)) yaz('Site güncel', `Emlakjet’teki ${oradaki.length} ilanla karşılaştırıldı.`);
  else {
    yaz('Sitede olmayan değişiklikler var');
    goster();
    $('git').textContent = 'Siteyi güncelle';
    $('git').hidden = false;
  }
  $('yenile').hidden = false;
});

const guncelle = () => tek(async () => {
  const fiyatlar = secili('fiyat'), istek = {
    fiyat: f.fiyat.filter(x => fiyatlar.includes(x.no)).map(({ no, fiyat }) => ({ no, fiyat })), kalkan: secili('kalkan'), yeni: [], foto: []
  };
  const isler = ['yeni', 'foto'].flatMap(k => f[k].filter(x => dosyalar.has(x.no)).map(x => [k, x]));
  const olmayan = [];
  $('gruplar').replaceChildren();
  for (const [i, [tur, x]] of isler.entries()) {
    const d = dosyalar.get(x.no), n = d.length;
    try {
      yaz('İlanlar hazırlanıyor', `${i + 1} / ${isler.length} ilan`, i / isler.length);
      const bilgi = tur === 'yeni' && await ilan(x.no);
      for (const [j, dosya] of d.entries()) {
        await alici(`/foto/${x.no}/${j + 1}`, { method: 'POST', body: await kucult(dosya) });
        yaz('İlanlar hazırlanıyor', `${i + 1} / ${isler.length} ilan · ${j + 1} / ${n} fotoğraf`, (i + (j + 1) / n) / isler.length);
      }
      istek[tur].push(tur === 'foto' ? { no: x.no, n } : { ...x, ...bilgi, n });
    } catch (e) { olmayan.push(`${adi(x.baslik)}: ${e.message}`); }
  }
  yaz('Siteye yazılıyor', '', 1);
  const { say: s } = await alici('/uygula', { method: 'POST', body: JSON.stringify(istek) });
  const ozet = [[s.fiyat, 'fiyat değişti'], [s.yeni, 'ilan eklendi'], [s.kalkan, 'ilan kaldırıldı'], [s.foto, 'ilanın fotoğrafları değişti']].filter(([n]) => n).map(x => x.join(' '));
  yaz(ozet.length ? 'Siteye yazıldı' : 'Hiçbir şey değişmedi', [...ozet, ...ozet.length ? ['', 'Site yayınlanınca görünür.'] : [], ...olmayan.length ? ['', 'Alınamayanlar:', ...olmayan] : []].join('\n'));
  $('yenile').hidden = false;
});

$('git').onclick = guncelle;
$('yenile').onclick = kontrol;
kontrol();
