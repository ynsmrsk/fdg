// Eklentinin Sahibinden'de gördüğü değişiklikleri site verisine uygular. Gelen her değer burada denetlenir.
//   liste:  açılan ilan listesindeki satırlar (fiyat, bağlantı; "Yayında Değil" sekmesindekiler siteden kalkar)
//   kayit:  yayına alınan ya da düzenlenen ilanın bütün bilgileri
//   kalkti: "İlanı Yayından Kaldır" ile kaldırılan ilan
//   dosya:  "Tüm ilanlar" dosyası; dosyada olmayanlardan yalnız kullanıcının onayladıkları kalkar
//   sure:   yayın süresi dolan ilanlar (eklentiden gelmez, scripts/yayinla.mjs ekler)
// Listede görünmemek kaldırılma sayılmaz: Sahibinden her seferinde ilanların bir kısmını gösterir.
import '../eklenti/dosya.js';
import { alanlar, ETIKET, ret, sayi } from './alan.mjs';
import { basliklar, cevirisiz } from './cevir.mjs';
import { maddeler, ozet } from './aciklama.mjs';
import { benzer, fotoEkle, iz, siteFoto } from './foto.mjs';

const { FDGD } = globalThis, { ad } = FDGD;
export const bugun = () => FDGD.gun(Date.now());
const NO = /^\d{9,11}$/, FOTO = /^https:\/\/(i\d+\.shbdn\.com|image\d+\.sahibinden\.com)\/photos\/\d\d\/\d\d\/\d\d\/(?:[a-z\d]+_)?(\d{9,11}[a-z\d]{2,4})\.(jpg|avif)$/;
const BITIS = /^20\d\d-\d\d-\d\dT\d\d:\d\d$/;
export const ayni = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const OLMADI = 'Site bu değişikliği işleyemedi.', COK_KALKAN = 'Çok sayıda ilan birden kalkmış görünüyor, hiçbiri siteden kaldırılmadı. Kalktılarsa yeni ilan dosyasını yükleyin.';
const temiz = s => String(s ?? '').replace(/[<>]/g, '').slice(0, 140);
export const fotoYolu = (url, boy) => url.replace(/\/(?:[a-z\d]+_)?([^/_]+)\.\w+$/, `/${boy}$1.jpg`);
const fark = Number(process.env.FDG_ARSIV_GUN || 120);

function fiyatYaz(l, fiyat) {
  if (fiyat < l.fiyat) l.eskiFiyat = l.fiyat; else delete l.eskiFiyat;
  l.fiyat = fiyat;
}

export function numaradan(v, no) { return v.ilanlar.find(l => v.kaynak[l.id]?.no === no); }

// Numarası bilinmeyen ilan başlığı ve fiyatıyla tanınır. Aynı başlık başka ilanda da kullanılıyor, tek başına yetmez
export function basliktan(v, baslik, fiyat) {
  const b = v.ilanlar.filter(l => !v.kaynak[l.id]?.no && ad(v.kaynak[l.id]?.baslik) === ad(baslik) && l.fiyat === fiyat);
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
  if (['il', 'ilce', 'mahalle'].some(x => degisen.includes(x))) delete l.konum; // başka mahallenin noktası kalmasın; yenisi sonraki dosyayla gelir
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
  if (link && new RegExp(`^https://www\\.sahibinden\\.com/ilan/[\\w%.-]+-${no}/detay/?$`).test(link)) l.sahibinden = link;
}

function kaldir(v, no, notlar, an) {
  const l = numaradan(v, no);
  if (l) cikar(v, l, notlar, an);
}

function cikar(v, l, notlar, an = Date.now()) {
  const no = v.kaynak[l.id]?.no || '';
  if (v.ilanlar.length < 2) throw new Error('Site boş kalacaktı, hiçbir şey değiştirilmedi.');
  v.ilanlar.splice(v.ilanlar.indexOf(l), 1);
  v.arsiv = [...v.arsiv.filter(a => !no || a.no !== no), { no, gun: bugun(), zaman: an, l }];
  if (v.kaynak[l.id]) { delete v.kaynak[l.id].bitis; delete v.kaynak[l.id].onceki; }
  notlar.push(`${l.id} kalktı: ${l.baslik.tr}`);
}

// Kalkan ilan sitede görünmez ama bilgileri ve fotoğrafları bir süre durur: yeniden yayınlanınca aynı adresle kendiliğinden döner
// an: ilanın yayında görüldüğü an; ondan sonra kaldırılmışsa dönmez
function geriAl(v, no, notlar, an, bul = x => x.no === no) {
  const a = v.arsiv.find(bul);
  if (!a || a.zaman > an || !a.l.foto.every(f => v.bilgi[f])) return;
  v.arsiv = v.arsiv.filter(x => x !== a);
  v.ilanlar.push(a.l);
  notlar.push(`${a.l.id} yeniden yayında: ${a.l.baslik.tr}`);
  return a.l;
}

// Numarası bilinmeden kalkmış ilan başlığı ve fiyatıyla bulunur; aynısından iki tane varsa hiçbiri
function adsizi(v, baslik, fiyat) {
  const b = v.arsiv.filter(a => !a.no && v.kaynak[a.l.id]?.baslik && ad(v.kaynak[a.l.id].baslik) === ad(baslik) && a.l.fiyat === fiyat);
  return x => b.length === 1 && x === b[0];
}

function liste(v, o, notlar, atlanan, an) {
  if (!Array.isArray(o.ilanlar) || o.ilanlar.length > 200) throw new Error('Liste geçersiz.');
  const satir = o.ilanlar.filter(x => NO.test(x?.no));
  if (o.sekme === 'degil') {
    const n = satir.filter(x => { const l = numaradan(v, x.no); return l && !(v.kaynak[l.id].zaman > an); });
    // Bir sayfada bu kadar ilanın birden kalkması olağan değildir; sayfa yanlış okunmuş olabilir
    if (n.length > 8) { notlar.push(`${n.length} ilan birden kalkmış görünüyor, dokunulmadı.`); atlanan.push([FDGD.adi(o), COK_KALKAN]); return; }
    for (const x of n) kaldir(v, x.no, notlar, an);
    return;
  }
  if (o.sekme !== 'yayinda') return;
  for (const x of satir) {
    if (!Number.isSafeInteger(x.fiyat) || x.fiyat <= 0) continue;
    const l = numaradan(v, x.no) || geriAl(v, x.no, notlar, an) || basliktan(v, x.baslik, x.fiyat) || geriAl(v, '', notlar, an, adsizi(v, x.baslik, x.fiyat));
    if (!l) { notlar.push(`Sitede yok, düzenleme sayfasından gelmesi bekleniyor: ${x.no} ${x.baslik}`); continue; }
    bagla(v, l, x.no, x.link);
    if (BITIS.test(x.bitis)) v.kaynak[l.id].bitis = x.bitis;
    const k = v.kaynak[l.id], baslik = temiz(x.baslik), once = JSON.stringify([l.fiyat, l.baslik]);
    if (k.zaman > an || FDGD.eskiHali(k, x.fiyat, baslik, an)) continue;
    if (l.fiyat !== x.fiyat) {
      notlar.push(`${l.id} fiyat: ${l.fiyat} → ${x.fiyat}`);
      const geri = k.onceki?.fiyat === x.fiyat && k.onceki.eskiFiyat; // düzenleme kabul edilmedi: indirim yazısı da eski hâline döner
      fiyatYaz(l, x.fiyat);
      if (k.onceki?.fiyat === x.fiyat) { if (geri) l.eskiFiyat = geri; else delete l.eskiFiyat; }
    }
    if (baslik && ad(k.baslik) !== ad(baslik)) { // telefondan değiştirilen başlık yalnız listede görülür
      if (k.baslik) { l.baslik = basliklar({ baslik }, l); notlar.push(`${l.id} başlık: ${l.baslik.tr}`); }
      k.baslik = baslik;
    }
    delete k.onceki;
    if (once !== JSON.stringify([l.fiyat, l.baslik])) { l.guncel = bugun(); k.zaman = an; }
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

async function kayit(v, o, arac, notlar, an) {
  if (!NO.test(o.no) || !o.alanlar || typeof o.alanlar !== 'object') throw new Error('İlan bilgisi eksik.');
  if (o.para !== 'TL') throw ret(`${o.no}: fiyat TL değil`, 'Fiyatı TL değil.');
  if (!Array.isArray(o.fotolar) || o.fotolar.length > 60 || !o.fotolar.every(u => FOTO.test(u))) throw new Error(`${o.no}: fotoğraf listesi geçersiz`);
  const fiyat = sayi(o.fiyat), baslik = temiz(o.baslik), metin = String(o.metin ?? '').slice(0, 20000);
  if (!baslik || !o.kategori || !/ \/ .* \/ /.test(o.adres)) throw new Error(`${o.no}: ilan bilgisi eksik`);
  const sozluk = s => s && typeof s === 'object' && !Array.isArray(s) ? s : {}, bos = Array.isArray(o.bos) ? o.bos : [], okunan = { ...sozluk(o.onizleme), ...o.alanlar };
  for (const b of bos) if (!(b in o.alanlar)) delete okunan[b]; // düzenleme sayfasında boş bırakılmış
  const isaretli = Array.isArray(o.ozellikler) && o.ozellikler.slice(0, 300);
  const { fiyat: _, ...a } = alanlar({ 'Başlık': baslik, Kategoriler: o.kategori, Adres: o.adres, Fiyat: o.fiyat, 'Özellikler': { ...Object.fromEntries((isaretli || []).map(x => [String(x), 'Evet'])), ...okunan } });
  const yeniKaynak = { no: o.no, baslik, metin: ozet(metin), a, zaman: an };
  let l = numaradan(v, o.no) || geriAl(v, o.no, notlar, an) || basliktan(v, baslik, fiyat) || geriAl(v, '', notlar, an, adsizi(v, baslik, fiyat)) || await fotodan(v, o, arac);

  if (!l) {
    if (!o.fotolar.length) throw ret(`${o.no}: fotoğrafı yok, eklenmedi`, 'Fotoğrafı yok.');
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

  const k = v.kaynak[l.id] ||= {}, degisen = [], onceki = k.onceki || { fiyat: l.fiyat, eskiFiyat: l.eskiFiyat, baslik: k.baslik || baslik };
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
  if (o.incelemede === true) k.onceki = { ...onceki, zaman: an }; else delete k.onceki;
  if (degisen.length) { l.guncel = bugun(); notlar.push(`${l.id} güncellendi: ${degisen.join(', ')}`); }
}

export const dolanlar = (v, simdi) => FDGD.dolanlar(FDGD.gorunum(v.ilanlar, v.kaynak), simdi).map(s => v.ilanlar.find(l => l.id === s.id));

// İlanın Sahibinden'deki haritada görünen yeri: [enlem, boylam]. Türkiye dışındaki ya da bozuk nokta alınmaz
const nokta = k => Array.isArray(k) && k.length === 2 && k.every(Number.isFinite) && k[0] > 35 && k[0] < 43 && k[1] > 25 && k[1] < 46 ? k.map(n => Math.round(n * 1e5) / 1e5) : undefined;

// Dosyadaki ilanlar: { disa, baslik, metin, kategori, adres, fiyat, konum, alanlar, foto: [özet] }
async function dosyadan(v, o, { dosya }, notlar, atlanan) {
  const metinMi = x => typeof x === 'string' && x, liste = o.ilanlar;
  if (!Array.isArray(liste) || !liste.length || liste.length > 500 || !Number.isSafeInteger(o.zaman)) throw new Error('İlan dosyası geçersiz.');
  if (!liste.every(x => /^[\w-]{1,64}$/.test(x?.disa) && [x.baslik, x.kategori, x.adres].every(metinMi) && Array.isArray(x.foto) && x.foto.length <= 100 && x.foto.every(f => /^[0-9a-f]{24}$/.test(f)))) throw new Error('Dosyadaki ilan bilgisi geçersiz.');
  const { esler, kalkan } = FDGD.esle(liste, FDGD.gorunum(v.ilanlar, v.kaynak), o.zaman);
  for (let i = liste.length - 1; i >= 0; i--) { // dosyada en yeni ilan en üsttedir; en eski yeni ilan küçük numarayı alır
    const x = liste[i], baslik = temiz(x.baslik), metin = String(x.metin ?? '').slice(0, 20000);
    let l = esler[i] && v.ilanlar.find(y => y.id === esler[i].id), a, fiyat;
    if (l && FDGD.sonra({ ...v.kaynak[l.id], guncel: l.guncel }, o.zaman)) continue; // dosyadan sonra düzenlenmiş
    if (l && FDGD.eskiHali(v.kaynak[l.id] || {}, sayi(x.fiyat), baslik, o.zaman)) continue; // düzenleme incelemede, dosyada eski hâli var
    if (!l && v.arsiv.some(y => y.l.disa === x.disa && FDGD.sonra({ zaman: y.zaman, guncel: y.gun }, o.zaman))) continue; // dosyadan sonra kaldırılmış
    try { ({ fiyat, ...a } = alanlar({ 'Başlık': baslik, Kategoriler: x.kategori, Adres: x.adres, Fiyat: x.fiyat, 'Özellikler': x.alanlar })); } catch (e) { notlar.push(`Atlandı: ${e.message}`); atlanan.push([baslik, e.neden || OLMADI]); continue; }
    const foto = []; let eksik = false;
    for (const id of x.foto) {
      let k = id.slice(0, 10);
      if (!v.bilgi[k]) {
        const b = await dosya(id).catch(() => null);
        if (!b) { eksik = true; continue; }
        const [yeni, bilgi] = await fotoEkle(b);
        v.bilgi[k = yeni] = bilgi;
      }
      if (!foto.includes(k)) foto.push(k); // aynı fotoğraf iki kez yüklenmiş olabilir
    }
    const konum = nokta(x.konum);
    l ||= geriAl(v, '', notlar, o.zaman, y => y.l.disa === x.disa) || geriAl(v, '', notlar, o.zaman, adsizi(v, baslik, fiyat));
    const yeniKaynak = { baslik, metin: ozet(metin), a, zaman: o.zaman };
    if (!l) {
      if (!foto.length) { notlar.push(`Fotoğrafı yok, atlandı: ${baslik}`); atlanan.push([baslik, 'Fotoğrafı yok.']); continue; }
      const id = String(Math.max(v.sayac.son, ...v.ilanlar.map(y => +y.id)) + 1), m = maddeler(metin);
      l = { id, kaynak: { site: 'sahibinden', no: x.disa }, disa: x.disa, sira: Math.max(0, ...v.ilanlar.map(y => y.sira || 0)) + 1, guncel: bugun(), ...a, fiyat, ...konum && { konum }, foto, ...m.tr.length && { aciklama: m } };
      l.baslik = basliklar({ baslik }, l);
      v.sayac.son = +id;
      v.ilanlar.push(l);
      v.kaynak[id] = yeniKaynak;
      notlar.push(`${id} eklendi: ${l.baslik.tr}`);
      if (cevirisiz(l).length) notlar.push(`${id}: çevirisi yok: ${cevirisiz(l).join(', ')}`);
      continue;
    }
    const k = v.kaynak[l.id] ||= {}, degisen = farklar(l, k, { fiyat, baslik, metin, a });
    if (konum && !ayni(konum, l.konum)) { l.konum = konum; degisen.push('konum'); }
    if (!eksik && foto.length) {
      // Dosyadaki fotoğraf sırası karışıktır; sitedeki sıra korunur, yeni fotoğraf sona eklenir.
      // Eklentiden gelen küçültülmüş ya da damgalı kopyanın yerine dosyadaki aslı geçer.
      const yerine = new Map(), bos = l.foto.filter(f => !foto.includes(f)), izler = await Promise.all(bos.map(async f => iz(await siteFoto(f))));
      if (bos.length) for (const f of foto.filter(f => !l.foto.includes(f))) {
        const z = await iz(await siteFoto(f)), n = izler.map((b, j) => [yerine.has(bos[j]) ? 0 : benzer(z, b), j]).sort((p, q) => q[0] - p[0])[0];
        if (n[0] > .9) yerine.set(bos[n[1]], f);
      }
      const eski = l.foto.map(f => yerine.get(f) || f), konum = f => eski.indexOf(f) + 1 || 1e3, sirali = foto.sort((p, q) => konum(p) - konum(q));
      if (!ayni(sirali, l.foto)) { l.foto = sirali; degisen.push('fotoğraflar'); }
      if (k.foto) k.foto = k.foto.map(([kd, f]) => [kd, yerine.get(f) || f]);
    }
    l.disa = x.disa;
    Object.assign(k, yeniKaynak);
    delete k.onceki;
    if (Date.parse(`${k.bitis}:00+03:00`) < o.zaman) delete k.bitis; // dosyada olduğuna göre uzatılmış
    if (degisen.length) { l.guncel = bugun(); notlar.push(`${l.id} güncellendi: ${degisen.join(', ')}`); }
  }
  const izinli = new Set(Array.isArray(o.kalksin) ? o.kalksin : []);
  for (const s of kalkan) if (izinli.has(s.id)) cikar(v, v.ilanlar.find(l => l.id === s.id), notlar, o.zaman); else notlar.push(`${s.id} dosyada yok: ${s.ad}`);
}

// v yalnız iş hatasız biterse değişir. Döner: { degisti, notlar, atlanan }; atlanan: siteye geçmeyenler, [ad, neden]
export async function uygula(v, o, arac) {
  const y = structuredClone(v), notlar = [], atlanan = [], an = Number.isSafeInteger(o?.zaman) ? Math.min(o.zaman, Date.now()) : Date.now(); // an: değişikliğin görüldüğü an
  if (o?.tur === 'liste') liste(y, o, notlar, atlanan, an);
  else if (o?.tur === 'kayit') await kayit(y, o, arac, notlar, an);
  else if (o?.tur === 'kalkti' && NO.test(o.no)) kaldir(y, o.no, notlar, an);
  else if (o?.tur === 'dosya') await dosyadan(y, o, arac, notlar, atlanan);
  else if (o?.tur === 'sure') for (const l of dolanlar(y)) cikar(y, l, notlar);
  else throw new Error('Bilinmeyen istek.');
  const sinir = new Date(Date.now() - fark * 864e5).toISOString().slice(0, 10);
  for (const a of y.arsiv) if (a.gun < sinir) delete y.kaynak[a.l.id];
  y.arsiv = y.arsiv.filter(a => a.gun >= sinir);
  const degisti = !ayni(v, y);
  if (degisti) Object.assign(v, y);
  return { degisti, notlar, atlanan };
}
