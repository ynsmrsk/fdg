// Sahibinden'deki alanları sitenin biçimine çevirir. Dışa aktarma dosyası ve düzenleme sayfası aynı alan adlarını kullanır.
import { duz } from './cevir.mjs';
import { OZ } from './ozellikler.mjs';

// Siteye alınmayan ilan. neden: Furkan'a eklentide gösterilen kısa açıklama
export const ret = (hata, neden) => Object.assign(new Error(hata), { neden });

export const sayi = s => Number(String(s ?? '').replace(/\D/g, '')) || undefined;

// Sitedeki dört türden hangisi. Konutun burada olmayanı daire sayılır; asıl türü (cins) sayfada yazar
const TUR = { Arsa: 'Arsa', 'İş Yeri': 'İşyeri', Bina: 'İşyeri', 'Turistik Tesis': 'İşyeri', Konut: 'Daire' };
const EV = /^(Villa|Müstakil Ev|Yazlık|Çiftlik Evi|Köşk & Konak|Yalı|Prefabrik Ev)$/;
const YAPI = {
  isitma: 'Isıtma', mutfak: 'Mutfak', balkon: 'Balkon', asansor: 'Asansör', otopark: 'Otopark', kullanim: 'Kullanım Durumu', site: 'Site İçerisinde', tapu: 'Tapu Durumu'
};

// Sitedeki alan → Sahibinden'deki adları
export const ETIKET = {
  oda: ['Oda Sayısı'], brut: ['m² (Brüt)', 'm²'], net: ['m² (Net)'], kat: ['Bulunduğu Kat'], katSayisi: ['Kat Sayısı'], binaYasi: ['Bina Yaşı'], banyo: ['Banyo Sayısı'], esya: ['Eşyalı'],
  aidat: ['Aidat (TL)'], depozito: ['Depozito (TL)'], kredi: ['Krediye Uygunluk', 'Krediye Uygun'], imar: ['İmar Durumu'], ...Object.fromEntries(Object.entries(YAPI).map(([ad, alan]) => [ad, [alan]]))
};

export function alanlar(x) {
  const o = x['Özellikler'] || {}, k = x.Kategoriler.split(', '), [il, ilce, mah] = x.Adres.split(' / ');
  const tur = k[1] === 'Konut' && EV.test(k[3]) ? 'Villa' : TUR[k[1]], devren = k.some(s => /^Devren /.test(s)), kira = k.some(s => /Kiralık/.test(s));
  if (!tur) throw ret(`Tür tanınmadı: ${x.Kategoriler}`, 'Bu ilan türü sitede yok.');
  if (k.some(s => /Günlük/.test(s))) throw ret(`Günlük kiralık sitede gösterilmiyor: ${x['Başlık']}`, 'Günlük kiralıklar sitede gösterilmiyor.'); // sitede kira aylıktır
  const cins = duz(devren ? 'Devren işyeri' : k[1] === 'Konut' ? k[3] || tur : k[1] === 'Bina' || k[1] === 'Turistik Tesis' ? k[1] : tur);
  const l = { durum: kira ? 'kiralik' : 'satilik', tur, fiyat: sayi(x.Fiyat), il, ilce, mahalle: duz(mah).replace(/ (Mh|Mah|Bld)\.$/, '') };
  if (cins !== tur) l.cins = cins;
  if (!l.fiyat) throw ret(`Fiyat yok: ${x['Başlık']}`, 'Fiyatı yok.');
  if (o['Oda Sayısı']) l.oda = o['Oda Sayısı'];
  l.brut = sayi(o['m² (Brüt)'] || o['m²']);
  if (sayi(o['m² (Net)'])) l.net = sayi(o['m² (Net)']);
  if (o['Bulunduğu Kat']) l.kat = duz(o['Bulunduğu Kat']);
  if (sayi(o['Kat Sayısı'])) l.katSayisi = sayi(o['Kat Sayısı']);
  if (o['Bina Yaşı']) l.binaYasi = duz(o['Bina Yaşı'].replace(' arası', ''));
  for (const [ad, alan] of Object.entries(YAPI)) if (o[alan] && !(tur === 'İşyeri' && ad === 'mutfak')) l[ad] = duz(o[alan]);
  if (sayi(o['Banyo Sayısı'])) l.banyo = sayi(o['Banyo Sayısı']);
  if (o['Eşyalı']) l.esya = /^(true|Evet)$/.test(o['Eşyalı']) ? 'Eşyalı' : 'Eşyasız';
  if (sayi(o['Aidat (TL)'])) l.aidat = sayi(o['Aidat (TL)']);
  if (sayi(o['Depozito (TL)'])) l.depozito = sayi(o['Depozito (TL)']);
  const kredi = (o['Krediye Uygunluk'] || o['Krediye Uygun'] || '').trim();
  if (l.durum === 'satilik' && /^(Evet|Hayır)$/.test(kredi)) l.kredi = kredi;
  if (tur === 'Arsa') l.imar = { Tarla: 'Tarla', Konut: 'Konut', 'Bağ & Bahçe': 'Bağ ve bahçe', 'Ticari + Konut': 'Konut ve ticari' }[o['İmar Durumu']] || 'Diğer';
  const grup = { tr: {}, en: {}, ar: {} };
  for (const [ad, satirlar] of OZ) {
    // Uzun listeler okunmaz; önemliler öndedir, sekizden sonrası yazılmaz
    const var_ = satirlar.filter(([alan, , , , kosul]) => alan.split('|').some(a => String(o[a] ?? '').trim() === 'Evet') && (!kosul || kosul(l, o))).slice(0, 8);
    if (!var_.length) continue;
    const buyuk = (s, dil) => s[0].toLocaleUpperCase(dil) + s.slice(1);
    grup.tr[ad[0]] = var_.map(s => s[1]).join(', ');
    grup.en[ad[1]] = buyuk(var_.map(s => s[2]).join(', '), 'en');
    grup.ar[ad[2]] = var_.map(s => s[3]).join('، ');
  }
  if (Object.keys(grup.tr).length) l.ozellikler = grup;
  return l;
}
