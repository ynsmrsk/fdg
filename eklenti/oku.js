// Furkan'ın zaten açtığı Sahibinden sayfalarını okur. Sayfada hiçbir şeyi değiştirmez, kendisi sayfa ya da veri istemez.
const FDG = (() => {
  const yazi = e => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  // Taşınmaz ve sahip bilgisi, ada, parsel ve özel notlar siteye gerekmez: hiç okunmaz
  const GIZLI = /^(Ada No|Parsel No|Pafta No|Taşınmaz Numarası|Gayrimenkul Sahibi|Kimden|m² Fiyatı)$/;

  function liste(d = document) {
    const sekme = { 'Yayında': 'yayinda', 'Yayında Değil': 'degil' }[yazi(d.querySelector('.table-header .link-group a.active'))];
    const ilanlar = [...d.querySelectorAll('efes-monaco-classified-card')].map(k => {
      const no = yazi(k.querySelector('figcaption')).match(/\d{9,11}/)?.[0], fiyat = yazi(k.querySelector('.classified-item__header strong, strong')).match(/^([\d.]+) TL$/)?.[1];
      return no && { no, baslik: yazi(k.querySelector('a.link-listing')), fiyat: fiyat ? +fiyat.replace(/\./g, '') : 0, link: k.querySelector('a[href*="/detay"]')?.href || '' };
    }).filter(Boolean);
    return sekme && ilanlar.length ? { tur: 'liste', sekme, ilanlar } : null;
  }

  const secili = s => s && s.selectedIndex >= 0 ? yazi(s.options[s.selectedIndex]).replace(/^Seçiniz$/, '') : '';

  function form(d = document) {
    const baslik = d.querySelector('#title'), fiyat = d.querySelector('#price'), metin = d.querySelector('#description .ql-editor');
    if (!baslik?.value || !fiyat?.value || !metin) return null;
    const alanlar = {};
    for (const e of d.querySelectorAll('.classified-field-wrapper[data-canonical-name^="a"]')) {
      const ad = yazi(e.querySelector('label.classified-field-label > span')), g = e.querySelector('select, input');
      if (!ad || !g || GIZLI.test(ad)) continue;
      const v = g.tagName === 'SELECT' ? secili(g) : g.type === 'checkbox' ? g.checked ? 'Evet' : '' : g.value.trim();
      if (v) alanlar[ad] = v;
    }
    return {
      tur: 'kayit', baslik: baslik.value.trim(), fiyat: fiyat.value, para: secili(d.querySelector('#priceCurrency')) || 'TL',
      kategori: [...d.querySelectorAll('.breadcrumb-list .breadcrumb-item')].map(yazi).join(', '),
      adres: ['#city', '#town', '#quarter'].map(s => secili(d.querySelector(s))).join(' / '),
      alanlar, metin: [...metin.children].map(yazi).join('\n'),
      fotolar: [...d.querySelectorAll('.photo-media-grid .photo-media-card img.photo-media-thumbnail')].map(i => i.src).filter(u => /\/photos\//.test(u))
    };
  }

  // İşaretli özellikler önizlemeden okunur: düzenleme sayfasında kapalı duran bölümler sayfada hiç yoktur
  function ozellikler(d = document) {
    const l = [...d.querySelectorAll('efes-preview-detail-tabs .classified-description li')];
    return l.length ? l.filter(x => x.classList.contains('selected')).map(yazi) : null;
  }

  // Son adım: "Tebrikler! İlanınız yayına alınmıştır!"
  function bitti(d = document) {
    const m = yazi(d.querySelector('router-outlet ~ *') || d.body).replace(/\s+/g, ' ');
    if (!/Tebrikler\s?!/.test(m)) return null;
    const no = m.match(/İlan No\D{0,5}(\d{9,11})/i)?.[1] || m.match(/#(\d{9,11})/)?.[1];
    return no ? { no, yayinda: /yayına alın/i.test(m) } : null;
  }

  // "#1234567890 İlanını Yayından Kaldır" penceresi
  const kaldirma = pencere => yazi(pencere).match(/#?(\d{9,11}) (No'?lu )?İlan[ıi]n?[ıi]? Yayından Kaldır/i)?.[1];
  return { yazi, liste, form, ozellikler, bitti, kaldirma };
})();
if (typeof module !== 'undefined') module.exports = FDG;
