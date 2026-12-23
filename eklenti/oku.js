// Emlakjet sayfalarını okur. Yalnız ofisin herkese açık sayfası ve ilanları; giriş gerekmez.
const SITE = 'https://www.emlakjet.com';
const OFIS = '/emlak-ofisleri/furkan-demir-gayrimenkul-1929520';
const metin = e => e?.textContent.replace(/\s+/g, ' ').trim() || '';
const sayi = s => Number(String(s).replace(/[^\d]/g, '')) || 0;
const bekle = ms => new Promise(r => setTimeout(r, ms));

async function sayfa(yol) {
  const r = await fetch(SITE + yol);
  if (r.status === 403 || r.status === 429) throw new Error('Emlakjet şu an izin vermedi. Biraz sonra tekrar deneyin.');
  if (!r.ok) throw new Error(`Emlakjet yanıt vermedi (${r.status}).`);
  return r.text();
}
const belge = html => new DOMParser().parseFromString(html, 'text/html');

export function kartlar(html) {
  const d = belge(html);
  const baslik = [...d.querySelectorAll('h2')].find(h => metin(h) === 'Tüm İlanlar');
  return {
    toplam: sayi(metin(baslik?.nextElementSibling)),
    ilanlar: [...d.querySelectorAll('li[data-listing-id]')].map(li => {
      // İndirimli ilanda önce yeni, sonra üstü çizili eski fiyat yazar
      const [fiyat, eski] = [...li.querySelectorAll('span')].filter(s => !s.children.length && /^[\d.]+ ₺$/.test(metin(s))).map(s => sayi(metin(s)));
      return { no: li.dataset.listingId, baslik: metin(li.querySelector('h3')), fiyat, eski, tarih: li.querySelector('time')?.dateTime };
    })
  };
}

// Bütün liste sayfaları. Sayı tutmazsa hata verir: eksik okunan liste yüzünden ilan kaldırılmasın.
export async function liste(ilerle) {
  const hepsi = new Map();
  let toplam = 0;
  for (let i = 1; i <= 40; i++) {
    const s = kartlar(await sayfa(i === 1 ? OFIS : `${OFIS}?sayfa=${i}`));
    if (i === 1) toplam = s.toplam;
    const once = hepsi.size;
    s.ilanlar.forEach(x => hepsi.set(x.no, x));
    ilerle(hepsi.size, toplam);
    if (hepsi.size >= toplam || hepsi.size === once) break;
    await bekle(400);
  }
  const ilanlar = [...hepsi.values()];
  if (!toplam || ilanlar.length !== toplam || ilanlar.some(x => !x.fiyat))
    throw new Error('Emlakjet listesi tam okunamadı. Hiçbir şey değiştirilmedi.');
  return ilanlar;
}

// Tek ilan: bilgi satırları sayfadan, konum sayfanın kendi verisinden
export function ayrinti(html, no) {
  const d = belge(html), alan = {};
  for (const dt of d.querySelectorAll('article dt')) {
    const dd = dt.nextElementSibling, ad = metin(dt);
    if (dd?.tagName !== 'DD' || !ad) continue;
    if (ad === 'Brüt / Net') {
      const p = [...dd.querySelectorAll('p')].map(metin);
      p.forEach((x, i) => { if (x === 'Brüt' || x === 'Net') alan[x] = p[i - 1]; });
    } else alan[ad] ??= metin(dd);
  }
  const ham = html.replace(/\\"/g, '"');
  const v = ham.slice(ham.indexOf(`"initialListing":{"id":"${no}"`));
  const al = re => v.match(re)?.[1];
  if (!v.startsWith('"initialListing"')) throw new Error(`${no} numaralı ilan okunamadı.`);
  return {
    alan,
    islem: al(/"transactionType":"(\w+)"/),
    il: al(/"city":\{[^}]*?"name":"([^"]+)"/),
    ilce: al(/"district":\{[^}]*?"name":"([^"]+)"/),
    mahalle: al(/"neighborhood":\{[^}]*?"name":"([^"]+)"/),
    yer: [Number(al(/"lat":([\d.]+)/)), Number(al(/"lng":([\d.]+)/))],
    m2: Number(al(/"grossArea":([\d.]+)/)) || 0
  };
}
export const ilan = async no => ayrinti(await sayfa(`/ilan/${no}`), no);

// Fotoğraflar Furkan'ın kendi dosyalarından gelir; Emlakjet görselleri eklentilere kapalı.
// Site en çok 1600 piksel gösterir; daha büyüğü yalnız yer kaplar
export async function kucult(dosya) {
  const b = await createImageBitmap(dosya).catch(() => { throw new Error(`${dosya.name} açılamadı`); });
  const k = Math.min(1, 1600 / Math.max(b.width, b.height));
  const c = new OffscreenCanvas(Math.round(b.width * k), Math.round(b.height * k));
  c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  b.close();
  return c.convertToBlob({ type: 'image/jpeg', quality: .85 });
}

// Emlakjet ile sitenin farkı. Başka kaynaktan alınan ilanlara dokunulmaz.
export function fark(emlakjet, site) {
  const bizde = new Map(site.filter(x => x.site === 'emlakjet').map(x => [x.no, x]));
  const orada = new Set(emlakjet.map(x => x.no));
  return {
    fiyat: emlakjet.filter(x => bizde.has(x.no) && bizde.get(x.no).fiyat !== x.fiyat).map(x => ({ ...x, eski: bizde.get(x.no).fiyat })),
    yeni: emlakjet.filter(x => !bizde.has(x.no)).sort((a, b) => b.no - a.no),
    foto: emlakjet.filter(x => bizde.get(x.no)?.ornek),
    kalkan: [...bizde.values()].filter(x => !orada.has(x.no))
  };
}
