// Fotoğrafı sitede kullanılan boylara çevirir: public/foto/<ad>-<en>.avif. Ad, fotoğrafın özetidir; aynı fotoğraf iki kez yazılmaz.
// Derleme sırasında değil burada yapılır: binden çok fotoğraf Cloudflare'in derleme süresine sığmaz.
import { createHash } from 'node:crypto';
import { access, mkdir, readFile, readdir, rename, unlink } from 'node:fs/promises';
import sharp from 'sharp';
import { ambient } from '../src/lib/ambient.js';
import { ENLER } from '../src/lib/foto.js';

const KLASOR = process.env.FDG_FOTO ? new URL(`file://${process.env.FDG_FOTO}/`) : new URL('../public/foto/', import.meta.url);

// Döner: [ad, [en, boy, 'r g b']]
export async function fotoEkle(veri, bilgi = {}) {
  const ad = createHash('sha256').update(veri).digest('hex').slice(0, 10);
  if (bilgi[ad]) return [ad, bilgi[ad]];
  // Telefonun yan çektiği fotoğraf düzeltilir; konum gibi gizli bilgiler dosyaya geçmez
  const { data, info } = await sharp(veri).rotate().resize({ width: ENLER.at(-1), withoutEnlargement: true }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const ham = () => sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } });
  await mkdir(KLASOR, { recursive: true });
  for (const en of ENLER) {
    const yol = new URL(`${ad}-${en}.avif`, KLASOR);
    if (await access(yol).then(() => true, () => false)) continue;
    const gecici = new URL(`.${ad}-${en}`, KLASOR); // yarım kalan dosya bitmiş sanılmasın
    await ham().resize({ width: en, withoutEnlargement: true }).avif({ quality: 50 }).toFile(decodeURIComponent(gecici.pathname));
    await rename(gecici, yol);
  }
  return [ad, [info.width, info.height, await ambient(ham(), info.width, info.height)]];
}

// Bağlantı paylaşılınca görünen kapak: WhatsApp AVIF göstermez
export async function kapakYaz(ad) {
  const yol = new URL(`${ad}-og.jpg`, KLASOR);
  if (await access(yol).then(() => true, () => false)) return;
  await sharp(decodeURIComponent(new URL(`${ad}-1280.avif`, KLASOR).pathname)).resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true }).toFile(decodeURIComponent(yol.pathname));
}

// Hiçbir ilanda kalmayan fotoğrafların ve artık ilk sırada olmayan kapakların dosyaları silinir
export async function temizle(kullanilan, ilkler) {
  for (const f of await readdir(KLASOR)) if (/^[0-9a-f]{10}-(\d+\.avif|og\.jpg)$/.test(f) && !(f.endsWith('jpg') ? ilkler : kullanilan).has(f.slice(0, 10))) await unlink(new URL(f, KLASOR));
}

// Fotoğrafın küçük izi. Sahibinden'in küçük resmi 4:3'tür, boş kalan yeri beyazdır; sitedeki fotoğraf da öyle hazırlanır.
const EN = 40, BOY = 30;
export async function iz(veri) {
  const { data, info } = await sharp(veri).rotate().flatten({ background: '#fff' }).toColourspace('srgb').removeAlpha().resize({ width: EN * 5, height: BOY * 5, fit: 'inside' }).raw().toBuffer({ resolveWithObject: true });
  const [x, y] = [info.width / 5, info.height / 5].map(n => Math.max(1, Math.round(n))), sol = EN - x >> 1, ust = BOY - y >> 1;
  const p = await sharp(data, { raw: info }).resize(x, y, { fit: 'fill' }).extend({ left: sol, right: EN - x - sol, top: ust, bottom: BOY - y - ust, background: '#fff' }).raw().toBuffer();
  return { p, kutu: [sol + 1, ust + 1, sol + x - 1, ust + y - 1] };
}
// İki izin fotoğraf alanındaki benzerliği (1 = aynı). Beyaz boşluk katılmaz, yoksa her fotoğraf birbirine benzerdi.
export function benzer(kart, { p, kutu: [x0, y0, x1, y1] }) {
  const a = [], b = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) for (let c = 0; c < 3; c++) { const i = (y * EN + x) * 3 + c; a.push(kart.p[i]); b.push(p[i]); }
  const orta = d => { const o = d.reduce((t, n) => t + n, 0) / d.length; return d.map(n => n - o); }, A = orta(a), B = orta(b);
  return A.reduce((t, n, i) => t + n * B[i], 0) / (Math.hypot(...A) * Math.hypot(...B) || 1);
}
export const siteFoto = ad => readFile(new URL(`${ad}-400.avif`, KLASOR));
