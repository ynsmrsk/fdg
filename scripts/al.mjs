// Eklentiyi bu bilgisayarda denemek için alıcı: npm run al. Gelen olayı site verisine uygular, yayınlamaz.
// Yalnız bu bilgisayardan ve yalnız bir Chrome eklentisinden istek kabul eder.
import http from 'node:http';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { uygula } from './esitle.mjs';
import { dosya, indir, veriOku, veriYaz } from './veri.mjs';

const PORT = +process.env.FDG_PORT || 4480, gelen = id => dosya(`.gelen/${id}.jpg`);
async function govde(req, sinir) {
  const p = []; let n = 0;
  for await (const c of req) { if ((n += c.length) > sinir) throw new Error('Gönderilen veri çok büyük.'); p.push(c); }
  return Buffer.concat(p);
}
const ID = /^[0-9a-f]{24}$/;
let sira = Promise.resolve(); // iki olay aynı dosyayı birden yazmasın

http.createServer(async (req, res) => {
  const bitir = (kod, veri) => { res.writeHead(kod, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(veri)); };
  if (req.method === 'GET' && req.url === '/site.json') { const v = await veriOku(); return bitir(200, globalThis.FDGD.gorunum(v.ilanlar, v.kaynak)); } // sitedeki site.json yerine
  // Web siteleri bu başlığı gönderemez ve taklit edemez; yanıta CORS izni de konmaz
  const eklenti = req.headers['x-fdg'] === '1' && req.headers.host === `127.0.0.1:${PORT}` && (!req.headers.origin || req.headers.origin.startsWith('chrome-extension://'));
  if (!eklenti || req.method !== 'POST') return bitir(403, { hata: 'İzin yok.' });
  try {
    const f = req.url.match(/^\/foto\/([0-9a-f]{24})$/);
    if (f) {
      const b = await govde(req, 6e6);
      if (b.length < 100 || b.readUIntBE(0, 3) !== 0xffd8ff) throw new Error('Fotoğraf dosyası geçersiz.');
      await mkdir(dosya('.gelen/'), { recursive: true });
      await writeFile(gelen(f[1]), b);
      return bitir(200, {});
    }
    if (req.url === '/sonuc') return bitir(200, { bekleyen: [], atlanan: [] }); // burada sonuç hemen döner
    if (req.url !== '/olay') return bitir(404, { hata: 'Bulunamadı.' });
    const o = JSON.parse(await govde(req, 19e5)), dosyalar = (Array.isArray(o.dosyalar) ? o.dosyalar : []).filter(id => ID.test(id)).slice(0, 5000);
    const is = sira.then(async () => {
      const v = await veriOku(), s = await uygula(v, { ...o, dosyalar }, { indir, dosya: id => readFile(gelen(id)) });
      if (s.degisti) await veriYaz(v);
      for (const id of dosyalar) await rm(gelen(id), { force: true });
      return s;
    });
    sira = is.catch(() => {});
    const s = await is;
    console.log(new Date().toLocaleTimeString('tr'), o.tur, s.degisti ? 'uygulandı' : 'değişiklik yok', ...s.notlar.map(n => '\n  ' + n));
    bitir(200, s);
  } catch (e) { console.log('hata:', e.message); bitir(e.gecici ? 503 : 400, { hata: e.message }); }
}).listen(PORT, '127.0.0.1', () => console.log(`Eklenti bekleniyor (127.0.0.1:${PORT}). Kapatmak için Ctrl+C.`));
