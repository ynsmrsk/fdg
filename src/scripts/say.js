// Ara, WhatsApp ve mülk formu düğmelerine kaç kez basıldığı sayılır (sayac/). Yalnız düğme ve ilan numarası gider; kimin bastığı bilinmez.
// Aynı cihazın aynı basışı günde bir sayılır, bunun için bugünün basışları cihazda durur
import { store } from './ui.js';

function say(dugme, ilan = '') {
  // Gerçek dokunuş ya da tuş ister: betiğin yaptığı tıklama sayılmaz. isTrusted olmaz, iPhone'da titreşim etiketi tıklamayı kendi yapar (haptic.js)
  if (!navigator.userActivation?.isActive || navigator.webdriver) return;
  const gun = new Date().toLocaleDateString('sv'), basis = `${dugme} ${ilan}`.trim(), eski = store('fdg-say'), bugun = eski?.gun === gun ? eski.basis : [];
  if (bugun.includes(basis)) return;
  store('fdg-say', { gun, basis: [...bugun, basis] });
  navigator.sendBeacon('https://say.furkandemirgayrimenkul.com', basis);
}
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="tel:"], a[href^="https://wa.me/"]');
  if (!a) return;
  const dugme = a.href.startsWith('tel:') ? 'ara' : 'wa';
  if (a.closest('.sell')) return say('sat-' + dugme);
  // İlan sayfasının kendi düğmeleri o ilana yazılır; alt bilgi ve menü ofisindir
  say(dugme, a.closest('main') ? location.pathname.match(/\/(?:ilan|listing)\/(\d+)\//)?.[1] : '');
}, { capture: true });
document.addEventListener('submit', e => { if (e.target.matches('form.sf')) say('form'); }, { capture: true });
