// Furkan'ın zaten açtığı Sahibinden sayfalarını okur. İlanlara dokunmaz, bir şeye basmaz, kendisi sayfa ya da veri istemez.
const FDG = (() => {
  const yazi = e => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  // Taşınmaz ve sahip bilgisi, ada, parsel ve özel notlar siteye gerekmez: hiç okunmaz
  const GIZLI = /^(Ada No|Parsel No|Pafta No|Taşınmaz Numarası|Gayrimenkul Sahibi|Kimden|m² Fiyatı|İlan No|İlan Tarihi|Emlak Tipi)$/;

  function liste(d = document) {
    const sekme = { 'Yayında': 'yayinda', 'Yayında Değil': 'degil' }[yazi(d.querySelector('.table-header .link-group a.active'))];
    const ilanlar = [...d.querySelectorAll('efes-monaco-classified-card')].map(k => {
      const no = yazi(k.querySelector('figcaption')).match(/\d{9,11}/)?.[0], fiyat = yazi(k.querySelector('.classified-item__header strong, strong')).match(/^([\d.]+) TL$/)?.[1];
      const z = yazi(k).match(/Yayından Kalkacağı Tarih:?\s*(\d\d)\.(\d\d)\.(\d{4})\s+(\d\d:\d\d)/);
      return no && { no, bitis: z ? `${z[3]}-${z[2]}-${z[1]}T${z[4]}` : '', baslik: yazi(k.querySelector('a.link-listing')), fiyat: fiyat ? +fiyat.replace(/\./g, '') : 0, link: k.querySelector('a[href*="/detay"]')?.href || '' };
    }).filter(Boolean);
    return sekme && ilanlar.length ? { tur: 'liste', sekme, ilanlar } : null;
  }

  const secili = s => s && s.selectedIndex >= 0 ? yazi(s.options[s.selectedIndex]).replace(/^Seçiniz$/, '') : '';

  function form(d = document) {
    const baslik = d.querySelector('#title'), fiyat = d.querySelector('#price'), metin = d.querySelector('#description .ql-editor');
    const kategori = [...d.querySelectorAll('.breadcrumb-list .breadcrumb-item')].map(yazi).join(', ');
    if (!baslik?.value || !fiyat?.value || !metin || !kategori.startsWith('Emlak')) return null;
    const alanlar = {}, bos = [];
    for (const e of d.querySelectorAll('.classified-field-wrapper[data-canonical-name^="a"]')) {
      const ad = yazi(e.querySelector('label.classified-field-label > span')), g = e.querySelector('select, input');
      if (!ad || !g || GIZLI.test(ad)) continue;
      const v = g.tagName === 'SELECT' ? secili(g) : g.type === 'checkbox' ? g.checked ? 'Evet' : 'Hayır' : g.value.trim();
      if (v) alanlar[ad] = v; else bos.push(ad);
    }
    return {
      tur: 'kayit', baslik: baslik.value.trim(), fiyat: fiyat.value, para: secili(d.querySelector('#priceCurrency')) || 'TL',
      kategori,
      adres: ['#city', '#town', '#quarter'].map(s => secili(d.querySelector(s))).join(' / '),
      alanlar, bos, metin: [...metin.children].map(yazi).join('\n'),
      fotolar: [...d.querySelectorAll('.photo-media-grid .photo-media-card img.photo-media-thumbnail')].map(i => i.src).filter(u => /\/photos\//.test(u))
    };
  }

  // İşaretli özellikler önizlemeden okunur: düzenleme sayfasında kapalı duran bölümler sayfada hiç yoktur
  function ozellikler(d = document) {
    const l = [...d.querySelectorAll('efes-preview-detail-tabs .classified-description li')];
    return l.length ? l.filter(x => x.classList.contains('selected')).map(yazi) : null;
  }

  // Önizlemedeki bilgi tablosu: düzenleme sayfasında okunamayan bir alan olursa buradan tamamlanır
  function bilgiler(d = document) {
    const s = {};
    for (const x of d.querySelectorAll('efes-preview-info-panel .classified-info-list li')) {
      const ad = yazi(x.querySelector('strong')), v = yazi(x.querySelector(':scope > span'));
      if (ad && v && v !== 'Belirtilmemiş' && !GIZLI.test(ad)) s[ad] = v;
    }
    return s;
  }

  // Son adım: "Tebrikler! İlanınız yayına alınmıştır!"
  function bitti(d = document) {
    const s = d.querySelector('efes-classified-success-page'), m = yazi(s), no = yazi(s?.querySelector('.classified-id')).match(/\d{9,11}$/)?.[0];
    return no ? { no, yayinda: /yayına alın/i.test(m) } : null;
  }

  // "#1234567890 İlanını Yayından Kaldır" penceresi
  const kaldirma = pencere => yazi(pencere).match(/#?(\d{9,11}) (No'?lu )?İlan[ıi]n?[ıi]? Yayından Kaldır/i)?.[1];
  return { yazi, liste, form, ozellikler, bilgiler, bitti, kaldirma };
})();
if (typeof module !== 'undefined') module.exports = FDG;
