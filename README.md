# Furkan Demir Gayrimenkul

Ofisin ilan sitesi, [Astro](https://astro.build) ile. Türkçe `/`, İngilizce `/en/`, Arapça `/ar/`.

## Yayın

`main` dalına her push, Cloudflare Workers Builds ile yayınlanır: `npm run build`, sonra `npx wrangler deploy` (`dist/` klasörü, ayarlar `wrangler.json` içinde).

Beklemeden yayınlamak için: önce `git push`, sonra `npm run deploy` (yerelde derler, yalnız değişen dosyaları yükler). Push'un başlattığı derleme aynı sürümü yeniden yayınlar.

## Dosyalar

- `src/data/ilanlar.json`: ilanlar; başlık ve özellikler üç dilde. `kaynak` ilanın alındığı site, `id` bizim kalıcı numaramız
- `public/foto/`: fotoğrafların hazır boyları (AVIF), `src/data/foto.json`: ölçüleri ve renkleri. `scripts/foto.mjs` üretir; derlemede fotoğraf işlenmez
- `src/i18n.js`: arayüz yazıları, adresler ve değer çevirileri
- `src/pages/[...path].astro`: bütün sayfalar; görünümler `src/views/` içinde
- `src/scripts/`: tarayıcıdaki davranışlar (harita ve filtreler, favoriler)
- `src/components/Gallery.jsx`: ilan fotoğrafları ve tam ekran görüntüleyici ([Ramka](https://ramka.dev)); sitedeki tek React parçası, yalnız ilan sayfasında yüklenir
- `src/styles/site.css`: açık ve koyu tema sistemden gelir

## Adresler

- `/satilik/daire/`, `/kiralik/`, `/ilanlar/arsa/`: kategori sayfaları
- `/ilanlar/kayacik/`, `/satilik/daire/kayacik/`: bölge sayfaları; yalnız yeterince ilan varsa açılır (`src/lib/liste.js`)
- `?oda=2,3&min=…&max=…&bolge=kayacik&sira=artan`: filtre ve sıralama
- `/ilan/1001/`: ilan sayfası
- Eski `#ilan-…` ve `#ilanlar-…` bağlantıları ana sayfada yeni adreslere yönlenir

## İlanları eşitleme

`eklenti/` bir Chrome eklentisidir: simgesine dokununca ofisin herkese açık Emlakjet sayfasını okur (giriş gerekmez), siteyle farkını gösterir. Fiyatlar ve kalkan ilanlar tek dokunuşla, yeni ilanlar fotoğrafları seçilince geçer. Emlakjet görselleri eklentilere kapalı olduğu için fotoğraflar oradan alınmaz.

1. `npm run al` (eklentinin gönderdiklerini `src/data/` içine yazar, yayınlamaz)
2. Chrome'da `chrome://extensions` → Geliştirici modu → Paketlenmemiş öğe yükle → `eklenti/`

### Sahibinden dosyası

Sahibinden'deki "Tüm ilanlar" dosyası açılır, sonra: `node scripts/sahibinden.mjs <klasör>`. Yeni ilanlar eklenir; var olanların fiyatı ve fotoğrafları yenilenir, seçilmiş fotoğraf sırası korunur; dosyada artık olmayan ilanlar yalnız bildirilir. İlanın tam yeri, ada ve parseli yazılmaz. Yeni ilanın kısa açıklaması (`aciklama`, üç dilde en çok beş madde) elle yazılır.

## Yerelde

```sh
npm install
npm run dev
```

## Yazı tipi

Schibsted Grotesk (OFL), Fontsource'tan.
