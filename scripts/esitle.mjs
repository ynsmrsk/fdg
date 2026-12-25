// Eklentinin Sahibinden'de gördüğü değişiklikleri site verisine uygular. Gelen her değer burada denetlenir.
//   liste:  açılan ilan listesindeki satırlar (fiyat, bağlantı; "Yayında Değil" sekmesindekiler siteden kalkar)
//   kayit:  yayına alınan ya da düzenlenen ilanın bütün bilgileri
//   kalkti: "İlanı Yayından Kaldır" ile kaldırılan ilan
// Listede görünmemek kaldırılma sayılmaz: Sahibinden her seferinde ilanların bir kısmını gösterir.
import { alanlar, ETIKET, sayi } from './alan.mjs';
import { basliklar, cevirisiz } from './cevir.mjs';
import { maddeler, ozet } from './aciklama.mjs';
import { benzer, fotoEkle, iz, siteFoto } from './foto.mjs';

export const bugun = () => new Date().toISOString().slice(0, 10);
const NO = /^\d{9,11}$/, FOTO = /^https:\/\/(i\d+\.shbdn\.com|image\d+\.sahibinden\.com)\/photos\/\d\d\/\d\d\/\d\d\/(?:[a-z\d]+_)?(\d{9,11}[a-z\d]{2,4})\.(jpg|avif)$/;
const ad = s => String(s ?? '').replace(/\s+/g, ' ').trim().toLocaleUpperCase('tr');
export const ayni = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const fotoYolu = (url, boy) => url.replace(/\/(?:[a-z\d]+_)?([^/_]+)\.\w+$/, `/${boy}$1.jpg`);
const fark = Number(process.env.FDG_ARSIV_GUN || 120);

function fiyatYaz(l, fiyat) {
  if (fiyat < l.fiyat) l.eskiFiyat = l.fiyat; else delete l.eskiFiyat;
  l.fiyat = fiyat;
}

export function numaradan(v, no) { return v.ilanlar.find(l => v.kaynak[l.id]?.no === no); }

// Numarası henüz bilinmeyen ilan başlığından, aynı başlıktan birkaç tane varsa fiyatından tanınır
export function basliktan(v, baslik, fiyat, bosta = l => !v.kaynak[l.id].no) {
  const a = v.ilanlar.filter(l => ad(v.kaynak[l.id]?.baslik) === ad(baslik)), bos = a.filter(bosta);
  if (a.length < 2) return bos[0];
  const b = bos.filter(l => l.fiyat === fiyat);
  return b.length === 1 ? b[0] : undefined;
}

// Kaynaktaki yeni hâli son görülenle karşılaştırıp siteye yazar
export function farklar(l, k, { fiyat, baslik, metin, a }) {
  const degisen = [];
  if (l.fiyat !== fiyat) { fiyatYaz(l, fiyat); degisen.push('fiyat'); }
  // Yalnız Sahibinden'de değişen alan yazılır; sitede elle düzeltilmiş diğer bilgiler korunur
  if (k.a) for (const alan of new Set([...Object.keys(k.a), ...Object.keys(a)])) if (!ayni(k.a[alan], a[alan])) {
    if (a[alan] === undefined) delete l[alan]; else l[alan] = a[alan];
    degisen.push(alan);
  }
  if (k.baslik && ad(k.baslik) !== ad(baslik)) { l.baslik = basliklar({ baslik }, l); degisen.push('başlık'); }
  if (k.metin && k.metin !== ozet(metin)) {
    const m = maddeler(metin);
    if (m.tr.length) l.aciklama = m; else delete l.aciklama;
    degisen.push('açıklama');
  }
  return degisen;
}

function bagla(v, l, no, link) {
  const k = v.kaynak[l.id] ||= {};
  k.no = no;
  if (link && new RegExp(`^https://www\\.sahibinden\\.com/ilan/[\\w%-]+-${no}/detay/?$`).test(link)) l.sahibinden = link;
}

function kaldir(v, no, notlar) {
  const l = numaradan(v, no);
  if (!l) return false;
  if (v.ilanlar.length < 2) throw new Error('Site boş kalacaktı, hiçbir şey değiştirilmedi.');
  v.ilanlar.splice(v.ilanlar.indexOf(l), 1);
  v.arsiv = [...v.arsiv.filter(a => a.no !== no), { no, gun: bugun(), l }];
  notlar.push(`${l.id} kalktı: ${l.baslik.tr}`);
  return true;
}

function geriAl(v, no, notlar) {
  const a = v.arsiv.find(x => x.no === no);
  if (!a || !a.l.foto.every(f => v.bilgi[f])) return;
  v.arsiv = v.arsiv.filter(x => x !== a);
  v.ilanlar.push(a.l);
  notlar.push(`${a.l.id} yeniden yayında: ${a.l.baslik.tr}`);
  return a.l;
}

function liste(v, o, notlar) {
  if (!Array.isArray(o.ilanlar) || o.ilanlar.length > 200) throw new Error('Liste geçersiz.');
  const satir = o.ilanlar.filter(x => NO.test(x?.no));
  if (o.sekme === 'degil') {
    const n = satir.filter(x => numaradan(v, x.no));
    // Bir sayfada bu kadar ilanın birden kalkması olağan değildir; sayfa yanlış okunmuş olabilir
    if (n.length > 8) { notlar.push(`${n.length} ilan birden kalkmış görünüyor, dokunulmadı.`); return; }
    for (const x of n) kaldir(v, x.no, notlar);
    return;
  }
  if (o.sekme !== 'yayinda') return;
  for (const x of satir) {
    if (!Number.isSafeInteger(x.fiyat) || x.fiyat <= 0) continue;
    const l = numaradan(v, x.no) || geriAl(v, x.no, notlar) || basliktan(v, x.baslik, x.fiyat);
    if (!l) { notlar.push(`Sitede yok, düzenleme sayfasından gelmesi bekleniyor: ${x.no} ${x.baslik}`); continue; }
    bagla(v, l, x.no, x.link);
    // İnceleme bitene kadar listede düzenlemeden önceki fiyat durur
    const k = v.kaynak[l.id];
    if (k.onceki === x.fiyat && l.fiyat !== x.fiyat) continue;
    delete k.onceki;
    if (l.fiyat !== x.fiyat) { notlar.push(`${l.id} fiyat: ${l.fiyat} → ${x.fiyat}`); fiyatYaz(l, x.fiyat); l.guncel = bugun(); }
  }
}

// Fotoğraf önce ilanın sitedeki fotoğraflarında, sonra Furkan'ın eklediği dosyalarda aranır; ikisinde de yoksa
// Sahibinden'in damgalı kopyası kullanılır (telefondan eklenenler) ve sonraki dışa aktarmada yenilenir. Döner: [[kod, ad], …]
const kod = url => url.match(FOTO)[2];
const enBuyuk = (url, indir) => indir(fotoYolu(url, 'x16_')).catch(e => { if (!e.yok) throw e; return indir(fotoYolu(url, 'big_')); }); // en büyük boy her fotoğrafta yoktur
async function fotolar(v, o, l, { dosya, indir }, notlar) {
  const bilinen = new Map(v.kaynak[l?.id]?.foto || []), sonuc = o.fotolar.map(u => [kod(u), l?.foto.includes(bilinen.get(kod(u))) ? bilinen.get(kod(u)) : undefined]);
  const eksik = o.fotolar.map((url, i) => ({ url, i })).filter(({ i }) => !sonuc[i][1]);
  if (!eksik.length) return sonuc;
  const adaylar = [], alinan = new Set(sonuc.map(x => x[1]));
  for (const f of l?.foto || []) if (!alinan.has(f)) adaylar.push({ f, iz: await iz(await siteFoto(f)) });
  for (const id of o.dosyalar || []) { const veri = await dosya(id); adaylar.push({ veri, iz: await iz(veri) }); }
  const kart = await Promise.all(eksik.map(async k => ({ ...k, iz: await iz(await indir(fotoYolu(k.url, 'lthmb_'))) })));
  const cift = kart.flatMap((k, n) => adaylar.map((a, j) => [benzer(k.iz, a.iz), n, j])).filter(c => c[0] > .9).sort((a, b) => b[0] - a[0]);
  const kim = new Map(), dolu = new Set();
  for (const [, n, j] of cift) if (!kim.has(n) && !dolu.has(j)) { kim.set(n, j); dolu.add(j); }
  let damgali = 0;
  for (const [n, k] of kart.entries()) {
    const a = adaylar[kim.get(n)];
    let f = a?.f;
    if (!f) {
      const [yeni, b] = await fotoEkle(a ? a.veri : await enBuyuk(k.url, indir), v.bilgi);
      v.bilgi[f = yeni] = b;
      if (!a) damgali++;
    }
    sonuc[k.i][1] = f;
  }
  if (damgali) notlar.push(`${damgali} fotoğrafın damgasız aslı yok`);
  return sonuc;
}

// Sitedeki sıra elle düzenlenmiş olabilir: Furkan sırayı değiştirmedikçe korunur, yeni fotoğraf Sahibinden'de ardından geldiği fotoğrafın yanına girer
function sirala(eski, once, simdi) {
  const yeni = [...new Set(simdi.map(x => x[1]))], ilk = once?.map(x => x[1]).filter(f => yeni.includes(f)), kalan = ilk && yeni.filter(f => ilk.includes(f));
  if (ilk && !ayni(ilk, kalan)) return yeni;
  const s = eski.filter(f => yeni.includes(f));
  for (const [i, f] of yeni.entries()) if (!s.includes(f)) s.splice(i ? s.indexOf(yeni[i - 1]) + 1 : 0, 0, f);
  return s;
}

// Düzenlemede başlık da değişmiş olabilir: fotoğraflarının yarısı aynı olan ilan odur
async function fotodan(v, o, { indir }) {
  const kart = await Promise.all(o.fotolar.slice(0, 6).map(async u => iz(await indir(fotoYolu(u, 'lthmb_')))));
  for (const l of v.ilanlar.filter(x => !v.kaynak[x.id]?.no)) {
    let n = 0;
    const izler = await Promise.all(l.foto.map(async f => iz(await siteFoto(f))));
    for (const k of kart) if (izler.some(z => benzer(k, z) > .95)) n++;
    if (n >= Math.max(2, kart.length / 2)) return l;
  }
}

async function kayit(v, o, arac, notlar) {
  if (!NO.test(o.no) || !o.alanlar || typeof o.alanlar !== 'object') throw new Error('İlan bilgisi eksik.');
  if (o.para !== 'TL') throw new Error(`${o.no}: fiyat TL değil`);
  if (!Array.isArray(o.fotolar) || o.fotolar.length > 60 || !o.fotolar.every(u => FOTO.test(u))) throw new Error(`${o.no}: fotoğraf listesi geçersiz`);
  const fiyat = sayi(o.fiyat), baslik = String(o.baslik ?? '').replace(/[<>]/g, '').slice(0, 140), metin = String(o.metin ?? '').slice(0, 20000);
  if (!baslik || !o.kategori || !/ \/ .* \/ /.test(o.adres)) throw new Error(`${o.no}: ilan bilgisi eksik`);
  const sozluk = s => s && typeof s === 'object' && !Array.isArray(s) ? s : {}, bos = Array.isArray(o.bos) ? o.bos : [], okunan = { ...sozluk(o.onizleme), ...o.alanlar };
  for (const b of bos) if (!(b in o.alanlar)) delete okunan[b]; // düzenleme sayfasında boş bırakılmış
  const isaretli = Array.isArray(o.ozellikler) && o.ozellikler.slice(0, 300);
  const { fiyat: _, ...a } = alanlar({ 'Başlık': baslik, Kategoriler: o.kategori, Adres: o.adres, Fiyat: o.fiyat, 'Özellikler': { ...Object.fromEntries((isaretli || []).map(x => [String(x), 'Evet'])), ...okunan } });
  const yeniKaynak = { no: o.no, baslik, metin: ozet(metin), a };
  let l = numaradan(v, o.no) || geriAl(v, o.no, notlar) || basliktan(v, baslik, fiyat) || await fotodan(v, o, arac);

  if (!l) {
    if (!o.fotolar.length) throw new Error(`${o.no}: fotoğrafı yok, eklenmedi`);
    const id = String(Math.max(v.sayac.son, ...v.ilanlar.map(x => +x.id)) + 1);
    l = { id, kaynak: { site: 'sahibinden', no: o.no }, sira: Math.max(0, ...v.ilanlar.map(x => x.sira || 0)) + 1, guncel: bugun(), ...a, fiyat };
    l.baslik = basliklar({ baslik }, l);
    yeniKaynak.foto = await fotolar(v, o, null, arac, notlar);
    l.foto = [...new Set(yeniKaynak.foto.map(x => x[1]))];
    const m = maddeler(metin);
    if (m.tr.length) l.aciklama = m;
    v.sayac.son = +id;
    v.ilanlar.push(l);
    v.kaynak[id] = yeniKaynak;
    if (!v.yerler[l.mahalle]) notlar.push(`${l.mahalle}: haritada yeri yok`);
    if (cevirisiz(l).length) notlar.push(`${id}: çevirisi yok: ${cevirisiz(l).join(', ')}`);
    notlar.push(`${id} eklendi: ${l.baslik.tr}`);
    return;
  }

  const k = v.kaynak[l.id] ||= {}, degisen = [], onceki = k.onceki ?? l.fiyat;
  if (!isaretli && k.a?.ozellikler) a.ozellikler = k.a.ozellikler; // önizleme görülmediyse özellikler bilinmiyor demektir
  // Sayfada hiç bulunamayan alan silinmez, sitedeki değeri kalır
  if (k.a && a.tur === k.a.tur) for (const [alan, adlar] of Object.entries(ETIKET)) if (k.a[alan] !== undefined && a[alan] === undefined && !adlar.some(e => e in okunan || bos.includes(e))) {
    if (alan === 'kredi' && a.durum !== 'satilik') continue;
    a[alan] = k.a[alan];
    notlar.push(`${l.id}: ${adlar[0]} sayfada bulunamadı, eski değeri kaldı`);
  }
  degisen.push(...farklar(l, k, { fiyat, baslik, metin, a }));
  if (o.fotolar.length) {
    yeniKaynak.foto = await fotolar(v, o, l, arac, notlar);
    const f = sirala(l.foto, k.foto, yeniKaynak.foto);
    if (!ayni(f, l.foto)) { l.foto = f; degisen.push('fotoğraflar'); }
  }
  bagla(v, l, o.no);
  Object.assign(k, yeniKaynak);
  if (o.incelemede === true && onceki !== fiyat) k.onceki = onceki; else delete k.onceki;
  if (degisen.length) { l.guncel = bugun(); notlar.push(`${l.id} güncellendi: ${degisen.join(', ')}`); }
}

// v yalnız iş hatasız biterse değişir. Döner: { degisti, notlar }
export async function uygula(v, o, arac) {
  const y = structuredClone(v), notlar = [];
  if (o?.tur === 'liste') liste(y, o, notlar);
  else if (o?.tur === 'kayit') await kayit(y, o, arac, notlar);
  else if (o?.tur === 'kalkti' && NO.test(o.no)) kaldir(y, o.no, notlar);
  else throw new Error('Bilinmeyen istek.');
  const sinir = new Date(Date.now() - fark * 864e5).toISOString().slice(0, 10);
  for (const a of y.arsiv) if (a.gun < sinir) delete y.kaynak[a.l.id];
  y.arsiv = y.arsiv.filter(a => a.gun >= sinir);
  const degisti = !ayni(v, y);
  if (degisti) Object.assign(v, y);
  return { degisti, notlar };
}
