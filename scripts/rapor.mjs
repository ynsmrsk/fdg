// Düğme basışlarının dökümü: npm run rapor (bu ay) ya da npm run rapor 2026-12
// Sayılar sayac/ içindedir, açık adresi yoktur; bu bilgisayardaki Cloudflare girişiyle okunur (npx wrangler login)
import { readFileSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';

const ay = process.argv[2] || new Date().toLocaleDateString('sv').slice(0, 7);
if (!/^\d{4}-\d\d$/.test(ay)) throw new Error('Ay böyle yazılır: 2026-12');
const ilan = Object.fromEntries(['ilanlar', 'arsiv'].flatMap(d => JSON.parse(readFileSync(new URL(`../src/data/${d}.json`, import.meta.url)))).map(x => x.l || x).map(l => [l.id, l.baslik?.tr]));
const { env, dispose } = await getPlatformProxy({ configPath: new URL('../sayac/rapor.json', import.meta.url).pathname, persist: false });
try {
  const satir = await env.SAYAC.oku(ay + '-01', ay + '-31'), topla = f => satir.filter(f).reduce((n, x) => n + x.n, 0), AD = { ara: 'Ara', wa: 'WhatsApp' };
  console.log(`\n${ay}: ${topla(() => true)} basış`);
  console.table({ 'Ara': topla(x => x.dugme === 'ara'), 'WhatsApp': topla(x => x.dugme === 'wa'), 'Mülk sahibi: ara': topla(x => x.dugme === 'sat-ara'), 'Mülk sahibi: WhatsApp': topla(x => x.dugme === 'sat-wa'), 'Mülk sahibi: form': topla(x => x.dugme === 'form') });
  const liste = [...new Set(satir.map(x => x.ilan).filter(Boolean))].map(id => ({ No: id, ...Object.fromEntries(Object.entries(AD).map(([k, ad]) => [ad, topla(x => x.ilan === id && x.dugme === k)])), İlan: ilan[id] || '' }));
  if (liste.length) console.table(liste.sort((a, b) => b.Ara + b.WhatsApp - a.Ara - a.WhatsApp));
} finally { await dispose(); }
