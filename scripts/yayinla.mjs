// Alıcıda (alici/) bekleyen değişiklikleri siteye uygular ve yayınlar. GitHub'da çalışır (.github/workflows/yayinla.yml).
// Site derlenmezse hiçbir şey yayınlanmaz; sorunu çıkaran değişiklik ayrılır, ötekiler yayınlanır.
// Bu işin kayıtları herkese açıktır: ilan bilgisi yazılmaz, yalnız sayılar yazılır.
import { execFileSync } from 'node:child_process';
import { ret } from './alan.mjs';
import { COK_KALKAN, dolanlar, OLMADI, uygula } from './esitle.mjs';
import { sokakAd } from '../src/lib/sokak.js';
import { sokakBul, YAKIN } from './sokak.mjs';
import { indir, veriOku, veriYaz } from './veri.mjs';
import { yerBul } from './yer.mjs';

const AL = process.env.FDG_AL || 'https://al.furkandemirgayrimenkul.com', SITE = process.env.FDG_SITE || 'https://furkandemirgayrimenkul.com';
const VERI = ['src/data', 'public/foto'], EN_COK_KALKAN = 12, DENEME = 6;
const bekle = ms => new Promise(r => setTimeout(r, ms));
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1e8 }).trim();

async function al(yol, govde) {
  for (let n = 1; ; n++) {
    const r = await fetch(AL + yol, { method: govde ? 'POST' : 'GET', headers: { 'X-FDG': process.env.IS_ANAHTARI || '' }, body: govde && JSON.stringify(govde), signal: AbortSignal.timeout(30000) }).catch(() => {});
    if (r?.ok || r?.status === 404) return r;
    if (n === 4) throw new Error(`Alıcı yanıt vermedi (${r?.status ?? 'bağlantı yok'})`);
    await bekle(n * 2000);
  }
}
async function dosya(id) {
  const r = await al(`/is/foto/${id}`);
  return r.ok ? Buffer.from(await r.arrayBuffer()) : null;
}

const temizle = () => { git('reset', '-q', '--hard'); git('clean', '-fdq', ...VERI); };
function derlenir() {
  try { execFileSync('npm', ['run', 'build'], { stdio: 'pipe', timeout: 3e5 }); return true; } catch { return false; }
}

// Döner: { tamam, sonra, hatali, atlanan, idler }. atlanan: [sıra, [[ad, neden]]], eklenti Furkan'a gösterir. Çalışma klasörü uygulanmış hâlde kalır
async function dene(olaylar) {
  temizle();
  const v = await veriOku(), s = { tamam: [], sonra: [], hatali: [], atlanan: [], idler: new Set() }, ilk = new Map(v.ilanlar.map(l => [l.id, JSON.stringify(l)]));
  let degisti = false;
  for (const { sira, deneme, olay } of olaylar) {
    const y = structuredClone(v);
    try {
      const varOlan = [];
      for (const id of olay.dosyalar || []) if (await dosya(id)) varOlan.push(id); // gelmemiş dosya yerine Sahibinden'deki kopya kullanılır
      const r = await uygula(y, { ...olay, dosyalar: varOlan }, { indir, dosya });
      const simdi = new Set(y.ilanlar.map(l => l.id));
      // Bir seferde bu kadar ilanın kalkması olağan değildir
      if ([...ilk.keys()].filter(id => !simdi.has(id)).length > (olay.tur === 'dosya' ? Math.max(EN_COK_KALKAN, ilk.size / 2) : EN_COK_KALKAN)) throw ret('Bir seferde çok fazla ilan kalkacaktı.', COK_KALKAN);
      if (r.degisti) { Object.assign(v, y); degisti = true; }
      if (r.atlanan.length) s.atlanan.push([sira, r.atlanan]);
      s.tamam.push(sira);
    } catch (e) {
      if (olay.tur === 'sure') continue; // sonraki işte yeniden bakılır
      if (e.gecici && deneme < DENEME) { s.sonra.push(sira); break; } // sıra bozulmasın: arkasındakiler de bekler
      s.hatali.push([sira, e.message]);
      s.atlanan.push([sira, [[FDGD.adi(olay), e.neden || OLMADI]]]);
    }
  }
  if (degisti) {
    for (const { mahalle: m, ilce, il } of v.ilanlar) {
      v.yerler[m] ||= await yerBul({ mahalle: m, ilce, il });
    }
    Object.assign(v.sokak, await sokakBul(Object.fromEntries(v.ilanlar.filter(l => v.sokak[sokakAd(l)] === undefined && (l.konum || v.yerler[l.mahalle]))
      .map(l => [sokakAd(l), l.konum ? [...l.konum, YAKIN] : v.yerler[l.mahalle]]))));
    await veriYaz(v);
    if (!derlenir()) {
      if (s.tamam.length === 1) { temizle(); return { ...s, tamam: [], hatali: [...s.hatali, [s.tamam[0], 'Site bu değişiklikle derlenmiyor.']], atlanan: [...s.atlanan.filter(x => x[0] !== s.tamam[0]), [s.tamam[0], [[FDGD.adi(olaylar.find(x => x.sira === s.tamam[0]).olay), OLMADI]]]], idler: new Set() }; }
      return null; // hangisinin bozduğu aranır
    }
    const son = new Map(v.ilanlar.map(l => [l.id, JSON.stringify(l)]));
    for (const id of new Set([...ilk.keys(), ...son.keys()])) if (ilk.get(id) !== son.get(id)) s.idler.add(id);
  }
  return s;
}

function gonder(mesaj) {
  git('-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', 'commit', '-qm', mesaj);
  for (let n = 1; ; n++) try { return git('push', '-q', 'origin', 'HEAD:main'); } catch (e) {
    if (n === 3) throw e;
    git('-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', 'pull', '-q', '--rebase', '--autostash', 'origin', 'main'); // bu arada başka bir değişiklik yayınlanmış
  }
}

// Yeni fotoğraflar sayfalardan önce yayına girer; yoksa sayfa bir süre boş fotoğrafla açılabilirdi
async function onceFotograflar() {
  const yeni = git('ls-files', '-o', '--exclude-standard', 'public/foto').split('\n').filter(Boolean);
  if (!yeni.length) return;
  git('add', '--', ...yeni);
  gonder(`${new Set(yeni.map(f => f.match(/[0-9a-f]{10}/)[0])).size} yeni fotoğraf`);
  const son = Date.now() + (+process.env.FDG_BEKLE || 6e5);
  for (const f of yeni) {
    while (!(await fetch(`${SITE}/foto/${f.split('/').at(-1)}?${Date.now()}`, { method: 'HEAD', signal: AbortSignal.timeout(15000) }).catch(() => {}))?.ok) {
      if (Date.now() > son) return console.log('Fotoğrafların yayına girmesi beklenenden uzun sürdü, devam ediliyor.');
      await bekle(+process.env.FDG_ARA || 5000);
    }
  }
}

async function yayinla(olaylar) {
  const s = await dene(olaylar);
  if (!s) { // yarı yarıya bölünür, sorunsuz yarı yayınlanır
    const n = olaylar.length >> 1;
    return await yayinla(olaylar.slice(0, n)) + await yayinla(olaylar.slice(n));
  }
  await onceFotograflar();
  git('add', '-A', '--', ...VERI);
  if (git('diff', '--cached', '--name-only')) gonder(s.idler.size ? `İlanlar güncellendi: ${[...s.idler].join(', ')}` : 'İlan kaynakları güncellendi');
  await al('/is/bitti', { tamam: s.tamam, sonra: s.sonra, hatali: s.hatali, atlanan: s.atlanan }); // ancak yayınlandıktan sonra silinir
  console.log(`${s.tamam.filter(Boolean).length} değişiklik işlendi, ${s.idler.size} ilan yenilendi, ${s.sonra.length} sonra denenecek, ${s.hatali.length} hatalı.`);
  return s.hatali.length;
}

if (git('status', '--porcelain')) throw new Error('Kaydedilmemiş değişiklik var; bu iş onları silerdi.');
const { olaylar } = await (await al('/is')).json();
// Süresi dolan ilanlar her işte ayrıca bakılır; alıcı süresi dolan ilan varsa değişiklik olmasa da işi başlatır
if (dolanlar(await veriOku()).length) olaylar.push({ sira: 0, deneme: 0, olay: { tur: 'sure' } });
if (!olaylar.length) console.log('Bekleyen değişiklik yok.');
else if (await yayinla(olaylar)) process.exitCode = 1; // GitHub hatalı işi e-postayla bildirir
