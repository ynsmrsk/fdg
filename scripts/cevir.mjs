// Eklentiden gelen ilanı sitenin biçimine çevirir. Gelen her değer burada denetlenir.
import { VAL } from '../src/i18n.js';

const kucuk = s => s.toLocaleLowerCase('tr');
const BILINEN = Object.fromEntries(Object.keys(VAL).map(k => [kucuk(k), k]));
const ESLE = {
  'kombi doğalgaz': 'Kombi (doğalgaz)', 'ısıtma yok': 'Yok', 'kat mülkiyeti': 'Kat mülkiyetli', 'kat irtifakı': 'Kat irtifaklı',
  'kiracı oturuyor': 'Kiracılı', 'mülk sahibi oturuyor': 'Mülk sahibi', 'krediye uygun': 'Evet', 'krediye uygun değil': 'Hayır',
  'düz giriş (zemin)': 'Zemin', 'giriş katı': 'Zemin', 'konut imarlı': 'Konut', 'açık & kapalı otopark': 'Açık ve kapalı otopark', 'zemin kat': 'Zemin', 'isıtma sistemi yok': 'Yok', 'ısıtma sistemi yok': 'Yok'
};
export const duz = s => {
  const v = String(s).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
  return ESLE[kucuk(v)] || BILINEN[kucuk(v)] || v;
};
const sayi = s => Number(String(s ?? '').replace(/[^\d]/g, '')) || undefined;

// Site alanı: Emlakjet satırı
const METIN = {
  binaYasi: 'Bina Yaşı', isitma: 'Isıtma Tipi', mutfak: 'Mutfak', balkon: 'Balkon', asansor: 'Asansör', otopark: 'Otopark', esya: 'Eşya Durumu',
  kullanim: 'Kullanım Durumu', site: 'Site İçerisinde', tapu: 'Tapu Durumu', takas: 'Takas'
};
const SAYI = { katSayisi: 'Kat Sayısı', banyo: 'Banyo Sayısı', aidat: 'Aidat', depozito: 'Depozito' };

const TUR = [
  [/arsa|tarla|bağ|bahçe|zeytin|imarlı|arazi/, 'Arsa'], [/villa|müstakil|yazlık|köşk|çiftlik/, 'Villa'],
  [/dükkan|mağaza|depo|ofis|büro|iş ?yeri|atölye|fabrika|ticari/, 'İşyeri'], [/daire|rezidans|dubleks/, 'Daire']
];
const IMAR = [[/zeytin/, 'Zeytinlik'], [/tarla/, 'Tarla'], [/bağ|bahçe/, 'Bağ ve bahçe'], [/ticar/, 'Konut ve ticari'], [/konut/, 'Konut']];

export function cevir(x, id) {
  const hata = m => { throw new Error(`${x?.no}: ${m}`); };
  if (!/^\d{6,12}$/.test(x?.no)) hata('ilan numarası geçersiz');
  const a = x.alan && typeof x.alan === 'object' ? x.alan : hata('bilgiler eksik');
  const kategori = kucuk(String(a.Kategori || ''));
  const tur = TUR.find(([re]) => re.test(kategori))?.[1] || hata(`emlak türü tanınmadı: ${kategori}`);
  const durum = { sale: 'satilik', rent: 'kiralik' }[x.islem] || hata('satılık mı kiralık mı belli değil');
  if (!Number.isSafeInteger(x.fiyat) || x.fiyat <= 0) hata('fiyat geçersiz');
  if (!/^\d{4}-\d{2}-\d{2}/.test(x.tarih)) hata('tarih geçersiz');
  if (!x.il || !x.ilce || !x.mahalle) hata('konum eksik');

  const l = {
    id, kaynak: { site: 'emlakjet', no: x.no }, durum, tur, fiyat: x.fiyat,
    ...x.eski > x.fiyat && { eskiFiyat: x.eski },
    il: duz(x.il), ilce: duz(x.ilce), mahalle: duz(x.mahalle).replace(/ (Mahallesi|Mah\.?|Köyü)$/, ''), tarih: x.tarih.slice(0, 10)
  };
  if (/^\d\+\d$/.test(a['Oda Sayısı'])) l.oda = a['Oda Sayısı'];
  l.brut = sayi(a['Brüt']) || sayi(Math.round(x.m2)) || hata('metrekare yok');
  if (sayi(a.Net)) l.net = sayi(a.Net);
  if (tur !== 'Arsa' && a['Bulunduğu Kat']) l.kat = a['Bulunduğu Kat'].match(/^(\d+)\. ?Kat$/i)?.[1] || duz(a['Bulunduğu Kat']);
  for (const [k, ad] of Object.entries(SAYI)) if (sayi(a[ad])) l[k] = sayi(a[ad]);
  for (const [k, ad] of Object.entries(METIN)) if (a[ad]) l[k] = duz(a[ad]);
  const kredi = duz(a['Krediye Uygunluk'] || '');
  if (kredi === 'Evet' || kredi === 'Hayır') l.kredi = kredi;
  if (tur === 'Arsa') l.imar = IMAR.find(([re]) => re.test(kategori))?.[1] || 'Diğer';
  l.baslik = basliklar(x, l);
  return l;
}

// Türkçe başlık Furkan'ın yazdığı; diğer dillerde ilanın bilgilerinden kurulur
export function basliklar(x, l) {
  const tr = duz2(x.baslik).replace(/^Furkan Demir['’]?den\s+/i, '').replace(/\bM2\b/gi, 'm²').replace(/'/g, '’');
  const satilik = l.durum === 'satilik', yer = `${l.mahalle}, ${l.ilce}`;
  const ne = l.tur === 'Arsa' ? [`${l.brut.toLocaleString('en')} m² ${IMAR_AD[l.imar][0]}`, `${IMAR_AD[l.imar][1]} ${l.brut.toLocaleString('en')} م²`]
    : [[l.oda, TUR_AD[l.tur][0]].filter(Boolean).join(' '), [TUR_AD[l.tur][1], l.oda].filter(Boolean).join(' ')];
  const en = `${ne[0]} for ${satilik ? 'sale' : 'rent'} in ${yer}`;
  return { tr: tr || `${l.mahalle} ${satilik ? 'satılık' : 'kiralık'} ${kucuk(l.tur)}`, en: en[0].toUpperCase() + en.slice(1), ar: `${ne[1]} ${satilik ? 'للبيع' : 'للإيجار'} في ${ar(l.mahalle)}، ${ar(l.ilce)}` };
}
const AR = {
  Kayacık: 'كاياجيك', '4 Temmuz': '4 تموز', 'Karamürsel': 'كارامورسيل', 'Altınova': 'ألتين أوفا', 'Çiftlikköy': 'جيفتليك كوي',
  'Başiskele': 'باشيسكله', 'Gölcük': 'غولجوك', 'İzmit': 'إزميت', Yalova: 'يالوفا'
};
const ar = ad => AR[ad] || ad;
const duz2 = s => String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 140);
const TUR_AD = { Daire: ['apartment', 'شقة'], Villa: ['villa', 'فيلا'], 'İşyeri': ['commercial unit', 'محل تجاري'] };
const IMAR_AD = {
  Konut: ['residential land', 'أرض سكنية'], Tarla: ['farmland', 'أرض زراعية'], Zeytinlik: ['olive grove', 'بستان زيتون'],
  'Bağ ve bahçe': ['garden plot', 'أرض بستان'], 'Konut ve ticari': ['mixed-use land', 'أرض سكنية تجارية'], 'Diğer': ['land', 'أرض']
};

// İngilizce ve Arapçada Türkçe kalacak değerler
export const cevirisiz = l => ['binaYasi', 'isitma', 'mutfak', 'balkon', 'asansor', 'otopark', 'esya', 'kullanim', 'site', 'tapu', 'imar']
  .map(k => l[k]).filter(v => v && !VAL[v] && !/^[\d\s–-]+$/.test(v));
