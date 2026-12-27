// İlanın yerinin, o bilinmiyorsa mahallesinin sokak görünümü (Google). Google'ın anahtarsız "Harita yerleştir" sayfası Chrome'da bir kez açılır: orada görüntü varsa
// fotoğraf parçaları istenir, yoksa hiçbir şey istenmez. Tam orada yoksa çevresine bakılır. CHROME_PATH ile başka bir Chrome kullanılabilir.
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sokakAdres } from '../src/lib/sokak.js';

const BOS = 'AAAAAAAAAAAAAAAAAAAAAA'; // böyle bir görüntü yok: Google en yakındakini açar
const BILINEN = [40.68923, 29.61803]; // 4 Temmuz: görüntüsü olduğu bilinen yer
const UZAK = [[120, 8], [260, 8]]; // mahallenin çevresi: metre, nokta sayısı
export const YAKIN = [[60, 8], [150, 8]]; // ilanın çevresi
const BEKLE = 8000, SURE = 240000;

async function chrome() {
  const kok = await mkdtemp(join(tmpdir(), 'sokak-'));
  const p = spawn(process.env.CHROME_PATH || 'google-chrome', ['--headless=new', '--no-first-run', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-site-isolation-trials',
    '--disable-features=IsolateOrigins,site-per-process', '--remote-debugging-port=0', `--user-data-dir=${kok}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const kapat = async () => { if (p.pid && p.exitCode === null && !p.signalCode) await new Promise(r => { p.once('exit', r); p.kill('SIGKILL'); }); await rm(kok, { recursive: true, force: true, maxRetries: 5 }); };
  try {
    const adres = await new Promise((tamam, hata) => {
      let yazi = '';
      p.stderr.on('data', d => { const m = (yazi += d).match(/ws:\/\/\S+/); if (m) tamam(m[0]); });
      p.once('error', hata).once('exit', () => hata(new Error('Chrome açılmadı')));
      setTimeout(hata, 20000, new Error('Chrome açılmadı')).unref();
    });
    const ws = new WebSocket(adres), bekleyen = new Map(), dinle = new Map();
    await new Promise((tamam, hata) => { ws.onopen = tamam; ws.onerror = () => hata(new Error('Chrome bağlanmadı')); });
    ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { bekleyen.get(m.id)?.(m.result || {}); bekleyen.delete(m.id); } else dinle.get(m.sessionId)?.(m); };
    let sira = 0;
    const de = (method, params = {}, sessionId) => new Promise(r => { bekleyen.set(++sira, r); ws.send(JSON.stringify({ id: sira, method, params, sessionId })); });
    return { de, dinle, kapat, cikti: new Promise(r => { p.once('exit', () => r()); }) };
  } catch (e) { await kapat(); throw e; }
}

async function bak({ de, dinle }, [enlem, boylam]) {
  const { targetId } = await de('Target.createTarget', { url: 'about:blank' }), { sessionId } = await de('Target.attachToTarget', { targetId, flatten: true });
  let bulundu;
  const son = new Promise(r => { bulundu = r; setTimeout(r, BEKLE); });
  dinle.set(sessionId, m => { const id = m.method === 'Network.requestWillBeSent' && m.params.request.url.match(/panoid=([\w-]{22})(?![\w-])/)?.[1]; if (id && id !== BOS) bulundu(id); });
  await de('Network.enable', {}, sessionId);
  await de('Page.navigate', { url: `data:text/html,${encodeURIComponent(`<iframe width="400" height="300" src="${sokakAdres([BOS, enlem, boylam, 0])}"></iframe>`)}` }, sessionId);
  const id = await son;
  dinle.delete(sessionId);
  await de('Target.closeTarget', { targetId });
  return id;
}

// Merkezden dışarı halka halka bakar. Halkadaki görüntü noktaya döner
async function ara(c, [enlem, boylam], halka) {
  for (const [r, n] of [[0, 1], ...halka]) {
    const yerler = Array.from({ length: n }, (_, i) => i * 2 * Math.PI / n).map(a => [+(enlem + r * Math.cos(a) / 111000).toFixed(5), +(boylam + r * Math.sin(a) / 84000).toFixed(5)]);
    for (let i = 0; i < n; i += 4) {
      const dort = yerler.slice(i, i + 4), idler = await Promise.all(dort.map(y => c.sirada(() => bak(c, y)))), k = idler.findIndex(Boolean);
      if (k >= 0) return [idler[k], ...dort[k], r ? Math.round((i + k) * 360 / n + 180) % 360 : 0];
    }
  }
  return await c.sirada(() => bak(c, BILINEN)) ? null : undefined; // hiçbir yerde bulunmadıysa ölçüm hâlâ çalışıyor mu
}

// istenen: { ad: [enlem, boylam, halka?] }. Döner: { ad: [görüntü, enlem, boylam, yön] }; görüntü yoksa null.
// Bakılamayan ad dönmez, sonraki yayında yeniden bakılır. Chrome takılır ya da çökerse ilanların yayını beklemez
export async function sokakBul(istenen, sure = SURE) {
  const sonuc = {}, kalan = Object.entries(istenen);
  if (!kalan.length) return sonuc;
  let c, saat;
  try {
    c = await chrome();
    let bos = 4; // aynı anda en çok dört sayfa: yavaşlayan sayfa "görüntü yok" sanılmasın
    const bekleyen = [];
    c.sirada = async is => { if (!bos) await new Promise(r => bekleyen.push(r)); else bos--; try { return await is(); } finally { if (bekleyen.length) bekleyen.shift()(); else bos++; } };
    const isci = async () => { for (let x; (x = kalan.shift());) { const s = await ara(c, x[1], x[1][2] || UZAK); if (s !== undefined) sonuc[x[0]] = s; } };
    const hepsi = async () => { if (await bak(c, BILINEN)) await Promise.all([1, 2, 3, 4].map(isci)); };
    await Promise.race([hepsi(), c.cikti, new Promise(r => { saat = setTimeout(r, sure); })]);
  } catch {} finally { clearTimeout(saat); await c?.kapat(); }
  return { ...sonuc };
}
