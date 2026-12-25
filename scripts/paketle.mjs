// Eklentinin Furkan'ın kuracağı sürümünü hazırlar: node scripts/paketle.mjs → public/eklenti/ (kurulum sayfasından iner)
// Kurulan sürümde bilgisayarda deneme adresi bulunmaz. Anahtar pakete konmaz, kurulum bağlantısıyla verilir.
// Yeni sürüm: eklenti/manifest.json içindeki "version" artırılır, bu komut çalıştırılır, yayınlanır. Kurulu eklentiler yeni sürümü kendileri haber verir.
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const AL = 'https://al.furkandemirgayrimenkul.com', SITE = 'https://furkandemirgayrimenkul.com';
const klasor = new URL('../paket/eklenti/', import.meta.url), cikti = new URL('../public/eklenti/', import.meta.url), zip = new URL('furkan-demir-eklenti.zip', cikti);
await rm(klasor, { recursive: true, force: true });
await mkdir(cikti, { recursive: true });
await cp(new URL('../eklenti/', import.meta.url), klasor, { recursive: true, filter: f => !f.endsWith('.DS_Store') });
const m = JSON.parse(await readFile(new URL('manifest.json', klasor), 'utf8'));
m.host_permissions = [`${AL}/*`, `${SITE}/*`, 'https://ofisim.sahibinden.com/*', 'file:///*']; // file: yalnız inen ilan dosyası okunur
m.content_scripts.push({ matches: [`${SITE}/eklenti/*`], js: ['kur.js'] });
await writeFile(new URL('manifest.json', klasor), JSON.stringify(m, null, 2));
await writeFile(new URL('ayar.js', klasor), `const ADRES = '${AL}', KURULUM = '${SITE}/eklenti/';\n`);
await writeFile(new URL('surum.json', cikti), JSON.stringify({ surum: m.version }) + '\n');
await rm(zip, { force: true });
execFileSync('zip', ['-qrX', fileURLToPath(zip), '.'], { cwd: klasor });
console.log(`public/eklenti/furkan-demir-eklenti.zip (${m.version})`);
