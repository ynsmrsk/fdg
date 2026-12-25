// Eklentinin gönderdiklerini siteye yazar: npm run al
// Yalnız bu bilgisayardan ve yalnız bir Chrome eklentisinden istek kabul eder. Yayınlamaz.
import http from 'node:http';
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { cevir, cevirisiz } from './cevir.mjs';
import { fotoEkle, kapakYaz } from './foto.mjs';

const KOK = process.env.FDG_VERI ? new URL(`file://${process.env.FDG_VERI}/`) : new URL('../src/data/', import.meta.url);
const PORT = 4480, dosya = ad => new URL(ad, KOK);
const oku = async ad => JSON.parse(await readFile(dosya(ad), 'utf8'));
async function yaz(ad, veri, bosluk = 2) { // yarım kalan yazma eski dosyayı bozmasın
  await writeFile(dosya(ad + '.yeni'), JSON.stringify(veri, null, bosluk) + '\n');
  await rename(dosya(ad + '.yeni'), dosya(ad));
}

async function govde(req, sinir) {
  const p = []; let n = 0;
  for await (const c of req) { if ((n += c.length) > sinir) throw new Error('Gönderilen veri çok büyük.'); p.push(c); }
  return Buffer.concat(p);
}

const uzak = ([a, b], [c, d]) => Math.hypot((a - c) * 111, (b - d) * 84); // km, bu enlemde

async function uygula({ fiyat = [], yeni = [], foto = [], kalkan = [] }) {
  const ilanlar = await oku('ilanlar.json'), yerler = await oku('mahalle.json'), bilgi = await oku('foto.json'), notlar = [];
  const bul = no => ilanlar.find(l => l.kaynak.site === 'emlakjet' && l.kaynak.no === no);
  const say = { fiyat: 0, yeni: 0, foto: 0, kalkan: 0 };
  const fotolar = async (no, n) => {
    if (!Number.isInteger(n) || n < 1 || n > 60) throw new Error(`${no}: fotoğraf yok`);
    for (let i = 1; i <= n; i++) if (!geldi.has(`${no}-${i}`)) throw new Error(`${no}: ${i}. fotoğraf eksik`);
    const adlar = [];
    for (let i = 1; i <= n; i++) {
      const [ad, b] = await fotoEkle(await readFile(dosya(`.gelen/${no}-${i}.jpg`)), bilgi);
      bilgi[ad] = b;
      if (!adlar.includes(ad)) adlar.push(ad);
    }
    return adlar;
  };

  for (const { no, fiyat: f } of fiyat) {
    const l = bul(no);
    if (!l || !Number.isSafeInteger(f) || f <= 0) throw new Error(`${no}: fiyat uygulanamadı`);
    if (f < l.fiyat) l.eskiFiyat = l.fiyat; else delete l.eskiFiyat;
    l.fiyat = f; l.guncel = new Date().toISOString().slice(0, 10); say.fiyat++;
  }
  for (const { no, n } of foto) {
    const l = bul(no);
    if (!l) throw new Error(`${no}: ilan bulunamadı`);
    l.foto = await fotolar(no, n); delete l.ornek; say.foto++;
  }
  // Numaralar kalıcıdır; kaldırılan ilanın numarası yeniden verilmez
  let son = Math.max((await oku('sayac.json')).son, ...ilanlar.map(l => +l.id));
  for (const x of yeni) {
    if (bul(x.no)) continue;
    const l = cevir(x, String(++son));
    l.foto = await fotolar(x.no, x.n);
    l.sira = Math.max(0, ...ilanlar.map(y => y.sira || 0)) + 1;
    // İğne mahallenin yaklaşık yerinde durur, ilanın tam yeri siteye yazılmaz
    const yer = x.yer?.every(Number.isFinite) && x.yer[0] > 35 && x.yer[0] < 43 && x.yer[1] > 25 && x.yer[1] < 45 && x.yer.map(s => Math.round(s * 100) / 100);
    if (yer) {
      if (yerler[l.mahalle] && uzak(yerler[l.mahalle], yer) > 15) l.mahalle += ` (${l.ilce})`; // başka ilçede aynı adlı mahalle
      yerler[l.mahalle] ??= yer;
    }
    const c = cevirisiz(l);
    if (c.length) notlar.push(`${l.id}: çevirisi yok: ${c.join(', ')}`);
    ilanlar.push(l); say.yeni++;
  }
  for (const no of kalkan) {
    const i = ilanlar.indexOf(bul(no));
    if (i >= 0) { ilanlar.splice(i, 1); say.kalkan++; }
  }
  if (!ilanlar.length) throw new Error('Site boş kalacaktı, hiçbir şey değiştirilmedi.');

  for (const l of ilanlar) await kapakYaz(l.foto[0]);
  await yaz('foto.json', bilgi, 0);
  await yaz('mahalle.json', yerler);
  await yaz('sayac.json', { son });
  await yaz('ilanlar.json', ilanlar);
  geldi.clear();
  return { say, notlar };
}

const geldi = new Set();
let sira = Promise.resolve(); // iki istek aynı dosyayı birden yazmasın

http.createServer(async (req, res) => {
  const bitir = (kod, veri) => { res.writeHead(kod, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(veri)); };
  // Web siteleri bu başlığı gönderemez ve taklit edemez; yanıta CORS izni de konmaz
  const eklenti = req.headers['x-fdg'] === '1' && /^(127\.0\.0\.1|localhost):4480$/.test(req.headers.host)
    && (!req.headers.origin || req.headers.origin.startsWith('chrome-extension://'));
  if (!eklenti) return bitir(403, { hata: 'İzin yok.' });
  try {
    const f = req.url.match(/^\/foto\/(\d{6,12})\/([1-9]|[1-5]\d|60)$/);
    if (req.method === 'GET' && req.url === '/ilanlar') {
      return bitir(200, (await oku('ilanlar.json')).map(l => ({ id: l.id, ...l.kaynak, fiyat: l.fiyat, baslik: l.baslik.tr, ornek: !!l.ornek })));
    }
    if (req.method === 'POST' && f) {
      const b = await govde(req, 6e6);
      if (b.readUIntBE(0, 3) !== 0xffd8ff) throw new Error('Fotoğraf dosyası geçersiz.');
      await mkdir(dosya('.gelen/'), { recursive: true });
      await writeFile(dosya(`.gelen/${f[1]}-${f[2]}.jpg`), b);
      geldi.add(`${f[1]}-${f[2]}`);
      return bitir(200, {});
    }
    if (req.method === 'POST' && req.url === '/uygula') {
      const istek = JSON.parse(await govde(req, 5e6));
      const is = sira.then(() => uygula(istek));
      sira = is.catch(() => {});
      const s = await is;
      console.log(new Date().toLocaleTimeString('tr'), JSON.stringify(s.say), ...s.notlar.map(n => '\n  ' + n));
      return bitir(200, s);
    }
    bitir(404, { hata: 'Bulunamadı.' });
  } catch (e) { bitir(400, { hata: e.message }); }
}).listen(PORT, '127.0.0.1', () => console.log(`Eklenti bekleniyor (127.0.0.1:${PORT}). Kapatmak için Ctrl+C.`));
