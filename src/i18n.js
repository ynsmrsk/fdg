import { noun } from './scripts/filter.js';
import MAHALLE from './data/mahalle.json' with { type: 'json' };

export const LANGS = { tr: 'Türkçe', en: 'English', ar: 'العربية' };
export const LOCALE = { tr: 'tr-TR', en: 'en-GB', ar: 'ar-u-nu-latn' };

// Adres parçaları: Türkçe adresler Türkçe, diğer diller İngilizce
const SLUG_EN = { ilanlar: 'listings', satilik: 'for-sale', kiralik: 'for-rent', daire: 'apartments', villa: 'villas', arsa: 'land', isyeri: 'commercial', ilan: 'listing', favoriler: 'favourites', gizlilik: 'privacy', hakkimizda: 'about', kayacik: 'kayacik', '4temmuz': '4-temmuz', koyler: 'villages', yalova: 'altinova-yalova', basiskele: 'basiskele' };
const SLUG = { tr: { ...Object.fromEntries(Object.keys(SLUG_EN).map(k => [k, k])), '4temmuz': '4-temmuz', yalova: 'altinova-yalova' }, en: SLUG_EN, ar: SLUG_EN };
export const TURLER = { daire: 'Daire', villa: 'Villa', arsa: 'Arsa', isyeri: 'İşyeri' };
export const turKey = tur => Object.keys(TURLER).find(k => TURLER[k] === tur);

// Sayfa anahtarından adres: { durum, tur, bolge } ilan listesi, { id } ilan, 'favoriler', 'gizlilik', 'hakkimizda', 'home'
export function href(lang, page = 'home') {
  const s = SLUG[lang], parts = [lang === 'tr' ? '' : lang];
  if (page.id) parts.push(s.ilan, page.id);
  else if (typeof page === 'string') parts.push(s[page]); // ana sayfanın parçası yoktur
  else parts.push(page.durum ? s[page.durum] : s.ilanlar, page.tur && s[page.tur], page.bolge && s[page.bolge]);
  return parts.filter(Boolean).map(p => '/' + p).join('') + '/';
}

export const UI = {
  tr: {
    brand: 'Furkan Demir', brand2: 'Gayrimenkul',
    desc: 'Karamürsel’de satılık ve kiralık daire, villa, arsa ve işyeri ilanları. Haritada bakın, filtreleyin, arayın ya da WhatsApp’tan yazın.',
    listings: 'İlanlar', favs: 'Favoriler', contact: 'İletişim', all: 'Tümü', areas: 'Bölgeler', menu: 'Ana menü',
    satilik: 'Satılık', kiralik: 'Kiralık', closed: { satilik: 'Satıldı', kiralik: 'Kiralandı' },
    sf: { what: 'Mülk', where: 'Nerede? Örn. Kayacık', write: 'Yazın', stars: ['104 yorum', 'Google 5★'], send: 'WhatsApp’tan gönder', kinds: ['Daire', 'Villa', 'Arsa', 'İşyeri'], deal: ['Satmak', 'Kiraya vermek'], msg: (k, d, w) => `Merhaba, ${w} bölgesindeki ${k} mülkümü ${d} istiyorum.` }, arsaRow: 'Arsa ve tarla', n: { other: 'ilan' }, perMonth: '/ ay',
    tur: { daire: 'Daire', villa: 'Villa', arsa: 'Arsa', isyeri: 'İşyeri' },
    place: 'Karamürsel', near: ', yakın çevre dahil', homeTitle: 'Karamürsel satılık ve kiralık daire, villa, arsa', listWord: 'ilanları', lists: 'Diğer ilan listeleri', listDesc: 'Fotoğraflara ve haritaya bakın, arayın ya da WhatsApp’tan yazın.', points: 'Öne çıkanlar',
    about: 'Karamürsel’de satılık ve kiralık daire, villa, arsa ve işyeri. Beğendiğiniz ilan için arayın ya da WhatsApp’tan yazın.',
    phone: 'Telefon', address: 'Adres', call: 'Ara', officeMap: 'Ofisin haritadaki yeri', openMap: 'Haritada aç',
    filter: 'Filtrele', sort: 'Sırala', category: 'Kategori', area: 'Bölge', price: 'Fiyat (TL)', rooms: 'Oda Sayısı', bar: { tur: 'Emlak tipi', oda: 'Oda', bolge: 'Bölge', fiyat: 'Fiyat' },
    min: 'En az', max: 'En çok', clear: 'Temizle', close: 'Kapat', show: '{n} ilanı görüntüle', none: 'Uygun ilan yok',
    noMatch: 'Bu seçimlere uygun ilan yok.', resetFilters: 'Filtreleri temizle', map: 'Harita', mapLabel: 'Haritada ilanlar', closeCard: 'Kartı kapat',
    sorts: { yeni: 'Önce en yeni', artan: 'Önce en düşük fiyat', azalan: 'Önce en yüksek fiyat' },
    rooms4: '4+1 ve üzeri', isNew: 'Yeni', down: 'Fiyatı düştü', photo: 'fotoğraf', photos: n => `${n} fotoğraf`,
    prev: 'Önceki fotoğraf', next: 'Sonraki fotoğraf', addFav: 'Favorilere ekle', save: 'Kaydet', saved: 'Kaydedildi', share: 'Paylaş',
    copied: 'Bağlantı kopyalandı', noShare: 'Paylaşım kapalı', street: 'Sokak görünümü', streetTip: 'çevresi, tam adres değil',
    perM2: 'm² başına', features: 'Özellikler', location: 'Konum', similar: 'Benzer ilanlar', photosLabel: 'Fotoğraflar', carousel: 'fotoğraf dizisi',
    locText: (m, i, il, tam) => `${m} Mahallesi, ${i} / ${il}${tam ? '' : '. Tam adres görüşmede paylaşılır.'}`, route: 'Yol tarifi', mah: 'Mah.',
    wa: (t, no, url) => `İlan ${no} hakkında bilgi almak istiyorum: ${url}`,
    compare: 'Karşılaştır', cmpThis: 'Başka ilanla karşılaştır', onSah: 'Sahibinden’de gör', cmpHow: ['İki ilan seçin', 'Bir ilan daha seçin', 'Başka ilan ekleyin', '4 ilan seçildi'], cmpAdd: 'Ekle', cmpDrop: 'Çıkar', cmpSeenTab: 'Son baktıklarınız', cmpKinds: { 'satilik-ev': 'Satılık ev', 'kiralik-ev': 'Kiralık ev', 'satilik-arsa': 'Satılık arsa', 'kiralik-arsa': 'Kiralık arsa', 'satilik-isyeri': 'Satılık işyeri', 'kiralik-isyeri': 'Kiralık işyeri' }, want: ['Aradığınızı bulamadınız mı?', 'Uygun ilan gelince WhatsApp’tan haber verelim.', 'Gelince haber ver'], wantMsg: 'Merhaba, şöyle bir ilan arıyorum: {s}. Uygun bir ilan gelince haber verir misiniz?', wantAny: 'Merhaba, ilan arıyorum. Yeni ilan gelince haber verir misiniz?', favAdded: 'Favorilere eklendi', cmpSeen: 'Son baktığınız {n} ilanı karşılaştırın', cmpSub: 'Hepsi yan yana', noFavs: 'Henüz favori yok. Bir ilanın kalbine basınca burada görünür.', seeListings: 'İlanlara bak',
    floor: k => /^\d+$/.test(k) ? `${k}. kat` : k.toLocaleLowerCase('tr'),
    reviews: 'Google’da 104 yorumda 5 yıldız', team: 'Danışmanlar', served: 'Hizmet bölgeleri',
    areasText: 'Karamürsel (Kayacık, 4 Temmuz ve köyler), Altınova, Çiftlikköy, Başiskele, Gölcük ve İzmit',
    sell: 'Mülkünüzü satmak veya kiralamak mı istiyorsunuz?', sellWa: 'Merhaba, mülkümü satmak/kiralamak istiyorum.',
    openDoc: 'Belgeyi büyüt', licence: 'Taşınmaz Ticareti Yetki Belgesi', licenceNo: 'Yetki belgesi no', store: 'Sahibinden Kurumsal Mağaza', storeNote: 'Kurumsal mağaza', hepsi: 'Hepsiemlak Kurumsal Üyelik',
    sellMenu: 'Mülkünüzü ilana koyun', sellBtn: 'Mülkünü sat', callUs: 'Telefonla ara', notFound: 'Bu sayfa bulunamadı', home: 'Ana sayfa', lang: 'Dil',
    aboutUs: 'Hakkımızda', abt: {
      h: ['Karamürsel’de', 'gayrimenkul ofisiniz'], lead: '4 Temmuz Mahallesi’ndeki ofisimizde satılık ve kiralık daire, villa, arsa ve işyerleriyle ilgileniyoruz.',
      tour: 'Karamürsel’in havadan görünüşü', door: 'Ofisimizin önü', bay: 'Karamürsel’in evleri ve körfez', words: 'Mülkünüzü emanet etmeden önce okuyun', prev: 'Önceki yorum', next: 'Sonraki yorum', hold: 'Yorumların akışını durdur', count: n => `Google’da ${n} yorum`, did: { satti: 'Evini sattı', kirayaverdi: 'Evini kiraya verdi', aldi: 'Ev aldı', arsa: 'Arsa aldı', kiraladi: 'Ev kiraladı' }, read: 'Tamamını oku', all: 'Google’da gör',
      // Mektup. Dayanağı: yayındaki ilanlar, ofisin Armut ve Endeksa'da kendini anlatışı, tamirat ve satış sonrası desteği anlatan Google yorumları
      letter: (n, here) => [`Karamürsel’i sokak sokak tanıyoruz. Bugün yayında olan ${n} ilanın ${here} tanesi burada: Kayacık’ta deniz gören daireler de var, Kızderbent’te arsalar da.`, 'Mülkünüzü bize emanet ettiğinizde tapudaki işlemleri biz takip ederiz. Şehir dışındaysanız kiralık evinizin tamiratıyla da ilgileniriz. İş bittikten sonra da aklınıza bir şey takılırsa bizi arayın.'],
      job: { sahip: 'Ofis sahibi', danisman: 'Gayrimenkul danışmanı' }, ask: ad => `Merhaba, ${ad} ile görüşmek istiyorum.`, people: 'Ekibimiz', visit: 'Ofisimize gelin'
    },
    privacy: 'Gizlilik', privacyTitle: 'Gizlilik ve KVKK aydınlatma metni', formNote: 'Yazdıklarınız sitede kaydedilmez.'
  },
  en: {
    brand: 'Furkan Demir', brand2: 'Real Estate',
    desc: 'Apartments, villas, land and commercial property for sale and rent in Karamürsel, Kocaeli. Browse on the map, filter, call or message on WhatsApp.',
    listings: 'Listings', favs: 'Favourites', contact: 'Contact', all: 'All', areas: 'Areas', menu: 'Main menu',
    satilik: 'For sale', kiralik: 'For rent', closed: { satilik: 'Sold', kiralik: 'Rented' },
    sf: { what: 'Property', where: 'Where? E.g. Kayacık', write: 'Message', stars: ['104 reviews', 'Google 5★'], send: 'Send on WhatsApp', kinds: ['Apartment', 'Villa', 'Land', 'Shop'], deal: ['Sell', 'Rent out'], msg: (k, d, w) => `Hello, I’d like to ${d} my ${k} in ${w}.` }, arsaRow: 'Land and fields', n: { one: 'listing', other: 'listings' }, perMonth: '/ month',
    tur: { daire: 'Apartments', villa: 'Villas', arsa: 'Land', isyeri: 'Commercial' },
    place: 'Karamürsel', near: ' and nearby', homeTitle: 'Property for sale and rent in Karamürsel, Kocaeli', lists: 'More listings', listDesc: 'See photos and the map, then call or message us on WhatsApp.', points: 'Highlights',
    about: 'Apartments, villas, land and commercial property for sale and rent in Karamürsel. Call or message us on WhatsApp about any listing.',
    phone: 'Phone', address: 'Address', call: 'Call', officeMap: 'Office location on the map', openMap: 'Open in Maps',
    filter: 'Filters', sort: 'Sort', category: 'Category', area: 'Area', price: 'Price (TL)', rooms: 'Rooms', bar: { tur: 'Type', oda: 'Rooms', bolge: 'Area', fiyat: 'Price' },
    min: 'Min', max: 'Max', clear: 'Clear', close: 'Close', show: 'Show {n} {w}', none: 'No matching listings',
    noMatch: 'No listings match these filters.', resetFilters: 'Clear filters', map: 'Map', mapLabel: 'Listings on the map', closeCard: 'Close card',
    sorts: { yeni: 'Newest first', artan: 'Lowest price first', azalan: 'Highest price first' },
    rooms4: '4+1 and more', isNew: 'New', down: 'Price drop', photo: 'photo', photos: n => `${n} photos`,
    prev: 'Previous photo', next: 'Next photo', addFav: 'Add to favourites', save: 'Save', saved: 'Saved', share: 'Share',
    copied: 'Link copied', noShare: 'Sharing is unavailable', street: 'Street View', streetTip: 'area, not the exact address',
    perM2: 'per m²', features: 'Features', location: 'Location', similar: 'Similar listings', photosLabel: 'Photos', carousel: 'carousel',
    locText: (m, i, il, tam) => `${m}, ${i} / ${il}${tam ? '' : '. The exact address is shared when you get in touch.'}`, route: 'Directions', mah: '',
    wa: (t, no, url) => `I’d like more information about listing ${no}: ${url}`,
    compare: 'Compare', cmpThis: 'Compare with another listing', onSah: 'View on Sahibinden', cmpHow: ['Choose two listings', 'Choose one more listing', 'Add more listings', '4 listings chosen'], cmpAdd: 'Add', cmpDrop: 'Remove', cmpSeenTab: 'Recently viewed', cmpKinds: { 'satilik-ev': 'Homes for sale', 'kiralik-ev': 'Homes for rent', 'satilik-arsa': 'Land for sale', 'kiralik-arsa': 'Land for rent', 'satilik-isyeri': 'Shops for sale', 'kiralik-isyeri': 'Shops for rent' }, want: ['Not what you’re looking for?', 'We’ll message you on WhatsApp when one comes in.', 'Notify me'], wantMsg: 'Hello, I’m looking for: {s}. Could you let me know when a match comes in?', wantAny: 'Hello, I’m looking for a property. Could you let me know about new listings?', favAdded: 'Saved to favourites', cmpSeen: 'Compare the last {n} listings you viewed', cmpSub: 'All side by side', noFavs: 'No favourites yet. Tap the heart on a listing to save it here.', seeListings: 'Browse listings',
    floor: k => /^\d+$/.test(k) ? `floor ${k}` : ({ Zemin: 'ground floor', 'Yüksek giriş': 'raised ground floor', 'Bahçe katı': 'garden floor', 'Çatı katı': 'top floor', 'Müstakil': 'detached' }[k] || k),
    reviews: '5 stars from 104 reviews on Google', team: 'Advisors', served: 'Areas we cover',
    areasText: 'Karamürsel (Kayacık, 4 Temmuz and the villages), Altınova, Çiftlikköy, Başiskele, Gölcük and İzmit',
    sell: 'Want to sell or rent out your property?', sellWa: 'Hello, I’d like to sell/rent out my property.',
    openDoc: 'Enlarge document', licence: 'Real estate trade licence', licenceNo: 'Licence no.', store: 'Sahibinden corporate member', storeNote: 'Corporate member', hepsi: 'Hepsiemlak corporate member',
    sellMenu: 'List your property', sellBtn: 'Sell your property', callUs: 'Call us', notFound: 'Page not found', home: 'Home', lang: 'Language',
    aboutUs: 'About us', abt: {
      h: ['Karamürsel’s', 'real estate office'], lead: 'From our office in the 4 Temmuz neighbourhood we handle apartments, villas, land and commercial property for sale and rent.',
      tour: 'Karamürsel from the air', door: 'The front of our office', bay: 'Karamürsel’s homes and the gulf', words: 'Read this before you list your property', prev: 'Previous review', next: 'Next review', hold: 'Pause the moving reviews', count: n => `${n} reviews on Google`, did: { satti: 'Sold a home', kirayaverdi: 'Rented out a home', aldi: 'Bought a home', arsa: 'Bought land', kiraladi: 'Rented a home' }, read: 'Read it all', all: 'See on Google',
      letter: (n, here) => [`We know Karamürsel street by street. Of the ${n} listings we have today, ${here} are right here, from sea-view apartments in Kayacık to land in Kızderbent.`, 'When you leave your property with us, we follow the title deed work for you. If you live out of town, we also see to repairs in the home you rent out. And once it is all done, you can still call us with any question.'],
      job: { sahip: 'Office owner', danisman: 'Property advisor' }, ask: ad => `Hello, I would like to speak with ${ad}.`, people: 'Our team', visit: 'Visit our office'
    },
    privacy: 'Privacy', privacyTitle: 'Privacy notice', formNote: 'What you type is not stored on the site.'
  },
  ar: {
    brand: 'فرقان دمير', brand2: 'للعقارات',
    desc: 'شقق وفلل وأراضٍ ومحلات للبيع والإيجار في كارامورسيل، كوجالي. تصفح على الخريطة، استخدم الفلاتر، اتصل أو راسلنا على واتساب.',
    listings: 'الإعلانات', favs: 'المفضلة', contact: 'اتصل بنا', all: 'الكل', areas: 'المناطق', menu: 'القائمة الرئيسية',
    satilik: 'للبيع', kiralik: 'للإيجار', closed: { satilik: 'تم البيع', kiralik: 'تم التأجير' },
    sf: { what: 'العقار', where: 'المكان، مثلاً Kayacık', write: 'راسلنا', stars: ['104 تقييمات', 'Google 5★'], send: 'إرسال عبر واتساب', kinds: ['شقة', 'فيلا', 'أرض', 'محل'], deal: ['بيع', 'تأجير'], msg: (k, d, w) => `مرحباً، أريد ${d} ${k} في ${w}.` }, arsaRow: 'أراضٍ وحقول', n: { few: 'إعلانات', many: 'إعلانًا', other: 'إعلان' }, perMonth: '/ شهرياً',
    tur: { daire: 'شقق', villa: 'فلل', arsa: 'أراضٍ', isyeri: 'محلات تجارية' },
    place: 'كارامورسيل', near: ' ومحيطها', homeTitle: 'عقارات للبيع والإيجار في كارامورسيل', lists: 'قوائم أخرى', listDesc: 'شاهد الصور والخريطة، ثم اتصل أو راسلنا على واتساب.', points: 'أبرز المزايا',
    about: 'شقق وفلل وأراضٍ ومحلات للبيع والإيجار في كارامورسيل. اتصل بنا أو راسلنا على واتساب بخصوص أي إعلان.',
    phone: 'الهاتف', address: 'العنوان', call: 'اتصال', officeMap: 'موقع المكتب على الخريطة', openMap: 'افتح في الخرائط',
    filter: 'تصفية', sort: 'ترتيب', category: 'الفئة', area: 'المنطقة', price: 'السعر (ليرة)', rooms: 'عدد الغرف', bar: { tur: 'النوع', oda: 'الغرف', bolge: 'المنطقة', fiyat: 'السعر' },
    min: 'الأدنى', max: 'الأعلى', clear: 'مسح', close: 'إغلاق', show: 'عرض {n} {w}', none: 'لا توجد إعلانات مطابقة',
    noMatch: 'لا توجد إعلانات تطابق هذه الفلاتر.', resetFilters: 'مسح الفلاتر', map: 'الخريطة', mapLabel: 'الإعلانات على الخريطة', closeCard: 'إغلاق البطاقة',
    sorts: { yeni: 'الأحدث أولاً', artan: 'الأقل سعراً أولاً', azalan: 'الأعلى سعراً أولاً' },
    rooms4: '4+1 وأكثر', isNew: 'جديد', down: 'انخفض السعر', photo: 'صورة', photos: n => `${n} صور`,
    prev: 'الصورة السابقة', next: 'الصورة التالية', addFav: 'أضف إلى المفضلة', save: 'حفظ', saved: 'محفوظ', share: 'مشاركة',
    copied: 'تم نسخ الرابط', noShare: 'المشاركة غير متاحة', street: 'التجوّل الافتراضي', streetTip: 'المنطقة وليس العنوان الدقيق',
    perM2: 'للمتر²', features: 'المزايا', location: 'الموقع', similar: 'إعلانات مشابهة', photosLabel: 'الصور', carousel: 'عرض الصور',
    locText: (m, i, il, tam) => `${m}، ${i} / ${il}${tam ? '' : '. نشارك العنوان الدقيق عند التواصل.'}`, route: 'الاتجاهات', mah: '',
    wa: (t, no, url) => `أريد معلومات عن الإعلان ${no}: ${url}`,
    compare: 'مقارنة', cmpThis: 'قارن مع إعلان آخر', onSah: 'عرض على Sahibinden', cmpHow: ['اختر إعلانين', 'اختر إعلانًا آخر', 'أضف إعلانات أخرى', 'تم اختيار 4 إعلانات'], cmpAdd: 'إضافة', cmpDrop: 'إزالة', cmpSeenTab: 'شاهدتها مؤخرًا', cmpKinds: { 'satilik-ev': 'منازل للبيع', 'kiralik-ev': 'منازل للإيجار', 'satilik-arsa': 'أراضٍ للبيع', 'kiralik-arsa': 'أراضٍ للإيجار', 'satilik-isyeri': 'محلات للبيع', 'kiralik-isyeri': 'محلات للإيجار' }, want: ['لم تجد ما تبحث عنه؟', 'سنخبرك عبر واتساب عند توفر إعلان مناسب.', 'أخبرني'], wantMsg: 'مرحبًا، أبحث عن: {s}. هل يمكنكم إخباري عند توفر إعلان مناسب؟', wantAny: 'مرحبًا، أبحث عن عقار. هل يمكنكم إخباري بالإعلانات الجديدة؟', favAdded: 'أُضيف إلى المفضلة', cmpSeen: 'قارن آخر {n} إعلانات شاهدتها', cmpSub: 'جنبًا إلى جنب', noFavs: 'لا توجد مفضلة بعد. اضغط على القلب في أي إعلان لحفظه هنا.', seeListings: 'تصفح الإعلانات',
    floor: k => /^\d+$/.test(k) ? `الطابق ${k}` : ({ Zemin: 'الطابق الأرضي', 'Yüksek giriş': 'طابق أرضي مرتفع', 'Bahçe katı': 'طابق الحديقة', 'Çatı katı': 'الطابق الأخير', 'Müstakil': 'مستقل' }[k] || k),
    reviews: '5 نجوم من 104 تقييمات على Google', team: 'المستشارون', served: 'المناطق التي نخدمها',
    areasText: 'كارامورسيل (كاياجيك و4 تموز والقرى)، ألتين أوفا، جيفتليك كوي، باشيسكله، غولجوك وإزميت',
    sell: 'هل تريد بيع عقارك أو تأجيره؟', sellWa: 'مرحباً، أريد بيع/تأجير عقاري.',
    openDoc: 'تكبير الوثيقة', licence: 'رخصة تجارة العقارات', licenceNo: 'رقم الرخصة', store: 'عضو مؤسسي في Sahibinden', storeNote: 'عضو مؤسسي', hepsi: 'عضو مؤسسي في Hepsiemlak',
    sellMenu: 'اعرض عقارك معنا', sellBtn: 'بع عقارك', callUs: 'اتصل بنا', notFound: 'الصفحة غير موجودة', home: 'الرئيسية', lang: 'اللغة',
    aboutUs: 'من نحن', abt: {
      h: ['مكتبكم العقاري', 'في كارامورسيل'], lead: 'من مكتبنا في حي 4 تموز نعمل في بيع وتأجير الشقق والفلل والأراضي والمحلات.',
      tour: 'كارامورسيل من الجو', door: 'واجهة مكتبنا', bay: 'بيوت كارامورسيل والخليج', words: 'اقرأ هذا قبل أن تعهد إلينا بعقارك', prev: 'التقييم السابق', next: 'التقييم التالي', hold: 'إيقاف حركة التقييمات', count: n => `${n} تقييمات على Google`, did: { satti: 'بيع منزل', kirayaverdi: 'تأجير منزل', aldi: 'شراء منزل', arsa: 'شراء أرض', kiraladi: 'استئجار منزل' }, read: 'اقرأ التقييم كاملاً', all: 'عرض على Google',
      letter: (n, here) => [`نعرف كارامورسيل شارعًا شارعًا. لدينا اليوم ${n} إعلانًا، منها ${here} هنا: من شقق تطل على البحر في كاياجيك إلى أراضٍ في كيزدربنت.`, 'عندما تعهد إلينا بعقارك نتابع معاملات الطابو من أجلك. وإن كنت تقيم خارج المدينة نهتم أيضًا بإصلاحات البيت الذي تؤجّره. وبعد إتمام العمل، اتصل بنا متى خطر لك سؤال.'],
      job: { sahip: 'صاحب المكتب', danisman: 'مستشار عقاري' }, ask: ad => `مرحبًا، أودّ التحدث مع ${ad}.`, people: 'فريقنا', visit: 'زوروا مكتبنا'
    },
    privacy: 'الخصوصية', privacyTitle: 'إشعار الخصوصية', formNote: 'ما تكتبه لا يُحفظ في الموقع.'
  }
};

// İlan bilgileri: anahtar, Türkçe, İngilizce, Arapça başlık
export const FIELDS = [
  ['id', 'İlan no', 'Listing no.', 'رقم الإعلان'], ['tarih', 'İlan tarihi', 'Listed on', 'تاريخ الإعلان'],
  ['tur', 'Emlak tipi', 'Type', 'النوع'], ['brut', 'm² (brüt)', 'm² (gross)', 'م² (إجمالي)'], ['net', 'm² (net)', 'm² (net)', 'م² (صافي)'],
  ['oda', 'Oda sayısı', 'Rooms', 'الغرف'], ['kat', 'Bulunduğu kat', 'Floor', 'الطابق'], ['katSayisi', 'Kat sayısı', 'Floors in building', 'عدد الطوابق'],
  ['binaYasi', 'Bina yaşı', 'Building age', 'عمر البناء'], ['isitma', 'Isıtma', 'Heating', 'التدفئة'], ['imar', 'İmar durumu', 'Zoning', 'التصنيف'],
  ['banyo', 'Banyo', 'Bathrooms', 'الحمامات'], ['mutfak', 'Mutfak', 'Kitchen', 'المطبخ'], ['balkon', 'Balkon', 'Balcony', 'الشرفة'],
  ['asansor', 'Asansör', 'Lift', 'المصعد'], ['otopark', 'Otopark', 'Parking', 'موقف السيارات'], ['esya', 'Eşya', 'Furnishing', 'الأثاث'],
  ['kullanim', 'Kullanım durumu', 'Occupancy', 'الإشغال'], ['site', 'Site içinde', 'In a complex', 'ضمن مجمع'], ['aidat', 'Aidat', 'Service charge', 'رسوم الخدمة'],
  ['depozito', 'Depozito', 'Deposit', 'التأمين'], ['kredi', 'Krediye uygun', 'Mortgage eligible', 'مناسب للقرض'], ['tapu', 'Tapu durumu', 'Title deed', 'سند الملكية']
];

// Veri Türkçe; diğer dillerde değerler buradan çevrilir
export const VAL = {
  Daire: ['Apartment', 'شقة'], Villa: ['Villa', 'فيلا'], Arsa: ['Land', 'أرض'], 'İşyeri': ['Commercial', 'محل تجاري'],
  'Müstakil ev': ['Detached house', 'بيت مستقل'], 'Yazlık': ['Holiday home', 'بيت صيفي'], 'Çiftlik evi': ['Farmhouse', 'بيت ريفي'], 'Köşk & konak': ['Mansion', 'قصر'], 'Yalı': ['Waterfront mansion', 'قصر على البحر'],
  'Yalı dairesi': ['Waterfront apartment', 'شقة على البحر'], 'Prefabrik ev': ['Prefabricated house', 'بيت جاهز'], Residence: ['Residence', 'ريزيدنس'], Bina: ['Building', 'مبنى'], 'Turistik tesis': ['Tourism property', 'منشأة سياحية'],
  'Devren işyeri': ['Business transfer', 'محل للتنازل'],
  Zemin: ['Ground', 'أرضي'], 'Yüksek giriş': ['Raised ground', 'أرضي مرتفع'], 'Bahçe katı': ['Garden floor', 'طابق الحديقة'], 'Çatı katı': ['Top floor', 'الأخير'], 'Müstakil': ['Detached', 'مستقل'], '0 (oturuma hazır)': ['New (ready to move in)', 'جديد (جاهز للسكن)'], '31 ve üzeri': ['31+', '31 فأكثر'], '0 (yapım aşamasında)': ['Under construction', 'قيد الإنشاء'],
  'Kombi (doğalgaz)': ['Gas combi boiler', 'غلاية غاز'], Yok: ['None', 'لا يوجد'], Var: ['Yes', 'يوجد'], 'Yerden ısıtma': ['Underfloor heating', 'تدفئة أرضية'],
  'Doğalgaz sobası': ['Gas stove', 'مدفأة غاز'], Soba: ['Stove', 'مدفأة'], 'Kapalı': ['Closed', 'مغلق'], 'Açık (Amerikan)': ['Open plan', 'مفتوح'],
  'Açık otopark': ['Open parking', 'موقف مكشوف'], 'Eşyasız': ['Unfurnished', 'غير مفروش'], 'Eşyalı': ['Furnished', 'مفروش'],
  'Mülk sahibi': ['Owner-occupied', 'يسكنه المالك'], 'Kiracılı': ['Tenanted', 'مؤجر'], 'Boş': ['Vacant', 'شاغر'], 'Hayır': ['No', 'لا'], Evet: ['Yes', 'نعم'],
  'Kat mülkiyetli': ['Freehold flat title', 'ملكية طابقية'], 'Müstakil tapulu': ['Separate title', 'سند مستقل'], 'Kat irtifaklı': ['Construction servitude', 'حق ارتفاق طابقي'],
  Tarla: ['Farmland', 'أرض زراعية'], Konut: ['Residential', 'سكني'], Zeytinlik: ['Olive grove', 'بستان زيتون'], 'Bağ ve bahçe': ['Garden plot', 'أرض بستان'], 'Konut ve ticari': ['Mixed use', 'سكني وتجاري'], 'Diğer': ['Other', 'أخرى'],
  'Kapalı otopark': ['Indoor parking', 'موقف مغلق'], 'Açık ve kapalı otopark': ['Open and indoor parking', 'موقف مكشوف ومغلق'], 'Hisseli tapu': ['Shared title', 'سند مشترك'], 'Arsa tapulu': ['Land title', 'سند أرض'],
  'İntifa hakkı tesisli': ['Usufruct title', 'سند انتفاع'], Merkezi: ['Central heating', 'تدفئة مركزية'], Klima: ['Air conditioning', 'تكييف']
};
export const val = (lang, v) => lang === 'tr' || !VAL[v] ? v : VAL[v][lang === 'en' ? 0 : 1];

// İlanın türü: süzgeçteki türden ayrıntılıysa o yazılır (Villa yerine Müstakil ev)
export const turu = (lang, l) => val(lang, l.cins || l.tur);
// Birbiriyle karşılaştırılabilecek ilanlar aynı kümededir
export const kind = l => `${l.durum}-${l.tur === 'Arsa' ? 'arsa' : l.tur === 'İşyeri' ? 'isyeri' : 'ev'}`;
// m² fiyatı yalnız satılık arsada gösterilir
export const m2 = l => l.tur === 'Arsa' && l.durum === 'satilik' && l.brut ? Math.round(l.fiyat / l.brut) : null;

export const fmt = lang => new Intl.NumberFormat(LOCALE[lang]);
export const count = (lang, n) => `${fmt(lang).format(n)} ${noun(UI[lang].n, lang, n)}`;

// Telefonda kartlar, masaüstünde aynı kart; tarih, fiyat ve kısa bilgi
export function texts(lang, l) {
  const t = UI[lang], n = fmt(lang);
  return {
    title: l.baslik[lang],
    price: `${n.format(l.fiyat)}\u00a0TL`,
    month: l.durum === 'kiralik' ? t.perMonth : '',
    facts: [l.oda || turu(lang, l), l.brut && `${n.format(l.brut)}\u00a0m²`, l.tur === 'Arsa' ? val(lang, l.imar) : l.kat && t.floor(l.kat)].filter(Boolean).join(' · '),
    loc: `${l.mahalle}, ${l.ilce}`
  };
}

// Ofisin çalıştığı bölgeler
const KASABA = ['Kayacık', '4 Temmuz'];
export const BOLGELER = [
  ['kayacik', 'Kayacık', l => l.ilce === 'Karamürsel' && l.mahalle === 'Kayacık'],
  ['4temmuz', '4 Temmuz', l => l.ilce === 'Karamürsel' && l.mahalle === '4 Temmuz'],
  ['koyler', { tr: 'Karamürsel köyleri', en: 'Karamürsel villages', ar: 'قرى كارامورسيل' }, l => l.ilce === 'Karamürsel' && !KASABA.includes(l.mahalle)],
  ['yalova', { tr: 'Altınova ve Yalova', en: 'Altınova and Yalova', ar: 'ألتين أوفا ويالوفا' }, l => l.il === 'Yalova'],
  ['basiskele', 'Başiskele', l => l.ilce === 'Başiskele']
];
export const bolgeOf = l => BOLGELER.find(b => b[2](l))?.[0] || '';
export const bolgeName = (lang, b) => typeof b[1] === 'string' ? b[1] : b[1][lang];

// Liste sayfasının adı. Uzunu başlıkta ve Google'da (Karamürsel Kayacık satılık daire ilanları), kısası bağlantılarda (Kayacık satılık daire)
export function listName(lang, { durum, tur, bolge }, long) {
  const t = UI[lang], b = bolge && BOLGELER.find(b => b[0] === bolge), d = durum && t[durum], k = tur && t.tur[tur];
  const ilce = b && typeof b[1] === 'string' && bolge !== 'basiskele';
  const area = b ? bolgeName(lang, b) : long ? t.place : '';
  if (lang === 'tr') {
    const s = [ilce && long && t.place, area, d?.toLocaleLowerCase('tr'), k ? k.toLocaleLowerCase('tr') : long && 'emlak', long && t.listWord].filter(Boolean).join(' ');
    return s[0].toLocaleUpperCase('tr') + s.slice(1);
  }
  if (!long && !d && !k) return area;
  const at = area && [area, ilce && long && t.place].filter(Boolean).join(lang === 'ar' ? '، ' : ', ');
  return [k === 'Commercial' ? 'Commercial property' : k || (lang === 'ar' ? 'عقارات' : 'Property'), lang === 'en' ? d?.toLowerCase() : d, at && (lang === 'ar' ? 'في ' : bolge === 'koyler' ? 'in the ' : 'in ') + at].filter(Boolean).join(' ');
}

export { MAHALLE };
// İlanın Sahibinden'deki haritada görünen yeri; bilinmiyorsa mahallesinin merkezi
export const yer = l => l.konum || MAHALLE[l.mahalle];

export const PHONE = ['+905306206406', '0530 620 64 06'];
export const WA = ['https://wa.me/905394280683', '0539 428 06 83'];
export const ADDRESS = 'Selahattin Bey Cad. No:17/1, 4 Temmuz Mah., Karamürsel / Kocaeli';
// Taşınmaz Ticareti Yetki Belgesi numarası: yönetmelik ilanlarda gösterilmesini ister (madde 14)
export const YETKI = '4106423';
