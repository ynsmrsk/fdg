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

`eklenti/` Furkan'ın bilgisayarında çalışan bir Chrome/Edge eklentisidir. Paneli yoktur: Sahibinden'de açtığı sayfaları okur, bir şeye basmaz, sayfa istemez. Her değişiklikten sonra sayfanın köşesinde sitede ne olacağını kısaca yazar (`eklenti/ipucu.js`).

- **İlan yayınlanınca ya da düzenlenince** ("Tebrikler" sayfası) bütün bilgiler ve fotoğraflar gönderilir. Fotoğrafın aslı, bilgisayardan eklendiği anda alınır.
- **İlan listesi açılınca** değişen fiyatlar ve ilan bağlantıları gönderilir. Bir ilanın listede görünmemesi kaldırıldığı anlamına gelmez.
- **İlan yayından kaldırılınca** siteden kalkar, bilgileri `arsiv.json` içinde 120 gün saklanır (sitede görünmez); yeniden yayınlanıp listede görününce aynı adresle kendiliğinden döner.
- **Yayın süresi dolunca** ilan kendiliğinden kalkar: listedeki "Yayından Kalkacağı Tarih" saklanır, geçince ilan en geç altı saat içinde siteden iner. Uzatılan ilanın yeni tarihi liste açılınca gelir. On gündür yeni tarih gelmediyse hiçbir ilan bu yolla kalkmaz. Alıcı altı saatte bir `/eklenti/site.json` içindeki tarihlere bakar, gerekiyorsa işi başlatır.
- **"Tüm ilanlar" dosyası inince** eklenti dosyayı okur, ne değişeceğini gösterip sorar; onaylanırsa site dosyayla eşitlenir (`eklenti/dosya.js`). Dosyadan sonra düzenlenen ilana dokunulmaz, yalnız ekranda gösterilen ilanlar kalkar. Sonra yüklemek için eklenti simgesine basılır, açılan sayfada dosya seçilir (`eklenti/yukle.html`).

`scripts/esitle.mjs` yalnız Sahibinden'de değişen alanı yazar (`kaynak.json` son görülen hâldir), sitede elle düzeltilen metin ve fotoğraf sırası korunur. Kısa açıklamalar `scripts/aciklama.mjs` içindeki kurallarla çıkar; tanınmayan cümle yalnız Türkçe sayfada görünür.

Yayın yolu (kimsenin bir şey yapması gerekmez):

1. Eklenti değişikliği alıcıya gönderir: `alici/`, ayrı bir Cloudflare Worker (`al.furkandemirgayrimenkul.com`). Alıcı bekletir, yarım dakika sonra GitHub'daki işi başlatır.
2. İş (`.github/workflows/yayinla.yml`, `scripts/yayinla.mjs`) değişiklikleri uygular, siteyi derler, önce fotoğrafları sonra sayfaları gönderir. Site derlenmezse yayınlanmaz; sorunlu kayıt ayrılır, alıcıda 30 gün durur, GitHub hatalı işi e-postayla bildirir.
3. Yayınlanan kayıt alıcıdan silinir. İş kayıtları herkese açıktır, ilan bilgisi yazılmaz.

Anahtarlar depoda durmaz. Alıcıda `EKLENTI_ANAHTARI`, `IS_ANAHTARI`, `GITHUB_ANAHTARI` (yalnız bu depoda Actions: yazma); GitHub'da `IS_ANAHTARI`. Eklenti anahtarını kurulum bağlantısından alır: `/eklenti/#<EKLENTI_ANAHTARI>`. Alıcıyı yayınlamak: `npx wrangler deploy -c alici/wrangler.json`.

Eklenti mağazada değildir, `/eklenti/` sayfasından indirilip kurulur. Yeni sürüm: `eklenti/manifest.json` içindeki `version` artırılır, `node scripts/paketle.mjs` çalıştırılır, push edilir. Kurulu eklentiler yeni sürümü simgelerinde haber verir; simgeye basınca kurulum bağlantısı çıkar, aynı sayfadan kurulunca eskisinin yerine geçer.

Bilgisayarda denemek için: `npm run al`, sonra `chrome://extensions` → Geliştirici modu → Paketlenmemiş öğe yükle → `eklenti/`. Gelenler `src/data/` içine yazılır, yayınlanmaz.

### Sahibinden dosyası

Eklenti dosya inince eşitlemeyi kendisi sorar. Elle aktarmak için dosya açılır, sonra: `node scripts/sahibinden.mjs <klasör>`. Aynı kurallarla yeni ve değişen ilanları işler, damgalı ya da küçültülmüş fotoğrafların yerine aslını koyar; dosyada artık olmayan ilanlar yalnız bildirilir. İlanın tam yeri, ada ve parseli yazılmaz.

## Düğme sayacı

Ara, WhatsApp ve mülk formu basışları sayılır: `src/scripts/say.js` gönderir, `sayac/` sayar (ayrı bir Cloudflare Worker, `say.furkandemirgayrimenkul.com`). Yalnız gün, ilan numarası, düğme ve sayı saklanır. Basış sayılır, tamamlanan arama ya da gönderilen mesaj bilinmez.

- Döküm: `npm run rapor` (bu ay) ya da `npm run rapor 2026-12`. Sayıların açık adresi yoktur, Cloudflare girişi ister.
- Sayacı yayınlamak: `npx wrangler deploy -c sayac/wrangler.json`. Site push edilince kendiliğinden yayınlanmaz.
- Saklanan bilgi değişirse gizlilik sayfası da değişir (`src/views/Privacy.astro`).

## Yerelde

```sh
npm install
npm run dev
```

## Yazı tipi

Schibsted Grotesk (OFL), Fontsource'tan.
