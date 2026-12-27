// Mahallenin sokak görünümü (Google). Google'ın anahtarsız "Harita yerleştir" sayfası Chrome'da bir kez açılır: orada görüntü varsa
// fotoğraf parçaları istenir, yoksa hiçbir şey istenmez. Merkezde yoksa çevresine bakılır. CHROME_PATH ile başka bir Chrome kullanılabilir.
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sokakAdres } from '../src/lib/sokak.js';

const BOS = 'AAAAAAAAAAAAAAAAAAAAAA'; // böyle bir görüntü yok: Google en yakındakini açar
const BILINEN = [40.68923, 29.61803]; // 4 Temmuz: görüntüsü olduğu bilinen yer
const HALKA = [[0, 1], [120, 8], [260, 8]]; // metre, nokta sayısı
const BEKLE = 8000, SURE = 120000;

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

async function ara(c, [enlem, boylam]) {
  if (!await bak(c, BILINEN)) return; // ölçüm çalışmıyor
  for (const [r, n] of HALKA) {
    const yerler = Array.from({ length: n }, (_, i) => [r * Math.cos(i * 2 * Math.PI / n) / 111000, r * Math.sin(i * 2 * Math.PI / n) / 84000]).map(([a, b]) => [+(enlem + a).toFixed(5), +(boylam + b).toFixed(5)]);
    for (let i = 0; i < n; i += 4) {
      const dort = yerler.slice(i, i + 4), idler = await Promise.all(dort.map(y => bak(c, y))), k = idler.findIndex(Boolean);
      if (k >= 0) return [idler[k], ...dort[k], 0];
    }
  }
  return null;
}

// [görüntü, enlem, boylam, yön]; görüntü yoksa null. Bakılamadıysa undefined döner, sonraki yayında yeniden bakılır.
// Chrome takılır ya da çökerse ilanların yayını beklemez
export async function sokakBul(yer) {
  let c, saat;
  try {
    c = await chrome();
    return await Promise.race([ara(c, yer), c.cikti, new Promise(r => { saat = setTimeout(r, SURE); })]);
  } catch { return; } finally { clearTimeout(saat); await c?.kapat(); }
}
