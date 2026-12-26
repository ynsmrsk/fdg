// Eklentinin gönderdiği değişiklikleri bekletir ve yayınlama işini başlatır (.github/workflows/yayinla.yml).
// Siteden ayrı çalışır: burada bir sorun çıkarsa site etkilenmez, eklenti sonra yeniden dener.
//   Eklenti (EKLENTI_ANAHTARI): POST /foto/<özet>, POST /olay, POST /sonuc, GET /durum
//   Yayınlama işi (IS_ANAHTARI): GET /is, GET /is/foto/<özet>, POST /is/bitti
import { DurableObject } from 'cloudflare:workers';
import '../eklenti/dosya.js';

const FOTO = /^[0-9a-f]{24}$/, KIMLIK = /^[0-9a-f-]{36}$/, TUR = ['liste', 'kayit', 'kalkti', 'dosya'];
const PARCA = 1e6, DK = 6e4, GUN = 864e5;
const yanit = (kod, veri = {}) => Response.json(veri, { status: kod, headers: { 'Cache-Control': 'no-store' } });

const ozet = s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
async function izin(istek, anahtar) {
  const [a, b] = await Promise.all([ozet(istek.headers.get('X-FDG') || ''), ozet(anahtar || '')]);
  return !!anahtar && crypto.subtle.timingSafeEqual(a, b);
}

// Sınırı aşan gövde belleğe alınmadan bırakılır
async function govde(istek, sinir) {
  const p = []; let n = 0;
  for await (const c of istek.body || []) { if ((n += c.byteLength) > sinir) return; p.push(c); }
  const b = new Uint8Array(n); let i = 0;
  for (const c of p) { b.set(c, i); i += c.byteLength; }
  return b;
}

export default {
  async fetch(istek, env) {
    const yol = new URL(istek.url).pathname, is = yol === '/is' || yol.startsWith('/is/');
    if (!await izin(istek, is ? env.IS_ANAHTARI : env.EKLENTI_ANAHTARI)) return yanit(403, { hata: 'İzin yok.' });
    const kutu = env.KUTU.get(env.KUTU.idFromName('site')), post = istek.method === 'POST', get = istek.method === 'GET';

    if (get && yol === '/durum') return yanit(200);
    if (get && yol === '/is') return yanit(200, { olaylar: await kutu.bekleyen() });
    if (get && yol.startsWith('/is/foto/')) {
      const b = await kutu.foto(yol.slice(9));
      return b ? new Response(b, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' } }) : yanit(404);
    }
    if (!post) return yanit(404);

    const b = await govde(istek, yol === '/olay' ? 19e5 : 6e6);
    if (!b) return yanit(400, { hata: 'Gönderilen veri çok büyük.' });
    if (yol.startsWith('/foto/') && FOTO.test(yol.slice(6))) {
      if (b.length < 100 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return yanit(400, { hata: 'Fotoğraf dosyası geçersiz.' });
      return yanit(await kutu.fotoEkle(yol.slice(6), b) ? 200 : 429);
    }
    let o; try { o = JSON.parse(new TextDecoder().decode(b)); } catch { return yanit(400, { hata: 'Veri okunamadı.' }); }
    if (yol === '/olay') {
      if (!KIMLIK.test(o?.id) || !TUR.includes(o.tur)) return yanit(400, { hata: 'Bilinmeyen istek.' });
      o.dosyalar = (Array.isArray(o.dosyalar) ? o.dosyalar : []).filter(x => FOTO.test(x)).slice(0, o.tur === 'dosya' ? 5000 : 60);
      return yanit(await kutu.olayEkle(o) ? 200 : 429);
    }
    if (yol === '/sonuc') return yanit(200, await kutu.sonuc((Array.isArray(o?.idler) ? o.idler : []).filter(x => KIMLIK.test(x)).slice(0, 100)));
    if (yol === '/is/bitti') { await kutu.bitti(o); return yanit(200); }
    return yanit(404);
  },

  // Altı saatte bir sitedeki tarihlere bakılır; süresi dolan ilan varsa değişiklik olmasa da iş başlar
  async scheduled(_, env) {
    const r = await fetch(env.SITE, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`Site yanıtı ${r.status}`);
    if (globalThis.FDGD.dolanlar(await r.json()).length) await env.KUTU.get(env.KUTU.idFromName('site')).baslat();
  }
};

export class Kutu extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS olay (sira INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE, veri TEXT, zaman INTEGER, deneme INTEGER DEFAULT 0, hata TEXT);
      CREATE TABLE IF NOT EXISTS foto (id TEXT, parca INTEGER, veri BLOB, zaman INTEGER, PRIMARY KEY (id, parca));
      CREATE TABLE IF NOT EXISTS sonuc (id TEXT PRIMARY KEY, veri TEXT, zaman INTEGER)`);
  }

  async olayEkle(o) {
    if (this.sql.exec('SELECT count(*) n FROM olay').one().n >= 300) return false;
    this.sql.exec('INSERT OR IGNORE INTO olay (id, veri, zaman) VALUES (?, ?, ?)', o.id, JSON.stringify(o), Date.now());
    await this.kur(this.ara()); // art arda gelen değişiklikler birlikte yayınlanır
    return true;
  }

  async fotoEkle(id, b) {
    if (this.sql.databaseSize > 6e8) return false;
    this.ctx.storage.transactionSync(() => {
      this.sql.exec('DELETE FROM foto WHERE id = ?', id);
      for (let i = 0; i * PARCA < b.length; i++) this.sql.exec('INSERT INTO foto VALUES (?, ?, ?, ?)', id, i, b.slice(i * PARCA, (i + 1) * PARCA), Date.now());
    });
    await this.bekci();
    return true;
  }

  foto(id) {
    const p = this.sql.exec('SELECT veri FROM foto WHERE id = ? ORDER BY parca', id).toArray().map(x => new Uint8Array(x.veri));
    if (!p.length) return null;
    const b = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0;
    for (const x of p) { b.set(x, i); i += x.length; }
    return b;
  }

  bekleyen() {
    const s = []; let n = 0;
    for (const x of this.sql.exec('SELECT sira, veri, deneme FROM olay WHERE hata IS NULL ORDER BY sira LIMIT 60')) {
      if (s.length && (n += x.veri.length) > 5e6) break;
      s.push({ sira: x.sira, deneme: x.deneme, olay: JSON.parse(x.veri) });
    }
    return s;
  }

  // tamam: uygulandı, silinir. sonra: geçici sorun, yeniden denenir. hatali: [sıra, neden], bakılabilsin diye 30 gün durur.
  // atlanan: [sıra, [[ad, neden]]], eklenti sorunca verilir
  async bitti({ tamam = [], sonra = [], hatali = [], atlanan = [] }) {
    for (const [s, a] of atlanan) this.sql.exec('INSERT OR REPLACE INTO sonuc SELECT id, ?, ? FROM olay WHERE sira = ?', JSON.stringify(a.slice(0, 50)), Date.now(), s);
    for (const s of tamam) this.sql.exec('DELETE FROM olay WHERE sira = ?', s);
    for (const s of sonra) this.sql.exec('UPDATE olay SET deneme = deneme + 1 WHERE sira = ?', s);
    for (const [s, h] of hatali) this.sql.exec('UPDATE olay SET hata = ? WHERE sira = ?', String(h).slice(0, 500), s);
    this.temizle();
    if (this.kalan()) await this.kur(sonra.length ? 10 * DK : this.ara());
    else await this.bekci();
  }

  // Döner: { bekleyen: [kimlik], atlanan: [[ad, neden]] }. İkisinde de olmayan değişiklik siteye geçmiştir
  sonuc(idler) {
    const s = { bekleyen: [], atlanan: [] };
    for (const id of idler) {
      const [a] = this.sql.exec('SELECT veri FROM sonuc WHERE id = ?', id);
      if (a) s.atlanan.push(...JSON.parse(a.veri));
      else if (this.sql.exec('SELECT count(*) n FROM olay WHERE id = ?', id).one().n) s.bekleyen.push(id);
    }
    return s;
  }

  ara() { return (+this.env.BEKLEME || 30) * 1000; }

  // Geride kayıt ya da fotoğraf kaldıysa ertesi gün yeniden bakılır, süresi dolan silinir
  async bekci() { if (this.sql.exec('SELECT (SELECT count(*) FROM olay) + (SELECT count(*) FROM foto) + (SELECT count(*) FROM sonuc) n').one().n) await this.kur(GUN); }

  kalan() { return this.sql.exec('SELECT count(*) n FROM olay WHERE hata IS NULL').one().n; }

  temizle() {
    this.sql.exec('DELETE FROM olay WHERE hata IS NOT NULL AND zaman < ?', Date.now() - 30 * GUN);
    this.sql.exec('DELETE FROM sonuc WHERE zaman < ?', Date.now() - 30 * GUN);
    // Kaydı henüz gelmemiş fotoğraf iki gün bekler
    const gerekli = new Set(this.sql.exec('SELECT veri FROM olay').toArray().flatMap(x => JSON.parse(x.veri).dosyalar || []));
    for (const { id, z } of this.sql.exec('SELECT id, max(zaman) z FROM foto GROUP BY id').toArray()) if (!gerekli.has(id) && z < Date.now() - 2 * GUN) this.sql.exec('DELETE FROM foto WHERE id = ?', id);
  }

  async kur(sure) {
    const var_ = await this.ctx.storage.getAlarm(), yeni = Date.now() + sure;
    if (!var_ || var_ > yeni) await this.ctx.storage.setAlarm(yeni);
  }

  async alarm() {
    this.temizle();
    if (!this.kalan()) return this.bekci();
    await this.ctx.storage.setAlarm(Date.now() + 20 * DK); // iş başlamaz ya da yarıda kalırsa yeniden başlatılır
    await this.baslat();
  }

  async baslat() {
    if (!this.env.GITHUB_ANAHTARI) return;
    const r = await fetch(this.env.GITHUB, {
      method: 'POST', signal: AbortSignal.timeout(15000), body: '{"ref":"main"}',
      headers: { Authorization: `Bearer ${this.env.GITHUB_ANAHTARI}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'fdg-al' }
    }).catch(e => ({ ok: false, status: e.name }));
    console.log(JSON.stringify({ is: 'yayinla', tamam: r.ok, durum: r.status, bekleyen: this.kalan() }));
  }
}
