// Hakkımızda'daki Karamürsel turunun kareleri: node scripts/tur.mjs <video> [baş] [son]   (saniye; verilmezse bütün video)
// Kaydırmayla ileri geri sarılan video her tarayıcıda takılır; kareler tek tek resimdir ve tuvale çizilir (src/scripts/tur.js).
// Dosyalar: public/tur/g/000.avif (geniş ekran) ve public/tur/t/000.avif (telefon)
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { TUR } from '../src/data/tur.js';

const run = promisify(execFile), [video, bas = 0, son] = process.argv.slice(2), KLASOR = decodeURIComponent(new URL('../public/tur/', import.meta.url).pathname);
if (!video) throw new Error('Kullanım: node scripts/tur.mjs <video> [baş] [son]');
const sure = (son ?? +(await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video])).stdout) - bas;
const gecici = await mkdtemp(join(tmpdir(), 'tur-'));
await rm(KLASOR, { recursive: true, force: true });
for (const b of Object.values(TUR.boy)) {
  const yer = join(KLASOR, b.ad), ham = join(gecici, b.ad);
  await Promise.all([mkdir(yer, { recursive: true }), mkdir(ham)]);
  await run('ffmpeg', ['-v', 'error', '-ss', String(bas), '-t', String(sure), '-i', video, '-vf', `fps=${b.kare / sure},scale=${b.w}:${b.h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${b.w}:${b.h}:(iw-ow)*${TUR.odak}`, '-frames:v', String(b.kare), join(ham, '%03d.png')]);
  const kareler = (await readdir(ham)).sort();
  if (kareler.length !== b.kare) throw new Error(`${b.kare} kare bekleniyordu, ${kareler.length} çıktı`);
  // Dört kare birlikte: hepsi aynı anda çevrilirse bilgisayar kilitlenir
  for (let i = 0; i < kareler.length; i += 4) await Promise.all(kareler.slice(i, i + 4).map((f, j) => sharp(join(ham, f)).avif({ quality: b.kalite, effort: 3 }).toFile(join(yer, String(i + j).padStart(3, '0') + '.avif'))));
}
await rm(gecici, { recursive: true });
