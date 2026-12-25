// Eklentinin mağazaya gidecek sürümünü hazırlar: node scripts/paketle.mjs → paket/fdg-eklenti-<sürüm>.zip
// Mağazaya giden sürümde bilgisayarda deneme adresi bulunmaz. Anahtar pakete konmaz, kurulum bağlantısıyla verilir.
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const AL = 'https://al.furkandemirgayrimenkul.com', SITE = 'https://furkandemirgayrimenkul.com';
const paket = new URL('../paket/', import.meta.url), klasor = new URL('eklenti/', paket);
await rm(klasor, { recursive: true, force: true });
await mkdir(paket, { recursive: true });
await cp(new URL('../eklenti/', import.meta.url), klasor, { recursive: true, filter: f => !f.endsWith('.DS_Store') });
const m = JSON.parse(await readFile(new URL('manifest.json', klasor), 'utf8'));
m.host_permissions = [`${AL}/*`, `${SITE}/*`];
m.content_scripts.push({ matches: [`${SITE}/eklenti/*`], js: ['kur.js'] });
await writeFile(new URL('manifest.json', klasor), JSON.stringify(m, null, 2));
await writeFile(new URL('ayar.js', klasor), `const ADRES = '${AL}', KURULUM = '${SITE}/eklenti/';\n`);
const zip = `fdg-eklenti-${m.version}.zip`;
await rm(new URL(zip, paket), { force: true });
execFileSync('zip', ['-qrX', `../${zip}`, '.'], { cwd: klasor });
console.log(`paket/${zip}`);
