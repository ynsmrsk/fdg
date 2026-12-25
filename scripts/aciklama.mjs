// Furkan'ın ilan metninden sitedeki kısa maddeleri çıkarır. Sık yazdığı cümleler üç dilde hazırdır (K);
// tanınmayan cümle yalnız Türkçe sayfada görünür, uydurma çeviri yapılmaz.
import { createHash } from 'node:crypto';
import { cumle } from './cevir.mjs';

const K = {
  carsi: ['Çarşıya, sahile ve anayola yürüme mesafesinde', 'Within walking distance of the town centre, seafront and main road', 'على مسافة مشي من مركز المدينة والساحل والطريق الرئيسي'],
  okul: ['Lise, ortaokul ve kreş yakınında', 'Close to a high school, middle school and nursery', 'قريب من مدرسة ثانوية وإعدادية وحضانة'],
  pazar: ['Semt pazarı, market ve fırın yakınında', 'Close to the local bazaar, supermarkets and a bakery', 'قريب من السوق الشعبي والسوبرماركت والمخبز'],
  hast: ['Devlet hastanesine ve markete yürüme mesafesinde', 'Within walking distance of the state hospital and a supermarket', 'على مسافة مشي من المستشفى الحكومي والسوبرماركت'],
  havuz: ['Yüzme havuzu yakınında, sakin bir çevrede', 'In a quiet area near the swimming pool', 'في منطقة هادئة قرب المسبح'],
  mdk: ['Deniz ve köprü manzaralı', 'Sea and bridge view', 'إطلالة على البحر والجسر'],
  mdkk: ['Önü kapanmayan deniz ve köprü manzarası', 'Open sea and bridge view that cannot be blocked', 'إطلالة مفتوحة على البحر والجسر لا يمكن حجبها'],
  md: ['Deniz manzaralı', 'Sea view', 'إطلالة على البحر'],
  ara: ['Ara kat, ısınması kolay', 'Middle floor, easy to heat', 'طابق متوسط، سهل التدفئة'],
  oto: ['Binanın kendi otoparkı var', 'The building has its own parking', 'للمبنى موقف سيارات خاص'],
  otok: ['Binanın kapalı otoparkı var', 'The building has indoor parking', 'للمبنى موقف سيارات مغطى'],
  bus: ['Şehir içi otobüsler önünden geçiyor', 'Local buses stop right outside', 'تمر الحافلات المحلية أمام المبنى'],
  dur: ['Otobüs duraklarına yakın', 'Close to bus stops', 'قريب من مواقف الحافلات'],
  ayri: ['Ayrı mutfak', 'Separate kitchen', 'مطبخ منفصل'],
  amer: ['Salonla birleşik Amerikan mutfak', 'Open-plan kitchen and living room', 'مطبخ مفتوح على الصالة'],
  asan: ['Asansörlü, bakımlı bina', 'Well-kept building with a lift', 'مبنى معتنى به ومزود بمصعد'],
  bal2: ['İki balkonlu', 'Two balconies', 'شرفتان'],
  yerden: ['Yerden ısıtmalı', 'Underfloor heating', 'تدفئة أرضية'],
  hazir: ['Oturmaya hazır', 'Ready to move in', 'جاهز للسكن'],
  ebev: ['Ebeveyn banyolu', 'En-suite master bathroom', 'حمام خاص بغرفة النوم الرئيسية'],
  iznik: ['İznik yolunda, sakin bir mahallede', 'In a quiet neighbourhood on the İznik road', 'في حي هادئ على طريق إزنيق'],
  yeni: ['İçi tamamen yenilenmiş', 'Fully renovated inside', 'مجدد بالكامل من الداخل'],
  bir: ['Birinci sınıf malzemeyle yapılmış', 'Finished with top-quality materials', 'تشطيب بمواد من الدرجة الأولى'],
  kir20: ['İçinde 20.000 TL kira ödeyen kiracı var', 'Tenant in place paying 20,000 TL a month', 'مؤجرة حالياً مقابل 20,000 ليرة شهرياً'],
  duz: ['Çatı katının tavanı eğimsiz, odalar rahat kullanılır', 'No sloping ceilings on the top floor', 'سقف الطابق العلوي مستوٍ بلا ميلان'],
  su: ['Doğal su kaynağı var', 'Natural water source', 'يوجد مصدر مياه طبيعي'],
  elk: ['Elektrik altyapısı var', 'Electricity supply available', 'تتوفر بنية الكهرباء'],
  elky: ['Elektrik altyapısı yakında', 'Electricity supply close by', 'بنية الكهرباء قريبة'],
  parsel1: ['Resmi yola bir parsel uzaklıkta', 'One plot away from the registered road', 'يفصلها قطعة واحدة عن الطريق الرسمي'],
  tarim5: ['%5 yapılaşma payı olan tarım alanında', 'In a farming zone with a 5% building allowance', 'ضمن منطقة زراعية بنسبة بناء 5%'],
  alt3: ['Elektrik, su ve doğalgaz altyapısı var', 'Electricity, water and natural gas are connected', 'تتوفر الكهرباء والماء والغاز الطبيعي'],
  ifraz: ['İfrazı ve terkleri yapılmış, inşaata hazır', 'Subdivision completed, ready for construction', 'أُنجز الفرز والتنازلات، جاهزة للبناء'],
  orman: ['Ormana cepheli', 'Borders the forest', 'محاذية للغابة'],
  doga: ['Önü açık, doğa manzaralı', 'Open outlook over the countryside', 'إطلالة مفتوحة على الطبيعة'],
  guv: ['7/24 güvenlikli sitede', 'In a complex with 24/7 security', 'ضمن مجمع بحراسة على مدار الساعة'],
  dist: ['Kapalı ve açık otopark, yürüyüş yolu, çocuk parkı ve sosyal tesisler', 'Indoor and outdoor parking, walking paths, playground and social facilities', 'مواقف مغطاة ومكشوفة ومسارات للمشي وملعب أطفال ومرافق اجتماعية'],
  avm: ['Toplu ulaşıma, alışveriş merkezlerine ve okullara yakın', 'Close to public transport, shopping centres and schools', 'قريب من المواصلات العامة ومراكز التسوق والمدارس'],
  esyb: ['Eşyalı satılıyor', 'Sold furnished', 'تُباع مفروشة'],
  otoy: ['D-100 karayolu üzerinde', 'On the D-100 highway', 'على طريق D-100 السريع'],
  mutl: ['İçinde mutfak ve lavabo var', 'Has a kitchen and washroom', 'يوجد مطبخ ومغسلة'],
  dukk: ['Mağaza, showroom, büfe ya da fast food için uygun', 'Suits a shop, showroom, kiosk or fast food outlet', 'مناسب لمتجر أو صالة عرض أو كشك أو وجبات سريعة'],
  isl: ['Sahile yürüme mesafesinde, işlek bir konumda', 'Busy spot within walking distance of the seafront', 'موقع حيوي على مسافة مشي من الساحل'],
  bah: ['Daireden çıkılan geniş bahçesi var', 'Large garden with direct access from the flat', 'حديقة واسعة بمدخل مباشر من الشقة'],
  saglik: ['Sağlık ocağı, market ve fırına yürüme mesafesinde', 'Within walking distance of a clinic, supermarket and bakery', 'على مسافة مشي من مركز صحي وسوبرماركت ومخبز']
};

Object.assign(K, {
  oto1: ['Binanın açık otoparkı var', 'The building has outdoor parking', 'للمبنى موقف سيارات مكشوف'],
  resmi: ['Resmi yola cepheli', 'Fronts a registered road', 'على طريق رسمي'],
  asf: ['Asfalt yola cepheli', 'Fronts a paved road', 'على طريق معبّد'],
  zemin: ['Düz arazi', 'Flat plot', 'أرض مستوية'],
  koy: ['Köye yürüme mesafesinde', 'Within walking distance of the village', 'على مسافة مشي من القرية'],
  kose: ['Köşe parsel', 'Corner plot', 'قطعة زاوية'],
  teras: ['Geniş teras', 'Large terrace', 'تراس واسع'],
  sahil: ['Sahile yürüme mesafesinde', 'Within walking distance of the seafront', 'على مسافة مشي من الساحل'],
  anayol: ['Anayola yürüme mesafesinde', 'Within walking distance of the main road', 'على مسافة مشي من الطريق الرئيسي'],
  carsi2: ['Çarşıya ve anayola yürüme mesafesinde', 'Within walking distance of the centre and main road', 'على مسافة مشي من السوق والطريق الرئيسي'],
  altyapi: ['Elektrik, su ve kanalizasyon altyapısı var', 'Electricity, water and sewerage are connected', 'تتوفر الكهرباء والماء والصرف الصحي'],
  esyali: ['Eşyalı', 'Furnished', 'مفروشة'],
  ankas: ['Ankastre set mevcut', 'Built-in kitchen appliances', 'أجهزة مطبخ مدمجة'],
  hsite: ['Açık havuzlu sitede', 'In a complex with an outdoor pool', 'ضمن مجمع بمسبح خارجي'],
  ygiris: ['Yüksek giriş kat', 'Raised ground floor', 'طابق أرضي مرتفع'],
  asans: ['Asansörlü bina', 'Building with a lift', 'مبنى بمصعد'],
  kiraci: ['İçinde kiracı var', 'Tenant in place', 'مؤجرة حالياً']
});

// Önemli olan öndedir: aynı ilanda beşten fazla madde yazılmaz. İkinci değer, aynı şeyi anlatan maddelerin grubudur.
const KURAL = [
  [/KAPANMA\w*Z.*DENİZ.*KÖ\w*PRÜ/, 'mdkk', 'manzara'], [/DENİZ.*KÖ\w*PRÜ/, 'mdk', 'manzara'], [/DENİZ MANZARA/, 'md', 'manzara'], [/DOĞA.*MANZARA/, 'doga', 'manzara'],
  [/KOMPLE YENİLENMİŞ|SIFIRDAN.*YAPILMIŞ/, 'yeni'], [/1\. SINIF MALZEME/, 'bir'], [/7\/24 GÜVENLİK/, 'guv'],
  [/RESMİ.*1 PARSEL/, 'parsel1', 'yol'], [/ASFALT.*CEPHE/, 'asf', 'yol'], [/RESMİ.*(CEPHE|YOLU VARDIR)/, 'resmi', 'yol'], [/KÖŞE PARSEL/, 'kose'],
  [/İFRAZI.*İNŞAAT/, 'ifraz'], [/%5 DİĞER TARIM/, 'tarim5'], [/ORMAN ARAZİSİNE CEPHE/, 'orman'],
  [/ELEKTRİK,? SU.*DOĞALGAZ.*ALTYAPI/, 'alt3', 'elk'], [/ELEKTRİK, SU, KANALİZASYON/, 'altyapi', 'elk'], [/ELEKTRİK.*YAKIN KONUM/, 'elky', 'elk'], [/ELEKTRİK ALTYAPISI VAR/, 'elk', 'elk'],
  [/DOĞAL SU KAYNA/, 'su'], [/DÜZ (BİR )?(ZEMİN|ARAZİ)/, 'zemin'], [/EBEVEYN BANYO/, 'ebev'], [/YERDEN ISITMA/, 'yerden'],
  [/(ÇIKIŞLI|GENİŞ).*BAHÇESİ VAR/, 'bah'], [/GENİŞ.*TERAS/, 'teras'], [/2 (ADET )?BALKON/, 'bal2'], [/EĞİMSİZ/, 'duz'],
  [/AMERİKAN MUTFAK/, 'amer', 'mutfak'], [/AYRI (KAPALI )?MUTFAK/, 'ayri', 'mutfak'], [/HEMEN OTUR|OTURUMA HAZIR/, 'hazir'],
  [/KAPALI VE AÇIK OTOPARK/, 'dist', 'oto'], [/KAPALI OTOPARK/, 'otok', 'oto'], [/ÖZEL OTOPARK|KENDİNE AİT OTOPARK/, 'oto', 'oto'], [/AÇIK OTOPARK/, 'oto1', 'oto'],
  [/AÇIK (YÜZME )?HAVUZ/, 'hsite'], [/ASANSÖRLÜ BAKIMLI/, 'asan', 'asan'], [/ASANSÖRLÜ BİNA/, 'asans', 'asan'], [/ANKASTRE SET/, 'ankas'], [/YÜKSEK GİRİŞ (DAİRE|KAT)/, 'ygiris'], [/KİRACI (MEVCUT|VAR)/, 'kiraci'], [/EŞYALI/, 'esyali'], [/ARA KAT.*ISINMA/, 'ara'],
  [/ÇARŞI.*SAHİL.*ANA ?YOL.*YÜRÜME/, 'carsi', 'yakin'], [/ÇARŞI.*ANA ?YOL.*YÜRÜME/, 'carsi2', 'yakin'], [/DEVLET HASTANESİ.*YÜRÜME/, 'hast', 'yakin'], [/SAĞLIK OCAĞI.*YÜRÜME/, 'saglik', 'yakin'],
  [/KÖY.*YÜRÜME/, 'koy', 'yakin'], [/SAHİL.*YÜRÜME/, 'sahil', 'yakin'], [/ANA ?YOL.*YÜRÜME/, 'anayol', 'yakin'], [/TOPLU ULAŞIMA.*ALIŞVERİŞ/, 'avm', 'yakin'],
  [/OTOBÜSLERİ ÖNÜNDEN/, 'bus', 'otobus'], [/OTOBÜS DURA/, 'dur', 'otobus'], [/D-100 KARAYOLU ÜZERİNDE/, 'otoy'], [/MUTFAK VE LAVABO/, 'mutl'], [/SHOWROOM/, 'dukk'], [/İŞLEK/, 'isl'],
  [/İZNİK YOLU/, 'iznik'], [/YÜZME HAVUZU YAKIN/, 'havuz'], [/SEMT PAZARI/, 'pazar'], [/LİSE.*(ORTAOKUL|KREŞ)/, 'okul']
];

// Sitede başka yerde yazan ya da bilgi vermeyen satırlar
const ATLA = [
  /\d+\s*M2\b.*(BRÜT|NET|BÜYÜKLÜK)|M2 ?D[İI]R$|BRÜT/, /\d ODA/, /^(KOCAELİ|YALOVA|İSTANBUL|BURSA|SAKARYA) ?\//, /UYGUNDUR$|UYGUN BİR YERDİR|KİRA GETİRİR/, /TAKAS/, /KREDİ/, /TAPU/, /(ADA|PARSEL|PAFTA|TAŞINMAZ)\s*(NO|:|\d)/,
  /FERAH|HUZURLU|KONFOR|LÜKS|MUHTEŞEM|HARİKA|AVANTAJLARI|SEÇKİN|KEYİF/, /\d\. KATI|^\d\. ?KAT\b|NEZİH|MEVKİİ/, /ISINMA PROBLEMİ|ULAŞIM PROBLEMİ|OTOPARK SORUNU/, /OKULLAR BÖLGESİ/, /İLERİYE DÖNÜK|YAPILAŞMA|YERLEŞİM YERLERİ/, /FURKAN DEMİR|İLETİŞİM|ARAYIN/, /[@|│]|https?:|WWW\./i, /(\d[\s.()-]*){9,}/
];

export const satirlar = metin => String(metin).split('\n').map(s => s.replace(/[\s\u200b\ufeff\u00a0]+/g, ' ').replace(/[<>]/g, '').replace(/^[ \-–•*.]+|[ \-–•*.]+$/g, '')).filter(Boolean);
// Dışa aktarma dosyasındaki HTML'i düzenleme sayfasındaki satırlara çevirir
export const duzMetin = h => h.replace(/\r?\n/g, ' ').replace(/<(br|\/p|\/div|\/li|\/h\d)[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');
// Ofis tanıtımı ve telefonlar her ilanda aynıdır, "Detaylı bilgi" satırından sonrasına bakılmaz
const ilanMetni = metin => { const s = satirlar(metin), i = s.findIndex(x => /DETAYLI BİLGİ/.test(x.toLocaleUpperCase('tr'))); return i < 0 ? s : s.slice(0, i); };
export const ozet = metin => createHash('sha256').update(ilanMetni(metin).join('\n').replace(/[^\p{L}\d%.,/\n]+/gu, '').toLocaleUpperCase('tr')).digest('hex').slice(0, 12);

export function maddeler(metin) {
  const bilinen = [], yabanci = [], grup = new Set();
  for (const s of ilanMetni(metin)) {
    const b = s.toLocaleUpperCase('tr').replace(/['’‘`]/g, '');
    const sira = KURAL.findIndex(([re]) => re.test(b));
    if (sira >= 0) {
      const [, k, g = k] = KURAL[sira];
      if (!grup.has(g)) { grup.add(g); bilinen.push([sira, K[k]]); }
    } else if (b.length > 8 && b.length < 90 && !ATLA.some(re => re.test(b))) yabanci.push(cumle(s).replace(/['‘`]/g, '’'));
  }
  const p = bilinen.sort((a, c) => a[0] - c[0]).slice(0, 5).map(([, v]) => v);
  return { tr: [...p.map(v => v[0]), ...new Set(yabanci)].slice(0, 5), en: p.map(v => v[1]), ar: p.map(v => v[2]) };
}
