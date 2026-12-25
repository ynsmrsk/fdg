// Olayları sıraya koyar ve siteye gönderir. İnternet yoksa ya da site yanıt vermezse sonra yeniden dener.
importScripts('ayar.js');

const depo = chrome.storage.local;
let db;
const ac = () => db ||= new Promise((ok, hata) => {
  const r = indexedDB.open('fdg', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('foto');
  r.onsuccess = () => ok(r.result); r.onerror = () => hata(r.error);
});
const foto = async (kip, is) => { const t = (await ac()).transaction('foto', kip), r = is(t.objectStore('foto')); return new Promise((ok, hata) => { t.oncomplete = () => ok(r?.result); t.onerror = () => hata(t.error); }); };

let kilit = Promise.resolve();
const sirayla = is => kilit = kilit.then(is, is); // aynı anda gelen iki olay depoyu bozmasın

async function ekle(olay) {
  const { kuyruk = [], gorulen = {}, kalkan = {}, inceleme = {} } = await depo.get(['kuyruk', 'gorulen', 'kalkan', 'inceleme']);
  if (olay.incelemede) inceleme[olay.no] = Date.now();
  // Düzenlenen ilan incelemedeyken "Yayında Değil"de görünebilir: üç saat boyunca kaldırılmış sayılmaz, sonra hâlâ oradaysa kalkar
  if (olay.sekme === 'degil') olay = { ...olay, ilanlar: olay.ilanlar.filter(x => !(Date.now() - inceleme[x.no] < 108e5)) };
  if (olay.tur === 'liste') { // yalnız yeni ya da değişmiş satırlar gider; az önce kaldırılan ilan yenilenmemiş listede görünebilir
    olay = { ...olay, ilanlar: olay.ilanlar.filter(x => !(Date.now() - kalkan[x.no] < 12e4) && gorulen[x.no] !== `${olay.sekme} ${x.fiyat} ${x.baslik}`) };
    for (const x of olay.ilanlar) gorulen[x.no] = `${olay.sekme} ${x.fiyat} ${x.baslik}`;
    if (!olay.ilanlar.length) return;
  }
  if (olay.tur === 'kalkti') { delete gorulen[olay.no]; kalkan[olay.no] = Date.now(); }
  kuyruk.push({ id: crypto.randomUUID(), ...olay });
  await depo.set({ kuyruk, gorulen, kalkan, inceleme });
}

async function mesaj(m, sekme) {
  const { taslak = {}, bekleyen = {}, gorulen = {} } = await depo.get(['taslak', 'bekleyen', 'gorulen']);
  const t = taslak[sekme] ||= { dosyalar: [] };
  t.gun = Date.now();
  if (m.is === 'taslak') { t.form = m.form; delete t.ozellikler; delete t.onizleme; }
  if (m.is === 'ozellik') { t.ozellikler = m.ozellikler; t.onizleme = m.onizleme; }
  if (m.is === 'foto') {
    const b = Uint8Array.from(atob(m.veri), c => c.charCodeAt(0)), id = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
    await foto('readwrite', d => d.put(new Blob([b], { type: 'image/jpeg' }), id));
    if (!t.dosyalar.includes(id)) t.dosyalar.push(id);
  }
  if (m.is === 'bitti' && t.form) {
    const olay = { ...t.form, ozellikler: t.ozellikler, onizleme: t.onizleme, no: m.no, dosyalar: t.dosyalar };
    delete taslak[sekme];
    delete bekleyen[m.no];
    // Ofis ilanlarında her değişiklik birkaç saat Sahibinden incelemesinde kalır. Yayındaki ilanın düzenlemesi beklemeden gider,
    // yeni ilan listede yayında görününce gider
    if (m.yayinda) await ekle(olay);
    else if (gorulen[m.no]?.startsWith('yayinda')) await ekle({ ...olay, incelemede: true });
    else bekleyen[m.no] = olay;
  }
  if (m.is === 'olay') {
    if (m.olay.tur === 'liste' && m.olay.sekme === 'yayinda') for (const x of m.olay.ilanlar) if (bekleyen[x.no]) { await ekle(bekleyen[x.no]); delete bekleyen[x.no]; }
    await ekle(m.olay);
  }
  await depo.set({ taslak, bekleyen });
  if (m.is === 'olay' || m.is === 'bitti') gonder();
}

let calisiyor = false;
async function gonder() {
  if (calisiyor) return;
  calisiyor = true;
  try {
    for (;;) {
      const { kuyruk = [], anahtar = '' } = await depo.get(['kuyruk', 'anahtar']), o = kuyruk[0];
      if (!o) break;
      const istek = async (yol, govde) => {
        const r = await fetch(ADRES + yol, { method: 'POST', headers: { 'X-FDG': anahtar || '1' }, body: govde });
        if (!r.ok && (r.status === 401 || r.status === 403 || r.status === 429 || r.status >= 500)) throw new Error(`Site yanıtı ${r.status}`);
        return r.ok;
      };
      for (const id of o.dosyalar || []) { const b = await foto('readonly', d => d.get(id)); if (b) await istek(`/foto/${id}`, b); }
      await istek('/olay', JSON.stringify(o)); // kabul edilmeyen kayıt (400) sırayı tıkamaz
      for (const id of o.dosyalar || []) await foto('readwrite', d => d.delete(id));
      await sirayla(async () => { const { kuyruk: k = [] } = await depo.get('kuyruk'); await depo.set({ kuyruk: k.filter(x => x.id !== o.id) }); });
    }
    await goster();
  } catch (e) {
    const { kuyruk = [] } = await depo.get('kuyruk');
    await chrome.action.setTitle({ title: `${kuyruk.length} değişiklik bekliyor, yeniden denenecek` });
    await chrome.alarms.create('gonder', { delayInMinutes: 1 });
  } finally { calisiyor = false; }
}

// Mağazasız kurulan eklenti kendiliğinden yenilenmez: yeni sürüm çıkınca simgede işaret durur, tıklanınca kurulum sayfası açılır
async function goster() {
  const { yeniSurum } = await depo.get('yeniSurum'), eski = yeniSurum && yeniSurum !== chrome.runtime.getManifest().version;
  await chrome.action.setBadgeText({ text: eski ? '!' : '' });
  await chrome.action.setTitle({ title: eski ? 'Eklentinin yeni sürümü var, kurmak için tıklayın' : 'Web sitesi güncel' });
}
async function surumBak() {
  if (!KURULUM) return;
  const r = await fetch(`${KURULUM}surum.json`, { cache: 'no-store' }).catch(() => {});
  if (r?.ok) { await depo.set({ yeniSurum: (await r.json()).surum }); await goster(); }
}

// Bitirilmeyen taslakların fotoğrafları iki gün sonra silinir
async function temizle() {
  const { taslak = {}, kuyruk = [], bekleyen = {} } = await depo.get(['taslak', 'kuyruk', 'bekleyen']);
  for (const [s, t] of Object.entries(taslak)) if (Date.now() - t.gun > 1728e5) delete taslak[s];
  await depo.set({ taslak });
  const kalan = new Set([...Object.values(taslak), ...kuyruk, ...Object.values(bekleyen)].flatMap(x => x.dosyalar || []));
  for (const id of await foto('readonly', d => d.getAllKeys())) if (!kalan.has(id)) await foto('readwrite', d => d.delete(id));
}

// Kurulum bağlantısındaki anahtar (site/eklenti/#…) alıcı kabul ederse saklanır; değişiklikler onunla gönderilir
async function bagla(anahtar) {
  if (anahtar) {
    const r = await fetch(`${ADRES}/durum`, { headers: { 'X-FDG': anahtar } });
    if (r.status !== 403 && !r.ok) throw new Error(`Site yanıtı ${r.status}`);
    if (r.ok) { await depo.set({ anahtar }); gonder(); }
  }
  return !!(await depo.get('anahtar')).anahtar;
}

chrome.runtime.onMessage.addListener((m, kim, yanit) => {
  if (m.is === 'bagla') bagla(m.anahtar).then(hazir => yanit({ hazir }), () => yanit({ hazir: false, tekrar: true }));
  else sirayla(() => mesaj(m, kim.tab?.id ?? 0)).catch(console.error).finally(() => yanit({}));
  return true;
});
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'gonder') return gonder(); sirayla(temizle); surumBak(); });
chrome.runtime.onStartup.addListener(() => { gonder(); surumBak(); });
chrome.action.onClicked.addListener(() => { if (KURULUM) chrome.tabs.create({ url: KURULUM }); });
chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  chrome.alarms.create('temizle', { periodInMinutes: 720 });
  gonder();
  if (!KURULUM) return;
  surumBak();
  // Kurulum sayfası açıksa yenilenir ve bağlantıdaki anahtarı kendisi verir
  const s = await chrome.tabs.query({ url: `${KURULUM}*` });
  if (s.length) for (const t of s) chrome.tabs.reload(t.id); else if (reason === 'install') chrome.tabs.create({ url: KURULUM });
});
