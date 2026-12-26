// Olayları sıraya koyar ve siteye gönderir. İnternet yoksa ya da site yanıt vermezse sonra yeniden dener.
importScripts('ayar.js', 'dosya.js');

const depo = chrome.storage.local;
let db;
const ac = () => db ||= new Promise((ok, hata) => {
  const r = indexedDB.open('fdg', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('foto');
  r.onsuccess = () => ok(r.result); r.onerror = () => hata(r.error);
});
const foto = async (kip, is) => { const t = (await ac()).transaction('foto', kip), r = is(t.objectStore('foto')); return new Promise((ok, hata) => { t.oncomplete = () => ok(r?.result); t.onerror = () => hata(t.error); }); };

// Son gönderilen satırlar: gorulen[no] = [iz, zaman]
const iz = (sekme, x) => `${sekme} ${x.fiyat} ${x.bitis || ''} ${x.baslik}`;
let kilit = Promise.resolve();
const sirayla = is => kilit = kilit.then(is, is); // aynı anda gelen iki olay depoyu bozmasın

// Döner: listede görülen farkların sayısı
async function ekle(olay) {
  const say = { fiyat: 0, kalkan: 0 };
  const { kuyruk = [], gorulen = {}, kalkan = {}, inceleme = {} } = await depo.get(['kuyruk', 'gorulen', 'kalkan', 'inceleme']);
  if (olay.incelemede) inceleme[olay.no] = Date.now();
  if (olay.tur === 'liste') { // yalnız siteden farklı satırlar gider
    const site = await siteHali(), simdi = Date.now();
    olay = { ...olay, ilanlar: olay.ilanlar.filter(x => {
      const s = site?.get(x.no), [son, zaman] = gorulen[x.no] || [], ayni = son === iz(olay.sekme, x);
      if (simdi - kalkan[x.no] < 12e4) return false; // az önce kaldırılan ilan yenilenmemiş listede görünebilir
      // Düzenlenen ilan incelemedeyken "Yayında Değil"de görünebilir: üç saat boyunca kaldırılmış sayılmaz, sonra hâlâ oradaysa kalkar
      if (olay.sekme === 'degil' && simdi - Math.max(inceleme[x.no] || 0, s?.onceki?.zaman || 0) < FDGD.INCELEME) return false;
      if (!site || simdi - zaman < 6e5) return !ayni; // site okunamadı ya da az önce gönderilen daha yayınlanmadı
      if (ayni && simdi - zaman < 864e5) return false; // site almadıysa ertesi gün yeniden denenir
      return olay.sekme === 'degil' ? !!s : !s || FDGD.farkli(s, x, simdi);
    }) };
    for (const x of olay.ilanlar) {
      const s = site?.get(x.no), [sekme, fiyat] = s ? ['yayinda', s.fiyat] : (gorulen[x.no]?.[0] || '').split(' ');
      if (sekme === 'yayinda' && olay.sekme === 'degil') say.kalkan++;
      if (sekme === 'yayinda' && olay.sekme === 'yayinda' && +fiyat !== x.fiyat) say.fiyat++;
      gorulen[x.no] = [iz(olay.sekme, x), simdi];
    }
    if (!olay.ilanlar.length) return say;
  }
  if (olay.tur === 'kayit') delete gorulen[olay.no];
  if (olay.tur === 'kalkti') { delete gorulen[olay.no]; kalkan[olay.no] = Date.now(); }
  kuyruk.push({ id: crypto.randomUUID(), zaman: Date.now(), ...olay });
  await depo.set({ kuyruk, gorulen, kalkan, inceleme });
  await chrome.alarms.create('gonder', { delayInMinutes: 1 }); // gönderim yarıda kalırsa yeniden dener
  return say;
}

// Döner: kullanıcıya gösterilecek kısa bilgi
async function mesaj(m, sekme) {
  let ipucu = '';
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
    const site = await siteHali(), bilinen = site ? site.has(m.no) : gorulen[m.no]?.[0].startsWith('yayinda');
    if (m.yayinda) await ekle(olay);
    else if (bilinen) await ekle({ ...olay, incelemede: true });
    else bekleyen[m.no] = olay;
    ipucu = bilinen ? 'Değişiklik siteye gönderildi, birkaç dakika sürer.' : m.yayinda ? 'İlan siteye gönderildi, birkaç dakika sürer.' : 'İlan yayına girip İlanlarım sayfasında görününce siteye eklenecek.';
  }
  if (m.is === 'olay') {
    let yeni = 0;
    if (m.olay.tur === 'liste' && m.olay.sekme === 'yayinda') for (const x of m.olay.ilanlar) if (bekleyen[x.no]) { await ekle(bekleyen[x.no]); delete bekleyen[x.no]; yeni++; }
    const { fiyat, kalkan } = await ekle(m.olay);
    ipucu = m.olay.tur === 'kalkti' ? 'İlan birkaç dakika içinde siteden kalkacak.'
      : [yeni && `${yeni} yeni ilan siteye eklenecek.`, fiyat && `${fiyat} ilanın fiyatı sitede güncellenecek.`, kalkan && `${kalkan} ilan siteden kalkacak.`].filter(Boolean).join(' ');
  }
  await depo.set({ taslak, bekleyen });
  if (m.is === 'olay' || m.is === 'bitti') gonder().then(sonuc => ipucu && bitince(sonuc, ipucu, sekme));
}

const ULASILMIYOR = 'Siteye şu an ulaşılamıyor. Değişiklik saklandı, kendiliğinden yeniden gönderilecek.';
const BAGLANTI = 'Eklentinin siteyle bağlantısı yenilenmeli. Size gönderilen yeni kurulum bağlantısını açın. Değişiklikler saklandı, sonra kendiliğinden gönderilecek.';
const bitince = (sonuc, yazi, sekme, kal) => sonuc === 'red' || soyle({ gitti: yazi, anahtar: BAGLANTI }[sonuc] || ULASILMIYOR, sekme, kal);
const soyle = async (yazi, sekme, kal) => {
  if (!(await depo.get('anahtar')).anahtar && KURULUM) yazi = 'Eklenti siteye bağlı değil. Size gönderilen kurulum bağlantısını açın.';
  return duyur({ is: 'ipucu', yazi, kal }, sekme);
};
// Sekme verilmezse açık bütün Sahibinden sayfalarına; SAYFA: eklentinin kendi sayfası (yukle.html)
const SAYFA = -1;
async function duyur(m, sekme) {
  if (sekme === SAYFA) return chrome.runtime.sendMessage(m).catch(() => {});
  const s = sekme ? [{ id: sekme }] : await chrome.tabs.query({ url: 'https://ofisim.sahibinden.com/*' });
  for (const t of s) chrome.tabs.sendMessage(t.id, m).catch(() => {});
}

// Döner: 'gitti', 'red' (alıcı birini almadı), 'anahtar' (kurulum bağlantısı değişmiş) ya da 'yok' (ulaşılamıyor)
let giden;
const gonder = () => giden ||= bosalt().finally(() => { giden = null; });
async function bosalt() {
  let sonuc = 'gitti';
  try {
    for (;;) {
      const { kuyruk = [], anahtar = '' } = await depo.get(['kuyruk', 'anahtar']), o = kuyruk[0];
      if (!o) break;
      const istek = async (yol, govde) => {
        const r = await fetch(ADRES + yol, { method: 'POST', headers: { 'X-FDG': anahtar || '1' }, body: govde });
        if (r.status === 403 && /json/.test(r.headers.get('content-type'))) throw Object.assign(new Error('Anahtar geçersiz'), { anahtar: true }); // bu yanıtı yalnız alıcı verir
        if (!r.ok && (r.status === 401 || r.status === 403 || r.status === 429 || r.status >= 500)) throw new Error(`Site yanıtı ${r.status}`);
        return r.ok;
      };
      for (const id of o.dosyalar || []) { const b = await foto('readonly', d => d.get(id)); if (b) await istek(`/foto/${id}`, b); }
      const alindi = await istek('/olay', JSON.stringify(o)); // kabul edilmeyen kayıt (400) sırayı tıkamaz
      for (const id of o.dosyalar || []) await foto('readwrite', d => d.delete(id));
      await sirayla(async () => {
        const { kuyruk: k = [], izlenen = {} } = await depo.get(['kuyruk', 'izlenen']);
        if (alindi) izlenen[o.id] = [FDGD.adi(o), Date.now()];
        await depo.set({ kuyruk: k.filter(x => x.id !== o.id), izlenen });
      });
      if (alindi) await chrome.alarms.create('sonuc', { delayInMinutes: 2 });
      else { sonuc = 'red'; await sorunEkle([[FDGD.adi(o), OLMADI]]); }
      await depo.remove('anahtarEski');
    }
    await goster();
    return sonuc;
  } catch (e) {
    const { kuyruk = [] } = await depo.get('kuyruk');
    await chrome.alarms.create('gonder', { delayInMinutes: e.anahtar ? 60 : 1 });
    if (e.anahtar) { await depo.set({ anahtarEski: true }); await goster(); return 'anahtar'; }
    await chrome.action.setTitle({ title: `${kuyruk.length} değişiklik bekliyor, yeniden denenecek` });
    return 'yok';
  }
}

// Gönderilen değişikliğin siteye geçip geçmediği sonradan sorulur; geçmeyenler nedeniyle gösterilir, kapatılana kadar her sayfada durur
const OLMADI = 'Site bu değişikliği işleyemedi.';
async function sonucBak() {
  const { izlenen = {}, anahtar = '' } = await depo.get(['izlenen', 'anahtar']), idler = Object.keys(izlenen).slice(0, 100);
  if (!idler.length) return;
  const s = await fetch(`${ADRES}/sonuc`, { method: 'POST', headers: { 'X-FDG': anahtar || '1' }, body: JSON.stringify({ idler }) }).then(r => r.ok ? r.json() : null).catch(() => null);
  let kalan = 1;
  if (s) await sirayla(async () => {
    const { izlenen: iz = {} } = await depo.get('izlenen'), sorun = [...s.atlanan];
    for (const id of idler) {
      const [ad, zaman] = iz[id] || [];
      if (s.bekleyen.includes(id)) { if (Date.now() - zaman < 864e5) continue; sorun.push([ad, 'Site bir gündür işleyemedi.']); }
      delete iz[id];
    }
    kalan = Object.keys(iz).length;
    await depo.set({ izlenen: iz });
    if (sorun.length) await sorunEkle(sorun);
  });
  if (kalan) await chrome.alarms.create('sonuc', { delayInMinutes: s ? 2 : 15 });
}
async function sorunEkle(yeni) {
  const { sorun = [] } = await depo.get('sorun');
  const hepsi = [...new Map([...sorun, ...yeni].map(x => [x.join(), x])).values()].slice(-50);
  await depo.set({ sorun: hepsi });
  for (const s of [0, SAYFA]) await duyur({ is: 'sorun', sorun: hepsi }, s);
}

// "Tüm ilanlar" dosyası inince okunur ve siteyle karşılaştırılır; onaylanırsa site dosyayla eşitlenir.
const surdur = (is, sekme) => { const t = setInterval(chrome.runtime.getPlatformInfo, 2e4); is.catch(e => { console.warn(e); soyle('İlan dosyası okunamadı. Dosyayı yeniden indirip deneyin.', sekme); }).finally(() => clearInterval(t)); }; // uzun işte arka plan uyumasın
const diskten = async yol => (await fetch(yol.startsWith('blob:') ? yol : `file:///${encodeURI(yol.replace(/\\/g, '/').replace(/^\//, '')).replace(/#/g, '%23').replace(/\?/g, '%3F')}`)).blob();
const siteOku = async () => (await fetch(`${KURULUM || `${ADRES}/`}site.json`, { cache: 'no-store', signal: AbortSignal.timeout(8000) })).json();
// Sitedeki ilanlar, numarasıyla. Site okunamazsa null
const siteHali = async () => { try { return new Map((await siteOku()).filter(s => s.no).map(s => [s.no, s])); } catch { return null; } };

async function indi(id) {
  const [d] = await chrome.downloads.search({ id });
  if (!/\.zip$/i.test(d?.filename || '') || !/ilan|sahibinden/i.test(`${d.filename.split(/[\\/]/).pop()} ${d.url} ${d.finalUrl} ${d.referrer}`)) return;
  if (!await chrome.extension.isAllowedFileSchemeAccess()) return soyle('Site inen dosyayla eşitlenebilir. Bunun için eklentinin ayrıntılarında “Dosya URL\'lerine erişime izin ver” seçeneğini açın.', 0, true);
  await karsilastir(d.filename);
}

async function karsilastir(yol, sekme) {
  const zip = await diskten(yol), o = await FDGD.oku(zip).catch(e => { if (sekme) return null; throw e; });
  if (!o) return sekme && soyle('Bu, Sahibinden\'in ilan dosyası değil. Adı “TumIlanlar” ile başlayan zip dosyasını seçin.', sekme, true); // başka bir zip
  if (Date.now() - Date.parse(`${o.zaman}:00+03:00`) > 48 * 36e5) return soyle('Bu ilan dosyası eski. Siteyi eşitlemek için Sahibinden\'de yeni dosya oluşturun.', sekme, true);
  soyle('İlan dosyası siteyle karşılaştırılıyor.', sekme, true);
  for (const x of o.ilanlar) {
    x.foto = [];
    for (const g of x.gorseller) { const k = o.dizin.get(g); if (k) x.foto.push(await FDGD.ozet(await (await FDGD.al(zip, k)).arrayBuffer())); }
    if (x.foto.length < x.gorseller.length) throw new Error('Dosyada eksik fotoğraf var.');
  }
  const zaman = Date.parse(`${o.zaman}:00+03:00`), f = FDGD.esle(o.ilanlar, await siteOku(), zaman);
  const soru = { is: 'sor', toplam: o.ilanlar.length, yeni: f.yeni.map(x => x.baslik), degisen: f.degisen.length, kalkan: f.kalkan.map(s => s.ad) };
  await depo.set({ dosya: { yol, sekme, zaman, ilanlar: o.ilanlar, kalksin: f.kalkan.map(s => s.id), soru } });
  await duyur(soru, sekme);
}
async function vazgec() {
  const { dosya } = await depo.get('dosya');
  await depo.remove('dosya');
  await duyur({ is: 'kapat' });
  if (dosya && !dosya.sekme) await soyle('Dosyayı sonra yüklemek için tarayıcının üstündeki eklenti simgesine basın.');
}

async function esitle() {
  const { dosya } = await depo.get('dosya');
  if (!dosya) return;
  await depo.remove('dosya'); // öteki sekmede yeniden sorulmasın
  await soyle('Dosya siteye gönderiliyor.', dosya.sekme, true);
  const zip = await diskten(dosya.yol), { dizin } = await FDGD.oku(zip), sitede = new Set((await siteOku()).flatMap(s => s.foto)), gidecek = new Set();
  for (const x of dosya.ilanlar) {
    for (const [i, id] of x.foto.entries()) {
      if (sitede.has(id.slice(0, 10)) || gidecek.has(id)) continue;
      let b = await FDGD.al(zip, dizin.get(x.gorseller[i]));
      const bas = new Uint8Array(await b.slice(0, 3).arrayBuffer());
      if (b.size > 59e5 || bas[0] !== 0xff || bas[1] !== 0xd8) { // alıcının sınırına sığmayan ya da JPEG olmayan fotoğraf küçültülür
        const r = await createImageBitmap(b), o = Math.min(1, 2560 / Math.max(r.width, r.height)), t = new OffscreenCanvas(Math.round(r.width * o), Math.round(r.height * o));
        t.getContext('2d').drawImage(r, 0, 0, t.width, t.height); r.close();
        b = await t.convertToBlob({ type: 'image/jpeg', quality: .92 });
        x.foto[i] = await FDGD.ozet(await b.arrayBuffer());
      }
      await foto('readwrite', d => d.put(new Blob([b], { type: 'image/jpeg' }), x.foto[i]));
      gidecek.add(x.foto[i]);
    }
  }
  const ilanlar = dosya.ilanlar.map(({ gorseller, ...x }) => x);
  await sirayla(() => ekle({ tur: 'dosya', zaman: dosya.zaman, ilanlar, kalksin: dosya.kalksin, dosyalar: [...gidecek] }));
  await bitince(await gonder(), 'Dosya siteye gönderildi, birkaç dakika sürer.', dosya.sekme, true);
}


// Mağazasız kurulan eklenti kendiliğinden yenilenmez: yeni sürüm çıkınca simgede işaret durur, tıklanınca açılan sayfada (yukle.html) kurulum bağlantısı çıkar
async function goster() {
  const { yeniSurum, anahtarEski } = await depo.get(['yeniSurum', 'anahtarEski']), eski = yeniSurum && yeniSurum !== chrome.runtime.getManifest().version;
  await chrome.action.setBadgeText({ text: eski || anahtarEski ? '!' : '' });
  await chrome.action.setTitle({ title: anahtarEski ? 'Eklentinin siteyle bağlantısı yenilenmeli' : eski ? 'Eklentinin yeni sürümü var, kurmak için tıklayın' : 'Web sitesi güncel' });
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
    if (r.ok) { await depo.set({ anahtar }); await depo.remove('anahtarEski'); await goster(); gonder(); }
  }
  const { anahtar: var_, anahtarEski } = await depo.get(['anahtar', 'anahtarEski']);
  return !!var_ && !anahtarEski;
}

chrome.runtime.onMessage.addListener((m, kim, yanit) => {
  if (m.is === 'dosya') { yanit({}); surdur(m.evet ? esitle() : vazgec(), kim.url?.startsWith('chrome-extension:') ? SAYFA : 0); return; }
  if (m.is === 'yukle') { yanit({}); if (KURULUM) surdur(karsilastir(m.adres, SAYFA), SAYFA); return; }
  if (m.is === 'acildi') { yanit({}); const yer = kim.url?.startsWith('chrome-extension:') ? SAYFA : kim.tab?.id; depo.get(['dosya', 'sorun']).then(({ dosya, sorun }) => dosya?.soru && !dosya.sekme && yer !== SAYFA ? duyur(dosya.soru, yer) : sorun && duyur({ is: 'sorun', sorun }, yer)); return; }
  if (m.is === 'gorundu') { yanit({}); sirayla(() => depo.remove('sorun')); return; }
  if (m.is === 'bagla') bagla(m.anahtar).then(hazir => yanit({ hazir }), () => yanit({ hazir: false, tekrar: true }));
  else sirayla(() => mesaj(m, kim.tab?.id ?? 0)).catch(console.error).finally(() => yanit({}));
  return true;
});
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'gonder') return gonder(); if (a.name === 'sonuc') return sonucBak(); sirayla(temizle); surumBak(); });
chrome.runtime.onStartup.addListener(() => { gonder(); sonucBak(); surumBak(); });
chrome.downloads.onChanged.addListener(d => { if (KURULUM && d.state?.current === 'complete') surdur(indi(d.id)); });
chrome.action.onClicked.addListener(() => chrome.tabs.create({ url: 'yukle.html' }));
chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  chrome.alarms.create('temizle', { periodInMinutes: 720 });
  gonder();
  if (!KURULUM) return;
  surumBak();
  // Kurulum sayfası açıksa yenilenir ve bağlantıdaki anahtarı kendisi verir
  const s = await chrome.tabs.query({ url: `${KURULUM}*` });
  if (s.length) for (const t of s) chrome.tabs.reload(t.id); else if (reason === 'install') chrome.tabs.create({ url: KURULUM });
});
