// Kurulum sayfasında (site/eklenti/) çalışır: bağlantıdaki anahtarı arka plana verir, sonucu sayfaya yazar.
(async function bagla() {
  const { hazir, tekrar } = await chrome.runtime.sendMessage({ is: 'bagla', anahtar: location.hash.slice(1) }).catch(() => ({}));
  document.documentElement.dataset.eklenti = hazir ? 'hazir' : tekrar ? 'bekle' : 'anahtar';
  if (tekrar) setTimeout(bagla, 5000);
})();
