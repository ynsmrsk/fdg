# Furkan Demir Gayrimenkul

Ofisin ilan sitesi. Derleme adımı yok: `public/` klasöründeki HTML, CSS ve JavaScript olduğu gibi yayınlanır.

## Yayın

`main` dalına her push, Cloudflare Workers Builds ile otomatik yayınlanır (`npx wrangler deploy`, ayarlar `wrangler.json` içinde).

## Dosyalar

- `public/index.html`, `style.css`, `app.js`: site
- `public/ilanlar.js`: ilan verisi
- `public/img/`: fotoğraflar; `-s.jpg` kartlar için küçük kopya
- `test/ui.test.mjs`: arayüz testi (`npm i jsdom` sonra `node test/ui.test.mjs`)

## Yerelde bakmak

```sh
npx wrangler dev
```

## Fotoğraflar

`public/img/ornek-*.jpg` galeriyi denemek için Unsplash lisanslı örnek fotoğraflardır, ilanların kendi fotoğrafları değildir. Furkan'ın gerçek fotoğrafları gelince kaldırılacak.
