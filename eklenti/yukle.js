// Eklenti simgesine basınca açılan sayfa: durumu yazar, daha önce indirilen ilan dosyasını seçtirir.
const $ = id => document.getElementById(id);
async function durum() {
  const { anahtar, kuyruk = [], yeniSurum, anahtarEski } = await chrome.storage.local.get(['anahtar', 'kuyruk', 'yeniSurum', 'anahtarEski']);
  $('durum').textContent = !anahtar ? 'Eklenti siteye bağlı değil. Size gönderilen kurulum bağlantısını açın.'
    : anahtarEski ? 'Eklentinin siteyle bağlantısı yenilenmeli. Size gönderilen yeni kurulum bağlantısını açın.'
    : kuyruk.length ? `${kuyruk.length} değişiklik siteye gönderilmeyi bekliyor.` : 'Sahibinden\'deki değişiklikler siteye kendiliğinden geçiyor. Bekleyen değişiklik yok.';
  if (anahtar && yeniSurum && yeniSurum !== chrome.runtime.getManifest().version) {
    const a = document.createElement('a');
    a.href = KURULUM; a.textContent = 'Eklentinin yeni sürümünü kurun.';
    $('durum').append(' ', a);
  }
  $('sec').hidden = !anahtar || anahtarEski;
}
let adres;
function yukle(f) {
  if (!f) return;
  if (adres) URL.revokeObjectURL(adres);
  adres = URL.createObjectURL(f); // dosya kopyalanmaz, arka plan buradan okur
  chrome.runtime.sendMessage({ is: 'yukle', adres }).catch(() => {});
}
$('dosya').onchange = e => { yukle(e.target.files[0]); e.target.value = ''; };
$('sec').onclick = async () => {
  if (!self.showOpenFilePicker) return $('dosya').click();
  try { yukle(await (await showOpenFilePicker({ startIn: 'downloads', types: [{ description: 'Sahibinden çıktısı', accept: { 'application/zip': ['.zip'] } }] }))[0].getFile()); } catch (e) { if (e.name !== 'AbortError') $('dosya').click(); }
};
chrome.storage.onChanged.addListener(durum);
durum();
