// Sahibinden'deki değerleri ve başlıkları sitenin diline çevirir.
import { VAL, MAHALLE } from '../src/i18n.js';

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

// Türkçe başlık Furkan'ın yazdığı; diğer dillerde ilanın bilgilerinden kurulur
export function basliklar(x, l) {
  const tr = cumle(duz2(x.baslik).replace(/^Furkan ?Dem[iİ]r(['’]?den)?\s+/i, ''), [l.mahalle, l.ilce]).replace(/\bM2\b/gi, 'm²').replace(/'/g, '’');
  const satilik = l.durum === 'satilik', yer = `${l.mahalle}, ${l.ilce}`, tur = VAL[l.cins] ? [VAL[l.cins][0].toLowerCase(), VAL[l.cins][1]] : TUR_AD[l.tur];
  const ne = l.tur === 'Arsa' ? [`${l.brut.toLocaleString('en')} m² ${IMAR_AD[l.imar][0]}`, `${IMAR_AD[l.imar][1]} ${l.brut.toLocaleString('en')} م²`]
    : [[l.oda, tur[0]].filter(Boolean).join(' '), [tur[1], l.oda].filter(Boolean).join(' ')];
  const en = `${ne[0]} for ${satilik ? 'sale' : 'rent'} in ${yer}`;
  return { tr: tr || `${l.mahalle} ${satilik ? 'satılık' : 'kiralık'} ${kucuk(l.cins || l.tur)}`, en: en[0].toUpperCase() + en.slice(1), ar: `${ne[1]} ${satilik ? 'للبيع' : 'للإيجار'} في ${ar(l.mahalle)}، ${ar(l.ilce)}` };
}
// BÜYÜK HARFLE yazılmış metni okunur hâle getirir; yer adları büyük harfle başlar
const ADLAR = ['Karamürsel', 'Kocaeli', 'Yalova', 'Altınova', 'Çiftlikköy', 'Gölcük', 'Başiskele', 'İzmit', 'İstanbul', 'Beylikdüzü', 'Osmangazi', 'İznik', 'Kumyalı', 'Yalakdere', 'Donanma', 'Doğakent', 'Gazanferkent', 'Kalıcı Konutlar', 'Mercan Konakları', 'Deniz İstanbul', ...Object.keys(MAHALLE).filter(m => !/^(Sahil|Merkez|Konutlar)$/.test(m))];
export function cumle(s, yerler = []) {
  if (s !== s.toLocaleUpperCase('tr')) return s;
  let v = kucuk(s).replace(/\bm2\b/g, 'm²').replace(/\bd-100\b/g, 'D-100');
  for (const ad of [...ADLAR, ...yerler]) v = v.replace(new RegExp(`(?<![\\p{L}\\d])${RegExp.escape(kucuk(ad))}(?![\\p{L}])`, 'gu'), ad);
  return v.replace(/\p{L}/u, h => h.toLocaleUpperCase('tr')).replace(/^(\d\S*\s)(\p{L})/u, (_, a, h) => a + h.toLocaleLowerCase('tr'));
}
const AR = {
  Kayacık: 'كاياجيك', '4 Temmuz': '4 تموز', 'Karamürsel': 'كارامورسيل', 'Altınova': 'ألتين أوفا', 'Çiftlikköy': 'جيفتليك كوي',
  Avcıköy: 'أفجي كوي', Tepeköy: 'تبه كوي', Dereköy: 'دره كوي', Donanma: 'دونانما', Çamdibi: 'جامديبي', Akçat: 'أكجات', Subaşı: 'سوباشي', Ereğli: 'أرغلي', Kızderbent: 'كيزدربنت', İhsaniye: 'إحسانية', Çamçukur: 'جام جوقور', Oluklu: 'أولوكلو', Marmara: 'مرمرة', Hürriyet: 'حريت', Sahil: 'ساحل', Beylikdüzü: 'بيليك دوزو',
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
export const cevirisiz = l => ['cins', 'binaYasi', 'isitma', 'mutfak', 'balkon', 'asansor', 'otopark', 'esya', 'kullanim', 'site', 'tapu', 'imar']
  .map(k => l[k]).filter(v => v && !VAL[v] && !/^[\d\s–-]+$/.test(v));
