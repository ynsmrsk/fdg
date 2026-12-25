// Sahibinden'in "Tüm ilanlar" dosyasını siteye aktarır: node scripts/sahibinden.mjs <klasör> [başlıklar.json]
// Yeni ilanı ekler, var olanın fiyatını ve fotoğraflarını yeniler, dosyada artık olmayanı yalnız bildirir. Yayınlamaz.
import { readFile, writeFile, readdir, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { basliklar, cevirisiz, duz } from './cevir.mjs';
import { OZ } from './ozellikler.mjs';
import { fotoEkle, kapakYaz, temizle } from './foto.mjs';

const [klasor, baslikYolu] = process.argv.slice(2);
if (!klasor) throw new Error('Klasör verilmedi.');
const veri = ad => new URL(`../src/data/${ad}`, import.meta.url);
const oku = async ad => JSON.parse(await readFile(veri(ad), 'utf8'));
const yaz = async (ad, v, bosluk = 2) => { await writeFile(veri(ad + '.yeni'), JSON.stringify(v, null, bosluk) + '\n'); await rename(veri(ad + '.yeni'), veri(ad)); };
const sayi = s => Number(String(s ?? '').replace(/\D/g, '')) || undefined;

const dosyalar = await readdir(klasor, { recursive: true });
const liste = JSON.parse(await readFile(join(klasor, dosyalar.find(f => /ilanBilgileri.*\.json$/.test(f))), 'utf8'))['İlan Listesi'];
const yol = Object.fromEntries(dosyalar.filter(f => /\.jpe?g$/i.test(f)).map(f => [f.split('/').at(-1), join(klasor, f)]));
const baslik = baslikYolu ? JSON.parse(await readFile(baslikYolu, 'utf8')) : {};
const [ilanlar, yerler, bilgi, sayac] = await Promise.all(['ilanlar.json', 'mahalle.json', 'foto.json', 'sayac.json'].map(oku));

const TUR = { Arsa: 'Arsa', Daire: 'Daire', Villa: 'Villa', 'Müstakil Ev': 'Villa' };
const YAPI = {
  isitma: 'Isıtma', mutfak: 'Mutfak', balkon: 'Balkon', asansor: 'Asansör', otopark: 'Otopark', kullanim: 'Kullanım Durumu', site: 'Site İçerisinde', tapu: 'Tapu Durumu'
};

function cevir(x) {
  const o = x['Özellikler'] || {}, k = x.Kategoriler.split(', '), [il, ilce, mah] = x.Adres.split(' / ');
  const tur = k[1] === 'İş Yeri' ? 'İşyeri' : TUR[k[3] || k[1]];
  if (!tur) throw new Error(`Tür tanınmadı: ${x.Kategoriler}`);
  const l = { durum: k.includes('Kiralık') ? 'kiralik' : 'satilik', tur, fiyat: sayi(x.Fiyat), il, ilce, mahalle: mah.replace(/ (Mh|Mah|Bld)\.$/, '') };
  if (!l.fiyat) throw new Error(`Fiyat yok: ${x['Başlık']}`);
  if (o['Oda Sayısı']) l.oda = o['Oda Sayısı'];
  l.brut = sayi(o['m² (Brüt)'] || o['m²']);
  if (sayi(o['m² (Net)'])) l.net = sayi(o['m² (Net)']);
  if (o['Bulunduğu Kat']) l.kat = duz(o['Bulunduğu Kat']);
  if (sayi(o['Kat Sayısı'])) l.katSayisi = sayi(o['Kat Sayısı']);
  if (o['Bina Yaşı']) l.binaYasi = duz(o['Bina Yaşı'].replace(' arası', ''));
  for (const [ad, alan] of Object.entries(YAPI)) if (o[alan] && !(tur === 'İşyeri' && ad === 'mutfak')) l[ad] = duz(o[alan]);
  if (sayi(o['Banyo Sayısı'])) l.banyo = sayi(o['Banyo Sayısı']);
  if (o['Eşyalı']) l.esya = String(o['Eşyalı']) === 'true' ? 'Eşyalı' : 'Eşyasız';
  if (sayi(o['Aidat (TL)'])) l.aidat = sayi(o['Aidat (TL)']);
  if (sayi(o['Depozito (TL)'])) l.depozito = sayi(o['Depozito (TL)']);
  const kredi = (o['Krediye Uygunluk'] || o['Krediye Uygun'] || '').trim();
  if (l.durum === 'satilik' && /^(Evet|Hayır)$/.test(kredi)) l.kredi = kredi;
  if (tur === 'Arsa') l.imar = { Tarla: 'Tarla', Konut: 'Konut', 'Bağ & Bahçe': 'Bağ ve bahçe', 'Ticari + Konut': 'Konut ve ticari' }[o['İmar Durumu']] || 'Diğer';
  const grup = { tr: {}, en: {}, ar: {} };
  for (const [ad, satirlar] of OZ) {
    // Uzun listeler okunmaz; önemliler öndedir, sekizden sonrası yazılmaz
    const var_ = satirlar.filter(([alan, , , , kosul]) => alan.split('|').some(a => String(o[a] ?? '').trim() === 'Evet') && (!kosul || kosul(l, o))).slice(0, 8);
    if (!var_.length) continue;
    const buyuk = (s, dil) => s[0].toLocaleUpperCase(dil) + s.slice(1);
    grup.tr[ad[0]] = var_.map(s => s[1]).join(', ');
    grup.en[ad[1]] = buyuk(var_.map(s => s[2]).join(', '), 'en');
    grup.ar[ad[2]] = var_.map(s => s[3]).join('، ');
  }
  if (Object.keys(grup.tr).length) l.ozellikler = grup;
  return l;
}

const say = { yeni: 0, guncel: 0, foto: 0 }, notlar = [], gorulen = new Set();
let yeniSira = Math.max(0, ...ilanlar.map(l => l.sira || 0)) + liste.length;
const ekle = [];
for (const x of liste) { // dosyada en yeni ilan en üsttedir
  const no = x['İlan no'], l = cevir(x), eski = ilanlar.find(y => y.disa === no), adlar = x['Aktif Görsel Listesi'] || [];
  if (!adlar.length) { notlar.push(`Fotoğrafı yok, atlandı: ${x['Başlık']}`); continue; }
  const foto = [];
  for (const ad of adlar) {
    if (!yol[ad]) throw new Error(`Fotoğraf dosyası eksik: ${ad}`);
    const [k, b] = await fotoEkle(await readFile(yol[ad]), bilgi);
    if (foto.includes(k)) continue; // aynı fotoğraf iki kez yüklenmiş
    bilgi[k] = b; foto.push(k); say.foto++;
  }
  gorulen.add(no);
  const sira = yeniSira--;
  const gun = new Date().toISOString().slice(0, 10);
  if (eski) {
    if (l.fiyat !== eski.fiyat || foto.length !== eski.foto.length || foto.some(k => !eski.foto.includes(k))) eski.guncel = gun;
    // Dosyadaki fotoğraf sırası karışıktır; sitede elle seçilen sıra korunur, yeni fotoğraf sona eklenir
    foto.sort((a, b) => (eski.foto.indexOf(a) + 1 || 1e3) - (eski.foto.indexOf(b) + 1 || 1e3));
    if (l.fiyat < eski.fiyat) eski.eskiFiyat = eski.fiyat; else if (l.fiyat > eski.fiyat) delete eski.eskiFiyat;
    Object.assign(eski, { fiyat: l.fiyat, oda: l.oda ?? eski.oda, foto, sira });
    delete eski.ornek;
    for (const [k, v] of Object.entries(l)) eski[k] ??= v;
    say.guncel++;
  } else {
    // İğne mahallenin yaklaşık yerinde durur (yaklaşık 1 km), ilanın tam yeri siteye yazılmaz
    const yer = x.Konum?.split(',').map(Number);
    if (yer?.every(Number.isFinite)) yerler[l.mahalle] ??= yer.map(s => Math.round(s * 100) / 100);
    ekle.push({ id: '', kaynak: { site: 'sahibinden', no }, disa: no, sira, guncel: gun, ...l, baslik: baslik[no] || basliklar({ baslik: x['Başlık'] }, l), foto });
    say.yeni++;
  }
}
// Numaralar kalıcıdır: en eski ilan en küçük numarayı alır
let son = Math.max(sayac.son, ...ilanlar.map(l => +l.id));
for (const l of ekle.reverse()) l.id = String(++son);
ilanlar.push(...ekle);
for (const l of ilanlar) if (l.disa && !gorulen.has(l.disa)) notlar.push(`${l.id} artık Sahibinden dosyasında yok: ${l.baslik.tr}`);
for (const l of ilanlar) await kapakYaz(l.foto[0]);
for (const l of ekle) notlar.push(`${l.id}: kısa açıklaması yok (ilanlar.json, aciklama)`);
for (const l of ekle) if (cevirisiz(l).length) notlar.push(`${l.id}: çevirisi yok: ${cevirisiz(l).join(', ')}`);
const kullanilan = new Set(ilanlar.flatMap(l => l.foto));
for (const k of Object.keys(bilgi)) if (!kullanilan.has(k)) delete bilgi[k];
await yaz('foto.json', bilgi, 0);
await yaz('mahalle.json', yerler);
await yaz('sayac.json', { son });
await yaz('ilanlar.json', ilanlar);
await temizle(kullanilan, new Set(ilanlar.map(l => l.foto[0])));
console.log(say, ...notlar.map(n => '\n' + n));
