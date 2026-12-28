// Ara, WhatsApp ve mülk formu basışlarını sayar; src/scripts/say.js gönderir.
// Siteden ayrı çalışır: burada bir sorun çıkarsa site etkilenmez, yalnız sayı eksik kalır.
// Saklanan: gün, ilan numarası, düğme, sayı. IP adresi ve tarayıcı adı yalnız o an bakılır, hiçbir yere yazılmaz (günlük de kapalıdır).
// Yanıt her zaman aynıdır, elenen basış nedenini öğrenmez. Sayıların açık bir adresi yoktur; npm run rapor Cloudflare girişiyle okur
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';

const DUGME = ['ara', 'wa', 'sat-ara', 'sat-wa', 'form'];
const TAVAN = 300; // bir düğme bir ilanda günde en çok bu kadar sayılır: şişirme denemesi raporu bozamaz
const BOT = /(?<!cu)bot|crawl|spider|headless|lighthouse|python|curl|wget|axios|node-fetch|undici|scrapy|puppeteer|playwright|selenium/i; // Cubot telefon markasıdır
// Sunucu kiralayan ağlar: buradan gelen basış kişi değil programdır (Amazon, Google Cloud, Microsoft, DigitalOcean, Hetzner, OVH, Linode, Vultr, Alibaba, Oracle).
// Cloudflare, Akamai ve Fastly yoktur: iPhone'un Özel Geçiş'i onlardan çıkar
const SUNUCU = new Set([16509, 14618, 396982, 8075, 14061, 24940, 16276, 63949, 20473, 45102, 31898]);

const bugun = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10); // Türkiye saati
const kutu = env => env.KUTU.get(env.KUTU.idFromName('site'), { locationHint: 'eeur' });

// Sitedeki ilan numaraları beş dakikada bir alınır; site yanıt vermezse eldeki kullanılır
let ilanlar, alindi = 0;
async function varMi(id, env) {
  if (Date.now() - alindi > 3e5) try {
    const r = await fetch(env.SITE + '/eklenti/site.json', { signal: AbortSignal.timeout(5000) });
    ilanlar = new Set((await r.json()).map(l => l.id));
    alindi = Date.now();
  } catch {}
  return !!ilanlar?.has(id);
}

// Aynı kişinin aynı basışını asıl site eler (say.js). Siteyi atlayıp art arda gönderen burada elenir: iz yalnız bellekte durur,
// her açılışta değişen rastgele bir sayıyla karıştırılır, gün dönünce silinir
let gordum = new Set(), gun, tuz;
async function yeni(iz) {
  if (gun !== bugun() || gordum.size > 5000) { gun = bugun(); gordum = new Set(); }
  tuz ||= crypto.randomUUID();
  const k = String(new Uint32Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tuz + iz))).slice(0, 4));
  return !gordum.has(k) && !!gordum.add(k);
}

async function say(istek, env) {
  const h = a => istek.headers.get(a) || '', ip = h('CF-Connecting-IP'), ad = h('User-Agent'), boy = +h('Content-Length');
  if (istek.method !== 'POST' || h('Origin') !== env.SITE || !boy || boy > 20) return;
  if (!ad || BOT.test(ad) || istek.cf?.verifiedBotCategory || SUNUCU.has(istek.cf?.asn)) return;
  if (!(await env.HIZ.limit({ key: ip })).success) return;
  const [dugme, ilan = '', fazla] = (await istek.text()).trim().split(' ');
  if (!DUGME.includes(dugme) || fazla || (ilan && !await varMi(ilan, env))) return;
  if (await yeni([ip, ad, dugme, ilan].join('\n'))) await kutu(env).ekle(bugun(), ilan, dugme);
}

export default {
  async fetch(istek, env) {
    await say(istek, env);
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  }
};

export class Rapor extends WorkerEntrypoint {
  oku(bas, son) { return kutu(this.env).oku(bas, son); }
}

export class Sayac extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS basis (gun TEXT, ilan TEXT, dugme TEXT, n INTEGER, PRIMARY KEY (gun, ilan, dugme)) WITHOUT ROWID');
  }
  ekle(gun, ilan, dugme) { this.sql.exec('INSERT INTO basis VALUES (?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1 WHERE n < ?', gun, ilan, dugme, TAVAN); }
  oku(bas, son) { return this.sql.exec('SELECT * FROM basis WHERE gun BETWEEN ? AND ? ORDER BY gun, ilan, dugme', bas, son).toArray(); }
}
