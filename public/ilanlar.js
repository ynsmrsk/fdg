// Furkan Demir Gayrimenkul ilanları.
// Kaynak: ofisin emlakjet ve sahibinden ilanları (Aralık 2026). Fiyatlar TL, kiralıkta aylık.
// img/ornek-*.jpg galeriyi denemek için Unsplash'ten örnek fotoğraflardır, ilanların kendi fotoğrafları değildir.
// Furkan'ın gerçek fotoğrafları gelince kaldırılacak.
const ILANLAR = [
  {
    no: '1337640369', kaynak: 'sahibinden', durum: 'satilik', tur: 'Daire',
    baslik: 'Karamürsel 4 Temmuz’da manzaralı 3+1 satılık daire',
    fiyat: 6800000, il: 'Kocaeli', ilce: 'Karamürsel', mahalle: '4 Temmuz', tarih: '2026-12-14',
    oda: '3+1', brut: 140, net: 130, kat: '2', katSayisi: 4, binaYasi: '11-15', isitma: 'Kombi (doğalgaz)',
    banyo: 1, mutfak: 'Kapalı', balkon: 'Var', asansor: 'Yok', otopark: 'Açık otopark', esya: 'Eşyasız',
    kullanim: 'Mülk sahibi', site: 'Hayır', aidat: 250, kredi: 'Evet', tapu: 'Kat mülkiyetli', takas: 'Hayır',
    foto: ['img/1337640369-1.jpg', 'img/ornek-salon-1.jpg', 'img/ornek-mutfak-1.jpg', 'img/ornek-yatak-1.jpg', 'img/ornek-banyo-1.jpg', 'img/ornek-yatak-2.jpg', 'img/ornek-manzara-1.jpg', 'img/ornek-salon-2.jpg', 'img/ornek-mutfak-2.jpg', 'img/ornek-yatak-3.jpg'],
    ozellikler: {
      Cephe: 'Batı, Doğu, Güney, Kuzey',
      'İç özellikler': 'Çelik kapı, Duşakabin, Fiber internet, Isıcam, Laminat ve parke zemin',
      'Dış özellikler': 'Isı yalıtımı, Ses yalıtımı, Kablo TV, Uydu',
      Muhit: 'Belediye, Cami, Eczane, Hastane, Okullar, Market, Park, Semt pazarı, Şehir merkezi',
      'Ulaşım': 'Anayol, Cadde, E-5, Otobüs durağı',
      Manzara: 'Deniz, Park ve yeşil alan, Şehir'
    }
  },
  {
    no: '20217014', kaynak: 'emlakjet', durum: 'satilik', tur: 'Daire',
    baslik: 'Kalıcı Konutlar’da hastaneye yakın 3+1 satılık daire',
    fiyat: 4250000, il: 'Kocaeli', ilce: 'Karamürsel', mahalle: 'Kayacık', tarih: '2026-12-18',
    oda: '3+1', brut: 110, net: 100, kat: '2', katSayisi: 4, binaYasi: '11-15', isitma: 'Kombi (doğalgaz)',
    banyo: 1, mutfak: 'Kapalı', balkon: 'Var', asansor: 'Yok', otopark: 'Açık otopark', esya: 'Eşyasız',
    kullanim: 'Kiracılı', site: 'Hayır', aidat: 500, tapu: 'Kat mülkiyetli', takas: 'Yok',
    foto: ['img/20217014-1.jpg', 'img/20217014-2.jpg', 'img/ornek-mutfak-1.jpg', 'img/ornek-yatak-1.jpg', 'img/ornek-banyo-1.jpg', 'img/ornek-yatak-2.jpg', 'img/ornek-manzara-1.jpg'],
    ozellikler: { Muhit: 'Devlet hastanesi ve market yürüme mesafesinde' }
  },
  {
    no: '20217086', kaynak: 'emlakjet', durum: 'kiralik', tur: 'İşyeri',
    baslik: 'Kayacık’ta D-100 üzerinde, işlek konumda kiralık dükkân',
    fiyat: 30000, il: 'Kocaeli', ilce: 'Karamürsel', mahalle: 'Kayacık', tarih: '2026-12-18',
    brut: 70, net: 60, kat: 'Zemin', katSayisi: 1, binaYasi: '26-30', isitma: 'Yok',
    esya: 'Eşyasız', kullanim: 'Boş', aidat: 250, depozito: 30000, tapu: 'Kat mülkiyetli',
    foto: ['img/20217086-1.jpg', 'img/20217086-2.jpg', 'img/ornek-bina-1.jpg', 'img/ornek-banyo-1.jpg', 'img/ornek-isyeri-1.jpg', 'img/ornek-bina-2.jpg'],
    ozellikler: {
      'İç özellikler': 'Mutfak, Lavabo, Kablo TV, Uydu',
      Cephe: 'Doğu, Güney',
      Konum: 'Sahile yürüme mesafesi, Hastaneye yakın',
      Uygun: 'İş yeri, showroom, büfe, fast food'
    }
  },
  {
    no: '20214052', kaynak: 'emlakjet', durum: 'kiralik', tur: 'Daire',
    baslik: 'Kayacık’ta deniz ve köprü manzaralı kiralık 3+1',
    fiyat: 27500, il: 'Kocaeli', ilce: 'Karamürsel', mahalle: 'Kayacık', tarih: '2026-12-17',
    oda: '3+1', brut: 125, net: 120, kat: '2', katSayisi: 4, binaYasi: '26-30', isitma: 'Kombi (doğalgaz)',
    banyo: 1, mutfak: 'Kapalı', balkon: 'Var', asansor: 'Var', otopark: 'Açık otopark', esya: 'Eşyasız',
    kullanim: 'Boş', site: 'Hayır', aidat: 250, depozito: 27500, tapu: 'Kat mülkiyetli',
    foto: ['img/20214052-1.jpg', 'img/20214052-2.jpg', 'img/ornek-salon-1.jpg', 'img/ornek-mutfak-1.jpg', 'img/ornek-yatak-1.jpg', 'img/ornek-banyo-1.jpg', 'img/ornek-yatak-2.jpg', 'img/ornek-manzara-1.jpg', 'img/ornek-salon-2.jpg'],
    ozellikler: {
      'İç özellikler': 'Fiber internet, Duşakabin, Çelik kapı, Kartonpiyer, Ocak doğalgazı',
      'Dış özellikler': 'Şömine',
      Cephe: 'Kuzey, Doğu, Batı, Güney',
      Manzara: 'Deniz, Boğaz, Yeşil alan',
      Muhit: 'Semt pazarı, Okul, Cami',
      'Ulaşım': 'Anayol, Dolmuş, Minibüs'
    }
  },
  {
    no: '20203112', kaynak: 'emlakjet', durum: 'satilik', tur: 'Arsa',
    baslik: 'Avcıköy’de iki tapudan 24.426 m² satılık tarla',
    fiyat: 17500000, il: 'Kocaeli', ilce: 'Karamürsel', mahalle: 'Avcıköy', tarih: '2026-12-14',
    brut: 24426, imar: 'Tarla', tapu: 'Müstakil tapulu', kredi: 'Hayır', takas: 'Yok',
    foto: ['img/20203112-1.jpg', 'img/20203112-2.jpg', 'img/ornek-zeytin-2.jpg', 'img/ornek-zeytin-3.jpg', 'img/ornek-manzara-1.jpg', 'img/ornek-villa-3.jpg'],
    ozellikler: { Uygun: 'Tarım ve hayvancılık', Not: 'Projeli faaliyette %5 konut imarı izni' }
  },
  {
    no: '20201567', kaynak: 'emlakjet', durum: 'satilik', tur: 'Daire',
    baslik: 'Çiftlikköy Sahil’de çarşıya yürüme mesafesinde 2+1',
    fiyat: 2600000, il: 'Yalova', ilce: 'Çiftlikköy', mahalle: 'Sahil', tarih: '2026-12-14',
    oda: '2+1', brut: 95, net: 85, kat: '4', katSayisi: 4, binaYasi: '26-30', isitma: 'Kombi (doğalgaz)',
    banyo: 1, mutfak: 'Kapalı', balkon: 'Var', asansor: 'Yok', otopark: 'Açık otopark', esya: 'Eşyasız',
    kullanim: 'Boş', site: 'Hayır', aidat: 200, tapu: 'Kat mülkiyetli', takas: 'Yok',
    foto: ['img/20201567-1.jpg', 'img/20201567-2.jpg', 'img/ornek-yatak-1.jpg', 'img/ornek-banyo-1.jpg', 'img/ornek-yatak-2.jpg', 'img/ornek-manzara-1.jpg', 'img/ornek-salon-2.jpg', 'img/ornek-mutfak-2.jpg'],
    ozellikler: { Muhit: 'Çarşı merkezi ve ana yol yürüme mesafesinde', Not: 'İki balkonlu' }
  },
  {
    no: '20201429', kaynak: 'emlakjet', durum: 'kiralik', tur: 'Villa',
    baslik: 'Kayacık’ta özel tasarım, eşyalı kiralık 5+1 villa',
    fiyat: 90000, il: 'Kocaeli', ilce: 'Karamürsel', mahalle: 'Kayacık', tarih: '2026-12-14',
    oda: '5+1', brut: 353, net: 300, kat: 'Müstakil', katSayisi: 3, binaYasi: '6-10', isitma: 'Yerden ısıtma',
    banyo: 4, mutfak: 'Açık (Amerikan)', balkon: 'Yok', esya: 'Eşyalı',
    kullanim: 'Mülk sahibi', site: 'Hayır', aidat: 100, depozito: 90000, tapu: 'Kat mülkiyetli',
    foto: ['img/20201429-1.jpg', 'img/20201429-2.jpg', 'img/ornek-villa-1.jpg', 'img/ornek-villa-2.jpg', 'img/ornek-salon-5.jpg', 'img/ornek-mutfak-1.jpg', 'img/ornek-yatak-1.jpg', 'img/ornek-banyo-2.jpg', 'img/ornek-villa-3.jpg', 'img/ornek-yatak-3.jpg'],
    ozellikler: {
      'İç özellikler': 'Her katta banyo ve WC, Ebeveyn banyosu',
      'Dış özellikler': 'Bahçe, Otomatik sulama, Uzaktan kumandalı garaj kapısı',
      Not: '282 m² arsa üzerinde 3 katlı'
    }
  },
  {
    no: '20197001', kaynak: 'emlakjet', durum: 'satilik', tur: 'Daire',
    baslik: 'Kayacık’ta sıfır binada, yerden ısıtmalı 2+1',
    fiyat: 4850000, il: 'Kocaeli', ilce: 'Karamürsel', mahalle: 'Kayacık', tarih: '2026-12-12',
    oda: '2+1', brut: 95, net: 90, kat: '2', katSayisi: 3, binaYasi: '0 (oturuma hazır)', isitma: 'Yerden ısıtma',
    banyo: 1, mutfak: 'Kapalı', balkon: 'Var', asansor: 'Var', otopark: 'Açık otopark', esya: 'Eşyasız',
    kullanim: 'Boş', site: 'Hayır', aidat: 250, tapu: 'Kat mülkiyetli', takas: 'Yok',
    foto: ['img/20197001-1.jpg', 'img/20197001-2.jpg', 'img/ornek-mutfak-1.jpg', 'img/ornek-yatak-1.jpg', 'img/ornek-banyo-1.jpg', 'img/ornek-yatak-2.jpg', 'img/ornek-manzara-1.jpg'],
    ozellikler: { Manzara: 'Deniz, Köprü', Muhit: 'Yüzme havuzu, Devlet hastanesi, Market' }
  },
  {
    no: '20193832', kaynak: 'emlakjet', durum: 'satilik', tur: 'Arsa',
    baslik: '4 Temmuz’da deniz manzaralı, konut imarlı 1.912 m² arsa',
    fiyat: 22000000, il: 'Kocaeli', ilce: 'Karamürsel', mahalle: '4 Temmuz', tarih: '2026-12-11',
    brut: 1912, imar: 'Konut', tapu: 'Müstakil tapulu', kredi: 'Hayır', takas: 'Yok',
    foto: ['img/20193832-1.jpg', 'img/20193832-2.jpg', 'img/ornek-zeytin-3.jpg', 'img/ornek-manzara-1.jpg', 'img/ornek-villa-3.jpg', 'img/ornek-zeytin-1.jpg'],
    ozellikler: {
      Altyapı: 'Elektrik, Su, Doğalgaz, Dört tarafı yol',
      Manzara: 'Deniz, Şehir',
      Muhit: 'Sağlık ocağı, İtfaiye, Okullar, D-100’e yakın'
    }
  },
  {
    no: '20190498', kaynak: 'emlakjet', durum: 'kiralik', tur: 'Daire',
    baslik: 'Gölcük Donanma’da çarşıya yakın, eşyalı kiralık 2+1',
    fiyat: 22000, il: 'Kocaeli', ilce: 'Gölcük', mahalle: 'Donanma', tarih: '2026-12-10',
    oda: '2+1', brut: 95, net: 85, kat: '2', katSayisi: 5, binaYasi: '26-30', isitma: 'Doğalgaz sobası',
    banyo: 1, mutfak: 'Kapalı', balkon: 'Var', asansor: 'Yok', otopark: 'Açık otopark', esya: 'Eşyalı',
    kullanim: 'Boş', site: 'Hayır', depozito: 22000, tapu: 'Kat irtifaklı',
    foto: ['img/20190498-1.jpg', 'img/20190498-2.jpg', 'img/ornek-salon-1.jpg', 'img/ornek-mutfak-1.jpg', 'img/ornek-yatak-1.jpg', 'img/ornek-banyo-1.jpg', 'img/ornek-yatak-2.jpg', 'img/ornek-manzara-1.jpg', 'img/ornek-salon-2.jpg'],
    ozellikler: { Muhit: 'Çarşı ve market yürüme mesafesinde', 'Ulaşım': 'Ana yol, Servis güzergâhı' }
  },
  {
    no: '20169374', kaynak: 'emlakjet', durum: 'satilik', tur: 'Daire',
    baslik: 'Kayacık’ta sıfır binada 2+1 çatı dubleks',
    fiyat: 5350000, il: 'Kocaeli', ilce: 'Karamürsel', mahalle: 'Kayacık', tarih: '2026-12-04',
    oda: '2+1', brut: 87, kat: '4', katSayisi: 5, binaYasi: '0 (oturuma hazır)', isitma: 'Kombi (doğalgaz)',
    banyo: 1, mutfak: 'Açık (Amerikan)', balkon: 'Var', asansor: 'Var', otopark: 'Açık otopark', esya: 'Eşyasız',
    kullanim: 'Boş', site: 'Hayır', aidat: 400, tapu: 'Kat mülkiyetli', takas: 'Var',
    foto: ['img/20169374-1.jpg', 'img/ornek-mutfak-1.jpg', 'img/ornek-yatak-1.jpg', 'img/ornek-banyo-1.jpg', 'img/ornek-yatak-2.jpg', 'img/ornek-manzara-1.jpg', 'img/ornek-salon-2.jpg', 'img/ornek-mutfak-2.jpg'],
    ozellikler: {
      'İç özellikler': 'Fiber internet, Yüz tanıma ve parmak izi, Ankastre mutfak, Duşakabin, Parke',
      'Dış özellikler': 'PVC doğrama, Isı ve ses yalıtımı',
      Cephe: 'Doğu, Batı, Güney',
      Muhit: 'Semt pazarı, Hastane, Okul, Cami',
      'Ulaşım': 'Deniz otobüsü, Dolmuş, Minibüs'
    }
  },
  {
    no: '20129171', kaynak: 'emlakjet', durum: 'satilik', tur: 'Daire',
    baslik: 'Ereğli’de denize 100 metre, manzaralı 3+1',
    fiyat: 2350000, eskiFiyat: 2450000, il: 'Kocaeli', ilce: 'Karamürsel', mahalle: 'Tepeköy', tarih: '2026-12-04',
    oda: '3+1', brut: 105, net: 95, kat: '5', katSayisi: 5, binaYasi: '31 ve üzeri', isitma: 'Soba',
    banyo: 1, mutfak: 'Kapalı', balkon: 'Var', asansor: 'Yok', otopark: 'Açık otopark', esya: 'Eşyasız',
    kullanim: 'Mülk sahibi', site: 'Hayır', tapu: 'Kat irtifaklı', takas: 'Yok',
    foto: ['img/20129171-1.jpg', 'img/20129171-2.jpg', 'img/ornek-yatak-1.jpg', 'img/ornek-banyo-1.jpg', 'img/ornek-yatak-2.jpg', 'img/ornek-manzara-1.jpg', 'img/ornek-salon-2.jpg', 'img/ornek-mutfak-2.jpg', 'img/ornek-yatak-3.jpg', 'img/ornek-banyo-2.jpg'],
    ozellikler: {
      'İç özellikler': 'Fiber internet, Duşakabin, Parke',
      Cephe: 'Kuzey, Doğu, Batı, Güney',
      Manzara: 'Deniz, Boğaz, Yeşil alan',
      Muhit: 'Ereğli Kumyalı plajına 100 m, Semt pazarı, Okul, Cami'
    }
  },
  {
    no: '20156282', kaynak: 'emlakjet', durum: 'kiralik', tur: 'Daire',
    baslik: 'Gazanferkent’te havuzlu sitede kiralık 4+1 çatı dubleks',
    fiyat: 32500, il: 'Kocaeli', ilce: 'Karamürsel', mahalle: 'Dereköy', tarih: '2026-12-01',
    oda: '4+1', brut: 206, net: 170, kat: '4', katSayisi: 5, binaYasi: '11-15', isitma: 'Kombi (doğalgaz)',
    banyo: 3, mutfak: 'Kapalı', balkon: 'Var', asansor: 'Var', otopark: 'Açık otopark', esya: 'Eşyasız',
    kullanim: 'Boş', site: 'Evet', aidat: 3450, depozito: 32500, tapu: 'Kat mülkiyetli',
    foto: ['img/20156282-1.jpg', 'img/20156282-2.jpg', 'img/ornek-salon-1.jpg', 'img/ornek-mutfak-1.jpg', 'img/ornek-yatak-1.jpg', 'img/ornek-banyo-1.jpg', 'img/ornek-yatak-2.jpg'],
    ozellikler: {
      'İç özellikler': 'Ebeveyn banyosu, Küvet, Duşakabin, Parke, Kiler, Fiber internet',
      Site: '7/24 güvenlik, Kamera, Açık havuz, Çocuk parkı, Spor sahaları',
      Manzara: 'Deniz, Boğaz, Şehir, Yeşil alan',
      'Ulaşım': 'Osmangazi Köprüsü’ne yaklaşık 10 dakika'
    }
  },
  {
    no: '19249343', kaynak: 'emlakjet', durum: 'satilik', tur: 'Arsa',
    baslik: 'Tepeköy’de 1.078 m² satılık zeytinlik',
    fiyat: 2250000, il: 'Kocaeli', ilce: 'Karamürsel', mahalle: 'Tepeköy', tarih: '2026-09-30',
    brut: 1078, imar: 'Zeytinlik', tapu: 'Müstakil tapulu', kredi: 'Hayır', takas: 'Yok',
    foto: ['img/19249343-1.jpg', 'img/ornek-zeytin-2.jpg', 'img/ornek-zeytin-3.jpg', 'img/ornek-manzara-1.jpg', 'img/ornek-villa-3.jpg', 'img/ornek-zeytin-1.jpg']
  }
];
