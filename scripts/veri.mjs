// Site verisini okur ve yazar. FDG_VERI ile başka bir klasörde denenebilir.
import { readFile, rename, writeFile } from 'node:fs/promises';
import { sokakAd } from '../src/lib/sokak.js';
import { kapakYaz, temizle } from './foto.mjs';

const KOK = process.env.FDG_VERI ? new URL(`file://${process.env.FDG_VERI}/`) : new URL('../src/data/', import.meta.url);
export const dosya = ad => new URL(ad, KOK);
const ADLAR = { ilanlar: ['ilanlar', 2], bilgi: ['foto', 0], yerler: ['mahalle', 2], sokak: ['sokak', 2], sayac: ['sayac', 2], kaynak: ['kaynak', 0], arsiv: ['arsiv', 0] };

export const veriOku = async () => Object.fromEntries(await Promise.all(Object.entries(ADLAR).map(async ([k, [ad]]) => [k, JSON.parse(await readFile(dosya(`${ad}.json`), 'utf8'))])));

export async function veriYaz(v) {
  const kullanilan = new Set([...v.ilanlar, ...v.arsiv.map(a => a.l)].flatMap(l => l.foto)); // kalkan ilan geri gelebilir, fotoğrafı bir süre durur
  for (const k of Object.keys(v.bilgi)) if (!kullanilan.has(k)) delete v.bilgi[k];
  const noktalar = new Set([...v.ilanlar, ...v.arsiv.map(a => a.l)].map(sokakAd));
  for (const k of Object.keys(v.sokak)) if (k.includes(',') && !noktalar.has(k)) delete v.sokak[k]; // kalkan ilanın yeri tutulmaz
  for (const l of v.ilanlar) await kapakYaz(l.foto[0]);
  for (const [k, [ad, bosluk]] of Object.entries(ADLAR)) { // yarım kalan yazma eski dosyayı bozmasın
    await writeFile(dosya(`${ad}.json.yeni`), JSON.stringify(v[k], null, bosluk) + '\n');
    await rename(dosya(`${ad}.json.yeni`), dosya(`${ad}.json`));
  }
  await temizle(kullanilan, new Set(v.ilanlar.map(l => l.foto[0])));
}

const FOTO_YOK = 'Fotoğrafları Sahibinden\'den alınamadı.', CDN = process.env.FDG_CDN; // yalnız denemede
export async function indir(url) {
  // Bağlantı sorunu geçicidir, olay sonra yeniden denenir
  const gecici = m => Object.assign(new Error(`Fotoğraf alınamadı (${m})`), { gecici: true, neden: FOTO_YOK });
  const r = await fetch(CDN ? CDN + new URL(url).pathname : url, { signal: AbortSignal.timeout(20000) }).catch(e => { throw gecici(e.message); });
  if (r.status === 429 || r.status >= 500) throw gecici(r.status);
  if (!r.ok) throw Object.assign(new Error(`Fotoğraf alınamadı (${r.status}): ${new URL(url).pathname}`), { yok: r.status === 404, neden: FOTO_YOK });
  const b = Buffer.from(await r.arrayBuffer());
  if (b.length > 15e6) throw new Error('Fotoğraf çok büyük.');
  return b;
}
