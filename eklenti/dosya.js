// Sahibinden'in "Tüm ilanlar" dosyasını (zip) okur ve siteyle karşılaştırır. Hem eklenti hem scripts/esitle.mjs kullanır.
globalThis.FDGD = (() => {
  // Taşınmaz ve sahip bilgisi, ada ve parsel siteye gerekmez: gönderilmez
  const GIZLI = /^(Ada No|Parsel No|Pafta No|Taşınmaz Numarası|Gayrimenkul Sahibi|Kimden|m² Fiyatı|Emlak Tipi|Site Adı|Takas)$/;
  const goster = async b => new DataView(await b.arrayBuffer()), I = 0xffffffff;

  // Döner: Map(dosya adı → { yontem, boy, acik, yer })
  async function dizin(zip) {
    const son = await goster(zip.slice(Math.max(0, zip.size - 65557)));
    let e = son.byteLength - 22;
    while (e >= 0 && son.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Zip dosyası değil.');
    let boy = son.getUint32(e + 12, true), bas = son.getUint32(e + 16, true);
    if ((boy === I || bas === I || son.getUint16(e + 10, true) === 0xffff) && e >= 20 && son.getUint32(e - 20, true) === 0x07064b50) { // 4 GB'tan büyük dosya biçimi
      const y = Number(son.getBigUint64(e - 12, true)), d = await goster(zip.slice(y, y + 56));
      boy = Number(d.getBigUint64(40, true)); bas = Number(d.getBigUint64(48, true));
    }
    const d = await goster(zip.slice(bas, bas + boy)), m = new Map(), coz = new TextDecoder();
    for (let i = 0; i + 46 <= d.byteLength && d.getUint32(i, true) === 0x02014b50;) {
      const n = d.getUint16(i + 28, true), x = d.getUint16(i + 30, true), ad = coz.decode(new Uint8Array(d.buffer, i + 46, n));
      const g = { yontem: d.getUint16(i + 10, true), boy: d.getUint32(i + 20, true), acik: d.getUint32(i + 24, true), yer: d.getUint32(i + 42, true) };
      for (let j = i + 46 + n, s = j + x; j + 4 <= s; j += 4 + d.getUint16(j + 2, true)) if (d.getUint16(j, true) === 1) {
        let k = j + 4;
        for (const a of ['acik', 'boy', 'yer']) if (g[a] === I) { g[a] = Number(d.getBigUint64(k, true)); k += 8; }
      }
      if (!ad.endsWith('/')) m.set(ad.split('/').at(-1), g);
      i += 46 + n + x + d.getUint16(i + 32, true);
    }
    return m;
  }

  async function al(zip, g) {
    if (g.acik > 5e7) throw new Error('Dosya çok büyük.');
    const h = await goster(zip.slice(g.yer, g.yer + 30)), b = g.yer + 30 + h.getUint16(26, true) + h.getUint16(28, true), v = zip.slice(b, b + g.boy);
    if (g.yontem === 0) return v;
    if (g.yontem !== 8) throw new Error('Zip biçimi tanınmadı.');
    return new Response(v.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
  }

  // Açıklamadaki HTML, düzenleme sayfasındaki satırlara çevrilir
  const duzMetin = h => String(h).replace(/\r?\n/g, ' ').replace(/<(br|\/p|\/div|\/li|\/h\d)[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');

  // Yalnız sitede kullanılan bilgiler kalır. Konum, ilanın Sahibinden'deki haritada görünen yeridir
  const sadelestir = liste => liste.map(x => {
    const yer = String(x.Konum || '').split(',').map(Number);
    return {
      disa: String(x['İlan no']), baslik: String(x['Başlık'] || '').trim(), metin: duzMetin(x['Açıklama'] || ''), kategori: x.Kategoriler, adres: x.Adres, fiyat: x.Fiyat,
      konum: yer.length === 2 && yer.every(n => Number.isFinite(n) && n) ? yer.map(n => Math.round(n * 1e5) / 1e5) : undefined,
      alanlar: Object.fromEntries(Object.entries(x['Özellikler'] || {}).filter(([k, v]) => v !== null && v !== '' && !GIZLI.test(k))),
      gorseller: x['Aktif Görsel Listesi'] || []
    };
  });

  // İlan dosyası değilse null döner. zaman: dosyanın hazırlandığı an, "2026-12-24T15:42"
  async function oku(zip) {
    const d = await dizin(zip), ad = [...d.keys()].find(k => /^ilanBilgileri.*\.json$/i.test(k));
    if (!ad) return null;
    const l = JSON.parse(await (await al(zip, d.get(ad))).text())['İlan Listesi'], t = ad.match(/_(\d\d)(\d\d)(\d{4})_(\d\d)(\d\d)/);
    if (!Array.isArray(l) || !l.length || !t) return null;
    return { zaman: `${t[3]}-${t[2]}-${t[1]}T${t[4]}:${t[5]}`, ilanlar: sadelestir(l), dizin: d };
  }

  const ozet = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');

  // Karşılaştırma için sitenin bilinen hâli (site/eklenti/site.json). zaman: son değişikliğin anı; onceki: incelemedeki düzenlemeden önceki hâl
  const gorunum = (ilanlar, kaynak) => ilanlar.map(l => { const k = kaynak[l.id] || {}; return { id: l.id, no: k.no, disa: l.disa, ad: l.baslik.tr, baslik: k.baslik, fiyat: l.fiyat, konum: l.konum, onceki: k.onceki, bitis: k.bitis, link: !!l.sahibinden, zaman: k.zaman, guncel: l.guncel, foto: l.foto }; });

  const ad = s => String(s ?? '').replace(/[<>]/g, '').slice(0, 140).replace(/\s+/g, ' ').trim().toLocaleUpperCase('tr'), sayi = s => Number(String(s ?? '').replace(/\D/g, ''));
  const gun = zaman => new Date(zaman + 3 * 36e5).toISOString().slice(0, 10); // Türkiye'deki gün

  // Düzenlenen ilan incelemedeyken Sahibinden eski hâlini gösterir. Üç saat sonra hâlâ eskiyse düzenleme kabul edilmemiştir, eski hâli geçerlidir
  const INCELEME = 3 * 36e5;
  const eskiHali = (s, fiyat, baslik, zaman) => !!s.onceki && zaman - s.onceki.zaman < INCELEME && fiyat === s.onceki.fiyat && ad(baslik) === ad(s.onceki.baslik);
  // Listedeki satır siteden farklı mı
  const farkli = (s, x, simdi) => !!x.bitis && x.bitis !== s.bitis || !!x.link && !s.link
    || !!x.fiyat && !eskiHali(s, x.fiyat, x.baslik, simdi) && (x.fiyat !== s.fiyat || !!x.baslik && ad(x.baslik) !== ad(s.baslik));
  // Dosya hazırlandıktan sonra değişmiş mi. Eski kayıtlarda yalnız gün var
  const sonra = (s, zaman) => s.zaman ? s.zaman > zaman : s.guncel > gun(zaman);

  // Bir değişikliğin Furkan'a gösterilen adı
  const adi = o => o.baslik || { liste: 'İlan listesi', dosya: 'İlan dosyası', kalkti: `${o.no} numaralı ilanın kaldırılması` }[o.tur] || 'İlan';

  // zaman: dosyanın hazırlandığı an
  // Dosyadaki ilan sitede hangisi? Önce dosya numarası, sonra ortak fotoğraflar, sonra başlık. foto: fotoğraf özetleri
  function esle(ilanlar, site, zaman) {
    const bos = new Set(site), esler = ilanlar.map(() => null), bul = f => ilanlar.forEach((x, i) => { if (esler[i]) return; const s = f(x); if (s) { esler[i] = s; bos.delete(s); } });
    bul(x => [...bos].find(s => s.disa === x.disa));
    bul(x => {
      const k = new Set(x.foto.map(f => f.slice(0, 10)));
      const [n, s] = [...bos].map(s => [s.foto.filter(f => k.has(f)).length, s]).sort((a, b) => b[0] - a[0])[0] || [0];
      return n >= 2 && n >= Math.min(k.size, s.foto.length) / 2 && s;
    });
    bul(x => { const b = [...bos].filter(s => ad(s.baslik) === ad(x.baslik) && s.fiyat === sayi(x.fiyat)); return b.length === 1 && b[0]; });
    const degisen = ilanlar.filter((x, i) => {
      const s = esler[i], f = x.foto.map(y => y.slice(0, 10));
      return s && !sonra(s, zaman) && !eskiHali(s, sayi(x.fiyat), x.baslik, zaman) && (s.fiyat !== sayi(x.fiyat) || ad(s.baslik) !== ad(x.baslik) || x.konum && String(x.konum) !== String(s.konum) || f.some(y => !s.foto.includes(y)) || s.foto.some(y => !f.includes(y)));
    });
    // Dosya hazırlandıktan sonra eklenen ya da düzenlenen ilan dosyada yok diye kalkmaz
    return { esler, yeni: ilanlar.filter((_, i) => !esler[i]), degisen, kalkan: [...bos].filter(s => !sonra(s, zaman) && (s.zaman || s.disa || s.guncel < gun(zaman))) };
  }

  // Listede yazan yayından kalkma tarihi geçmiş ilanlar. Uzatılan ilanın yeni tarihi liste açılınca gelir.
  // Son on günde hiç yeni tarih gelmediyse eklenti çalışmıyor olabilir: site kendi kendine boşalmasın diye hiçbiri kalkmaz.
  function dolanlar(site, simdi = Date.now()) {
    const t = s => Date.parse(`${s.bitis}:00+03:00`), h = site.filter(t);
    if (!h.length || Math.max(...h.map(t)) < simdi + 20 * 864e5) return [];
    return h.filter(s => t(s) < simdi).sort((a, b) => t(a) - t(b)).slice(0, 8);
  }

  return { dolanlar, oku, al, ozet, duzMetin, sadelestir, gorunum, esle, adi, ad, gun, eskiHali, farkli, sonra, INCELEME };
})();
