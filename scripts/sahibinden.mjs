// Sahibinden'in "Tüm ilanlar" dosyasını elle aktarır: node scripts/sahibinden.mjs <açılmış klasör>
// Eklenti aynı işi dosya inince sorar. Burada dosyada olmayan ilan kalkmaz, yalnız bildirilir. Yayınlamaz.
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { uygula } from './esitle.mjs';
import { veriOku, veriYaz } from './veri.mjs';

const { FDGD } = globalThis, [klasor] = process.argv.slice(2);
if (!klasor) throw new Error('Klasör verilmedi.');
const dosyalar = await readdir(klasor, { recursive: true }), ad = dosyalar.find(f => /ilanBilgileri.*\.json$/.test(f));
const yol = Object.fromEntries(dosyalar.map(f => [f.split('/').at(-1), join(klasor, f)])), t = ad.match(/_(\d\d)(\d\d)(\d{4})_/), fotolar = new Map();
const ilanlar = FDGD.sadelestir(JSON.parse(await readFile(join(klasor, ad), 'utf8'))['İlan Listesi']);
for (const x of ilanlar) {
  x.foto = [];
  for (const g of x.gorseller) { const id = await FDGD.ozet(await readFile(yol[g])); fotolar.set(id, yol[g]); x.foto.push(id); }
  delete x.gorseller;
}
const v = await veriOku(), { degisti, notlar } = await uygula(v, { tur: 'dosya', gun: `${t[3]}-${t[2]}-${t[1]}`, ilanlar, kalksin: [] }, { dosya: id => readFile(fotolar.get(id)) });
if (degisti) await veriYaz(v);
console.log(`${ilanlar.length} ilan karşılaştırıldı.`, ...notlar.map(n => '\n' + n));
