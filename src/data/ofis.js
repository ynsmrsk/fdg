// Hakkımızda sayfasının bilgileri
import yorumlar from './yorumlar.json';

export const OFIS = {
  // Ofisin Endeksa sayfasındaki kendi sloganı
  slogan: { tr: 'Güvenle Başlar, Değerle Büyür', en: 'Begins with trust, grows in value', ar: 'تبدأ بالثقة وتكبر بالقيمة' },
  google: { adet: 104, puan: 5 }, // 28.12.2026
  // Google yorumlarından somut bir şey anlatanlar, yazıldığı gibi: { ad, metin, vurgu, dil, is, puan, kalem }. vurgu: metnin en somut parçası, kalem varsa onunla çizilir.
  // is: yorumda açıkça yazan iş (i18n abt.did), yazmıyorsa boş kalır
  yorumlar,
  // gorev: ofisin Hepsiemlak sayfasındaki gibi (i18n abt.job)
  ekip: [
    { ad: 'Furkan Demir', gorev: 'sahip' },
    { ad: 'Behçet Türköz', gorev: 'danisman' },
    { ad: 'Hakkı Demir', gorev: 'danisman' }
  ]
};
