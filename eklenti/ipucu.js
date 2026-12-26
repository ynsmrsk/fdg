// Sahibinden sayfasının köşesinde (yukle.html'de düğmenin altında) kısa bilgi gösterir: değişikliğin sitede ne yapacağı ve inen ilan dosyasıyla eşitleme sorusu.
(() => {
  const yer = location.protocol === 'chrome-extension:' && document.getElementById('kart');
  let kutu, saat;
  const el = (ad, sinif, yazi) => { const e = document.createElement(ad); if (sinif) e.className = sinif; if (yazi) e.textContent = yazi; return e; };
  function kapat() { clearTimeout(saat); kutu?.remove(); kutu = null; }

  function goster(icerik, sure) {
    kapat();
    kutu = el('div');
    const g = kutu.attachShadow({ mode: 'closed' }), k = el('div', yer ? 'k s' : 'k'), stil = el('style'), ust = el('div', 'u'), x = el('button', 'x', '×');
    stil.textContent = `
      .k { position: fixed; right: 20px; bottom: 20px; z-index: 2147483647; box-sizing: border-box; width: 340px; max-width: calc(100vw - 40px); max-height: calc(100vh - 40px); overflow: auto; padding: 14px 16px 16px; border-radius: 16px; background: #fff; color: #1b2a20; border: 1px solid #e4e2da; box-shadow: 0 6px 28px rgb(27 42 32 / .1); font: 15px/1.45 system-ui, sans-serif; }
      .k.s { position: static; width: auto; max-width: none; max-height: none; box-shadow: none; }
      .u { display: flex; justify-content: space-between; align-items: center; font-size: 13px; color: #5d6a61; margin-bottom: 4px; }
      .x { all: unset; cursor: pointer; font-size: 20px; line-height: 1; padding: 6px; margin: -6px; color: #5d6a61; }
      b, .b { font-weight: 650; } p, ul { margin: 0; } ul { padding: 0; margin-top: 8px; list-style: none; display: grid; gap: 3px; } li { overflow-wrap: anywhere; }
      li.a { padding-left: 14px; color: #5d6a61; font-size: 14px; }
      .d { display: flex; gap: 8px; margin-top: 14px; } .d button { all: unset; cursor: pointer; padding: 9px 16px; border-radius: 12px; font-weight: 600; font-size: 14px; border: 1px solid #e4e2da; } .d .e { background: #f5bd3d; border-color: #f5bd3d; }
      button:focus-visible { outline: 2px solid #2c4a37; outline-offset: 2px; }`;
    k.setAttribute('role', 'status');
    x.setAttribute('aria-label', 'Kapat');
    x.onclick = () => { icerik.kapaninca?.(); kapat(); };
    ust.append(el('span', '', 'Web siteniz'), x);
    k.append(ust, ...icerik.parca);
    g.append(stil, k);
    (yer || document.documentElement).append(kutu);
    if (sure) saat = setTimeout(kapat, sure);
  }

  function sor({ toplam, yeni, degisen, kalkan }) {
    const cevap = evet => () => { kapat(); chrome.runtime.sendMessage({ is: 'dosya', evet }).catch(() => {}); };
    const liste = el('ul'), dugmeler = el('div', 'd'), evet = el('button', 'e', 'Eşitle'), hayir = el('button', '', 'Şimdi değil');
    const satir = (n, yazi, adlar = []) => { if (!n) return; const s = el('li'); s.append(el('b', '', n), ` ${yazi}`); liste.append(s, ...adlar.map(a => el('li', 'a', a))); };
    satir(yeni.length, 'yeni ilan eklenecek', yeni);
    satir(degisen, 'ilan güncellenecek');
    satir(kalkan.length, 'ilan siteden kalkacak', kalkan); // kalkacakların hepsi yazılır
    evet.onclick = cevap(true); hayir.onclick = cevap(false);
    dugmeler.append(evet, hayir);
    goster({ kapaninca: cevap(false), parca: [el('p', '', `İnen dosyada ${toplam} ilan var. Site bu dosyayla eşitlensin mi?`), ...liste.children.length ? [liste] : [], dugmeler] });
  }

  // Siteye geçmeyen değişiklikler: [[ad, neden]]
  function sorunlar(sorun) {
    const liste = el('ul');
    for (const [ad, neden] of sorun) liste.append(el('li', '', ad), el('li', 'a', neden));
    goster({ kapaninca: () => chrome.runtime.sendMessage({ is: 'gorundu' }).catch(() => {}), parca: [el('p', 'b', 'Siteye geçmeyenler'), liste] });
  }

  chrome.runtime.onMessage.addListener(m => {
    if (m.is === 'ipucu') goster({ parca: [el('p', '', m.yazi)] }, m.kal ? 0 : 8000);
    if (m.is === 'sor') sor(m);
    if (m.is === 'sorun') sorunlar(m.sorun);
    if (m.is === 'kapat') kapat();
  });
  chrome.runtime.sendMessage({ is: 'acildi' }).catch(() => {}); // dosya inerken ya da sonuç gelince Sahibinden açık değildiyse şimdi gösterilir
})();
