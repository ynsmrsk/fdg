// Sahibinden'in "Tüm ilanlar" dosyasını siteye aktarır: node scripts/sahibinden.mjs <klasör> [başlıklar.json]
// Yeni ilanı ekler, var olanın değişen bilgilerini ve fotoğraflarını yeniler, dosyada artık olmayanı yalnız bildirir. Yayınlamaz.
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { basliklar, cevirisiz } from './cevir.mjs';
import { alanlar } from './alan.mjs';
import { duzMetin, maddeler, ozet } from './aciklama.mjs';
import { basliktan, bugun, farklar } from './esitle.mjs';
import { benzer, fotoEkle, iz, siteFoto } from './foto.mjs';
import { veriOku, veriYaz } from './veri.mjs';

const [klasor, baslikYolu] = process.argv.slice(2);
if (!klasor) throw new Error('Klasör verilmedi.');
const dosyalar = await readdir(klasor, { recursive: true });
const liste = JSON.parse(await readFile(join(klasor, dosyalar.find(f => /ilanBilgileri.*\.json$/.test(f))), 'utf8'))['İlan Listesi'];
const yol = Object.fromEntries(dosyalar.filter(f => /\.jpe?g$/i.test(f)).map(f => [f.split('/').at(-1), join(klasor, f)]));
const elleBaslik = baslikYolu ? JSON.parse(await readFile(baslikYolu, 'utf8')) : {};
const v = await veriOku(), { ilanlar, kaynak, bilgi } = v;

const say = { yeni: 0, guncel: 0, foto: 0 }, notlar = [], gorulen = new Set(), ekle = [];
let yeniSira = Math.max(0, ...ilanlar.map(l => l.sira || 0)) + liste.length;
for (const x of liste) { // dosyada en yeni ilan en üsttedir
  const no = x['İlan no'], { fiyat, ...a } = alanlar(x), baslik = x['Başlık'].trim(), metin = duzMetin(x['Açıklama'] || ''), adlar = x['Aktif Görsel Listesi'] || [];
  const aday = ilanlar.find(y => y.disa === no) || basliktan(v, baslik, fiyat, l => !l.disa), foto = [];
  if (!adlar.length) { notlar.push(`Fotoğrafı yok, atlandı: ${baslik}`); continue; }
  for (const ad of adlar) {
    if (!yol[ad]) throw new Error(`Fotoğraf dosyası eksik: ${ad}`);
    const [k, b] = await fotoEkle(await readFile(yol[ad]), bilgi);
    if (foto.includes(k)) continue; // aynı fotoğraf iki kez yüklenmiş
    bilgi[k] = b; foto.push(k); say.foto++;
  }
  // İğne mahallenin yaklaşık yerinde durur (yaklaşık 1 km), ilanın tam yeri siteye yazılmaz
  const yer = x.Konum?.split(',').map(Number);
  if (yer?.every(Number.isFinite)) v.yerler[a.mahalle] ??= yer.map(s => Math.round(s * 100) / 100);
  gorulen.add(no);
  const sira = yeniSira--, yeniKaynak = { baslik, metin: ozet(metin), a };
  if (!aday) {
    const m = maddeler(metin);
    ekle.push([{ id: '', kaynak: { site: 'sahibinden', no }, disa: no, sira, guncel: bugun(), ...a, fiyat, baslik: elleBaslik[no] || basliklar({ baslik }, a), foto, ...m.tr.length && { aciklama: m } }, yeniKaynak]);
    say.yeni++;
    continue;
  }
  const l = aday, k = kaynak[l.id] ||= {}, degisen = farklar(l, k, { fiyat, baslik, metin, a });
  // Dosyadaki fotoğraf sırası karışıktır; sitedeki sıra korunur, yeni fotoğraf sona eklenir.
  // Eklentiden gelen küçültülmüş ya da damgalı kopyanın yerine dosyadaki aslı geçer.
  const yerine = new Map(), bos = l.foto.filter(f => !foto.includes(f)), izler = await Promise.all(bos.map(async f => iz(await siteFoto(f))));
  if (bos.length) for (const f of foto.filter(f => !l.foto.includes(f))) {
    const z = await iz(await siteFoto(f)), n = izler.map((b, i) => [yerine.has(bos[i]) ? 0 : benzer(z, b), i]).sort((p, q) => q[0] - p[0])[0];
    if (n[0] > .9) yerine.set(bos[n[1]], f);
  }
  const eski = l.foto.map(f => yerine.get(f) || f), konum = f => eski.indexOf(f) + 1 || 1e3;
  foto.sort((p, q) => konum(p) - konum(q));
  if (foto.length !== l.foto.length || foto.some(f => !eski.includes(f))) degisen.push('fotoğraflar');
  Object.assign(l, { disa: no, sira, foto });
  Object.assign(k, yeniKaynak, k.foto && { foto: k.foto.map(([kod, f]) => [kod, yerine.get(f) || f]) });
  if (degisen.length) { l.guncel = bugun(); notlar.push(`${l.id} güncellendi: ${degisen.join(', ')}`); }
  say.guncel++;
}
// Numaralar kalıcıdır: en eski ilan en küçük numarayı alır
let son = Math.max(v.sayac.son, ...ilanlar.map(l => +l.id));
for (const [l, k] of ekle.reverse()) {
  l.id = String(++son);
  kaynak[l.id] = k;
  ilanlar.push(l);
  notlar.push(`${l.id} eklendi: ${l.baslik.tr}`);
  if (cevirisiz(l).length) notlar.push(`${l.id}: çevirisi yok: ${cevirisiz(l).join(', ')}`);
}
v.sayac = { son };
for (const l of ilanlar) if (l.disa && !gorulen.has(l.disa)) notlar.push(`${l.id} artık Sahibinden dosyasında yok: ${l.baslik.tr}`);
await veriYaz(v);
console.log(say, ...notlar.map(n => '\n' + n));
