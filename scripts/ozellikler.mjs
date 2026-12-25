// Sahibinden'deki işaretli özelliklerin sitedeki adları: [alan, Türkçe, İngilizce, Arapça, koşul]. Her grupta önemliler öndedir.
const istanbul = l => l.il === 'İstanbul', konut = l => l.tur !== 'Arsa' && l.tur !== 'İşyeri', arsa = l => l.tur === 'Arsa', dukkan = l => l.tur === 'İşyeri';
export const OZ = [
  [['Cephe', 'Facing', 'الواجهة'], [['Kuzey', 'Kuzey', 'north', 'شمال'], ['Doğu', 'Doğu', 'east', 'شرق'], ['Güney', 'Güney', 'south', 'جنوب'], ['Batı', 'Batı', 'west', 'غرب']]],
  [['Manzara', 'View', 'الإطلالة'], [['Deniz', 'Deniz', 'sea', 'البحر'], ['Doğa', 'Doğa', 'nature', 'الطبيعة'], ['Park & Yeşil Alan', 'Park ve yeşil alan', 'park and greenery', 'حديقة ومساحات خضراء'], ['Şehir', 'Şehir', 'city', 'المدينة'], ['Göl', 'Göl', 'lake', 'البحيرة'], ['Boğaz', 'Boğaz', 'Bosphorus', 'البوسفور', istanbul]]],
  [['İç özellikler', 'Interior', 'الداخل'], [
    ['Çatı Dubleksi', 'Çatı dubleksi', 'penthouse duplex', 'دوبلكس على السطح'], ['Bahçe Dubleksi', 'Bahçe dubleksi', 'garden duplex', 'دوبلكس مع حديقة'], ['Tripleks', 'Tripleks', 'triplex', 'تريبلكس'],
    ['Ebeveyn Banyosu', 'Ebeveyn banyosu', 'en-suite bathroom', 'حمام ماستر'], ['Şömine', 'Şömine', 'fireplace', 'مدفأة'], ['Klima', 'Klima', 'air conditioning', 'تكييف'], ['Jakuzi', 'Jakuzi', 'jacuzzi', 'جاكوزي'],
    ['Beyaz Eşya', 'Beyaz eşya', 'white goods', 'أجهزة منزلية', konut], ['Teras', 'Teras', 'terrace', 'تراس'], ['Giyinme Odası', 'Giyinme odası', 'dressing room', 'غرفة ملابس'],
    ['Kapalı / Cam Balkon', 'Kapalı balkon', 'enclosed balcony', 'شرفة مغلقة'], ['Akıllı Ev', 'Akıllı ev', 'smart home', 'منزل ذكي'], ['Mutfak (Ankastre)|Ankastre Fırın', 'Ankastre mutfak', 'built-in kitchen', 'مطبخ مدمج'],
    ['Fiber İnternet', 'Fiber internet', 'fibre internet', 'إنترنت ألياف'], ['Çelik Kapı', 'Çelik kapı', 'steel door', 'باب فولاذي'], ['Duşakabin', 'Duşakabin', 'shower cabin', 'كابينة دش'], ['Küvet', 'Küvet', 'bathtub', 'حوض استحمام'],
    ['Gömme Dolap', 'Gömme dolap', 'built-in wardrobe', 'خزانة مدمجة'], ['Kiler', 'Kiler', 'pantry', 'مخزن'], ['Çamaşır Odası', 'Çamaşır odası', 'laundry room', 'غرفة غسيل'], ['Mutfak Doğalgazı', 'Ocak doğalgazı', 'gas hob', 'موقد غاز'],
    ['Parke Zemin|Laminat Zemin', 'Parke zemin', 'parquet floors', 'أرضيات باركيه'], ['Spot Aydınlatma', 'Spot aydınlatma', 'spotlights', 'إضاءة سبوت'], ['Mutfak', 'Mutfak', 'kitchen', 'مطبخ', dukkan], ['WC', 'Tuvalet', 'WC', 'دورة مياه']]],
  [['Dış özellikler', 'Exterior', 'الخارج'], [
    ['Isı Yalıtımı', 'Isı yalıtımı', 'heat insulation', 'عزل حراري'], ['Ses Yalıtımı', 'Ses yalıtımı', 'sound insulation', 'عزل صوتي'], ['Görüntülü Diyafon', 'Görüntülü diyafon', 'video intercom', 'إنتركم مرئي'],
    ['Jeneratör', 'Jeneratör', 'generator', 'مولد كهرباء'], ['Araç Şarj İstasyonu', 'Araç şarj istasyonu', 'EV charging', 'شحن سيارات كهربائية'], ['Barbekü', 'Barbekü', 'barbecue', 'شواية'], ['Uydu', 'Uydu', 'satellite', 'قمر صناعي']]],
  [['Site', 'Complex', 'المجمع'], [
    ['24 Saat Güvenlik', '7/24 güvenlik', '24/7 security', 'أمن على مدار الساعة'], ['Kamera Sistemi', 'Kamera', 'cameras', 'كاميرات'], ['Yüzme Havuzu (Açık)', 'Açık havuz', 'outdoor pool', 'مسبح خارجي'], ['Yüzme Havuzu (Kapalı)', 'Kapalı havuz', 'indoor pool', 'مسبح داخلي'],
    ['Sauna', 'Sauna', 'sauna', 'ساونا'], ['Çocuk Oyun Parkı', 'Çocuk parkı', 'playground', 'ملعب أطفال'], ['Spor Alanı', 'Spor alanı', 'sports area', 'ملاعب رياضية'], ['Köpek Parkı', 'Köpek parkı', 'dog park', 'حديقة كلاب']]],
  [['Altyapı', 'Utilities', 'البنية التحتية'], [
    ['Elektrik', 'Elektrik', 'electricity', 'كهرباء'], ['Su', 'Su', 'water', 'ماء'], ['Doğalgaz', 'Doğalgaz', 'natural gas', 'غاز طبيعي', arsa], ['Kanalizasyon', 'Kanalizasyon', 'sewerage', 'صرف صحي'],
    ['Sondaj & Kuyu', 'Kuyu', 'well', 'بئر'], ['Sanayi Elektriği', 'Sanayi elektriği', 'three-phase power', 'كهرباء صناعية'], ['Yolu Açılmış', 'Yolu açılmış', 'road access', 'طريق مفتوح'], ['Yolu Açılmamış', 'Yolu açılmamış', 'road not yet opened', 'الطريق لم يُفتح بعد'], ['Yolu Yok', 'Yolu yok', 'no road access', 'لا يوجد طريق'],
    ['Zemin Etüdü', 'Zemin etüdü', 'soil survey', 'دراسة التربة'], ['Arıtma', 'Arıtma', 'water treatment', 'معالجة المياه', arsa], ['Telefon', 'Telefon', 'phone line', 'خط هاتف', arsa]]],
  [['Arazi', 'Plot', 'قطعة الأرض'], [['Köşe Parsel', 'Köşe parsel', 'corner plot', 'قطعة زاوية'], ['Parselli', 'Parselli', 'parcelled', 'مقسمة'], ['İfrazlı', 'İfrazlı', 'subdivided', 'مفرزة'], ['Projeli', 'Projeli', 'with project', 'مع مشروع']]],
  [['Muhit', 'Nearby', 'المحيط'], [
    ['Denize Sıfır', 'Denize sıfır', 'on the seafront', 'على البحر مباشرة'], ['Sahil|Denize Yakın', 'Sahil', 'seafront', 'الساحل'], ['Plaj', 'Plaj', 'beach', 'شاطئ'], ['Hastane', 'Hastane', 'hospital', 'مستشفى'], ['İlkokul-Ortaokul|Lise', 'Okullar', 'schools', 'مدارس'],
    ['Şehir Merkezi', 'Şehir merkezi', 'town centre', 'مركز المدينة'], ['Market', 'Market', 'market', 'سوق'], ['Semt Pazarı', 'Semt pazarı', 'local bazaar', 'سوق شعبي'], ['Eczane', 'Eczane', 'pharmacy', 'صيدلية'], ['Cami', 'Cami', 'mosque', 'مسجد'], ['Park', 'Park', 'park', 'حديقة']]],
  [['Ulaşım', 'Transport', 'المواصلات'], [
    ['Metrobüs', 'Metrobüs', 'metrobus', 'متروبوس', istanbul], ['Metro', 'Metro', 'metro', 'مترو', istanbul], ['Anayol|Ana Yola Yakın', 'Ana yol', 'main road', 'طريق رئيسي'], ['Otobüs Durağı', 'Otobüs durağı', 'bus stop', 'موقف حافلات'],
    ['Minibüs|Dolmuş', 'Minibüs', 'minibus', 'ميني باص'], ['Deniz Otobüsü', 'Deniz otobüsü', 'sea bus', 'عبّارة بحرية'], ['Toplu Ulaşıma Yakın|Toplu Taşıma', 'Toplu taşımaya yakın', 'close to public transport', 'قريب من المواصلات العامة'], ['Havaalanına Yakın', 'Havaalanına yakın', 'close to the airport', 'قريب من المطار']]],
  [['Erişilebilirlik', 'Accessibility', 'سهولة الوصول'], [['Giriş / Rampa', 'Rampa', 'ramp', 'منحدر'], ['Engelliye Uygun Asansör', 'Engelliye uygun asansör', 'accessible lift', 'مصعد ملائم'], ['Engelliye Uygun Banyo', 'Engelliye uygun banyo', 'accessible bathroom', 'حمام ملائم']]]
];
