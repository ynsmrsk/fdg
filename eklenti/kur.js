// Kurulum sayfasında (site/eklenti/) çalışır: bağlantıdaki anahtarı arka plana verir, sonucu sayfaya yazar.
(async function bagla() {
  const { hazir, tekrar } = await chrome.runtime.sendMessage({ is: 'bagla', anahtar: location.hash.slice(1) }).catch(() => ({}));
  const son = await fetch('/eklenti/surum.json', { cache: 'no-store' }).then(r => r.json()).catch(() => ({}));
  const eski = son.surum && son.surum !== chrome.runtime.getManifest().version;
  document.documentElement.dataset.eklenti = hazir ? eski ? 'eski' : 'hazir' : tekrar ? 'bekle' : 'anahtar';
  if (tekrar) setTimeout(bagla, 5000);
})();
