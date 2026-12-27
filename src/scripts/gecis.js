(() => {
  const $ = (s, el = document) => el.querySelector(s), path = u => u && new URL(u).pathname, NAMES = ['shot', 'price', 'loc'];
  const move = document.head.appendChild(document.createElement('style'));
  let tapped, named = [];
  const clear = () => { document.documentElement.classList.remove('gelen'); for (const el of named) el.style.viewTransitionName = el.style.position = el.style.top = ''; named = []; };
  const inView = el => { const b = el.getBoundingClientRect(); return b.width && b.bottom > 90 && b.top < innerHeight - 90 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
  // Öbür sayfaya giden kart; ilanın kendi sayfasındaysa galerisi. Ekranda değilse geçiş yapılmaz
  const parts = url => {
    if (!url || $('dialog[open]')) return;
    const c = [tapped, ...document.querySelectorAll('.card')].find(c => c?.isConnected && !c.closest('.similar') && path($('a.meta', c).href) === url && inView($('.ph', c)));
    const own = !c && !/\/(ilan|listing)\//.test(url) && $(innerWidth < 900 ? '.gal' : '.gal .shot');
    const all = c ? ['.ph', '.price', '.loc'].map(s => $(s, c)) : own && inView(own) ? [own, $('.d-top .price'), $('.d-main > .loc')] : null;
    return all?.every(Boolean) && all;
  };
  const tag = (el, n) => { el.style.viewTransitionName = n; named.push(el); };
  const name = all => {
    tag(all[0], NAMES[0]);
    if (innerWidth >= 900) return; // masaüstünde fiyat öbür fotoğrafların üstünden uçardı; yalnız fotoğraf büyür
    tag(all[1], NAMES[1]); // ekranın az dışında da olsalar iki sayfada da adları olmalı; tek yanda kalan yazı yerinde belirir
    tag(all[2], NAMES[2]);
    // Fotoğraf üst çubuğun altından geçer
    for (const n of ['top', 'mbar']) if ($('.' + n)) tag($('.' + n), n);
  };
  addEventListener('click', e => { tapped = e.target.closest?.('.card'); }, true);

  const skip = vt => { vt.ready.catch(() => {}); vt.finished.catch(() => {}); vt.skipTransition(); };
  addEventListener('pageswap', e => {
    if (!e.viewTransition) return;
    const all = parts(path(e.activation?.entry?.url));
    if (!all) return skip(e.viewTransition);
    name(all);
    const box = all.map(el => { const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; });
    try { sessionStorage['fdg-shot'] = JSON.stringify({ from: location.pathname, src: $('img', all[0])?.currentSrc, box }); } catch {}
  });

  addEventListener('pagereveal', e => {
    clear();
    const vt = e.viewTransition;
    if (!vt) return;
    // Nereden gelindiğini ayrılan sayfa yazar: telefonun kapatıp geri açtığı sekmede Safari (navigation.activation.from) boş veriyor
    let was = {};
    try { was = JSON.parse(sessionStorage['fdg-shot']); } catch {}
    const all = parts(was.from);
    if (!all) return skip(vt);
    name(all);
    // Yeni sayfanın resmi çekilmez, kendisi görünür; eskisi üstünde söner. Resim Safari'nin alt çubuğunun arkasını kapsamıyor, orası boşalıp geri geliyordu
    tag(document.documentElement, 'none');
    document.documentElement.classList.add('gelen'); // yalnız gelen sayfada geçerli kurallar (site.css)
    // Tarayıcı en ve boyu da canlandırır; o iş ekran kartında yapılamaz ve takılır. Hareket yalnız kaydırma ve ölçekle yazılır;
    // varış yeri yazılmaz, tarayıcı bilir. Masaüstünde kart ile galerinin oranı ayrıdır, orada tarayıcınınki kalır
    move.textContent = named.slice(0, 3).map((el, i) => {
      const old = was.box?.[i], n = NAMES[i], b = el.getBoundingClientRect();
      if (!old || innerWidth >= 900) return '';
      const x = n === 'loc' && document.dir === 'rtl' ? old[0] + old[2] - b.width : old[0];
      return `@keyframes to-${n} { from { transform: translate(${x}px, ${old[1]}px)${n === 'loc' ? '' : ` scale(${old[2] / b.width}, ${old[3] / b.height})`}; } } ::view-transition-group(${n}) { animation-name: to-${n}; }`;
    }).join('');
    // Safari geri dönülen sayfada yapışık satırları kaydırılmamış yerinde yakalıyor (boş çıkıyor): geçiş boyunca aynı yerde yapışmadan dururlar.
    // Yerleri ölçülmez: Safari'nin çubuğu o sırada büyürken ölçü 39 piksel şaşar
    const bars = scrollY ? named.slice(3, -1).map(el => [el, getComputedStyle(el)]).filter(([, c]) => c.position === 'sticky').map(([el, c]) => [el, parseFloat(c.top)]) : [];
    const pin = () => { for (const [el, y] of bars) { el.style.top = '0px'; el.style.top = Math.max(0, y - el.getBoundingClientRect().top) + 'px'; } };
    for (const [el] of bars) el.style.position = 'relative';
    pin();
    addEventListener('scroll', pin);
    // Büyük fotoğraf inene dek karttaki görünür
    const box = all[0], img = $('img', box);
    if (was.src && img && !img.complete && !box.matches('.ph')) {
      box.style.background = `center / cover url("${was.src}")`;
      img.addEventListener('load', () => { box.style.background = ''; }, { once: true });
    }
    // Telefonda ilk kare hazırlanırken süre işliyor, hareketin başı görünmüyordu: saat ilk kare çizilince başlar
    vt.ready.then(() => {
      const anims = document.getAnimations().filter(a => a.effect?.pseudoElement?.startsWith('::view-transition') || a.animationName === 'fade-in');
      for (const a of anims) a.pause();
      requestAnimationFrame(() => requestAnimationFrame(() => { for (const a of anims) a.play(); }));
    }).catch(() => {});
    vt.finished.catch(() => {}).then(() => { removeEventListener('scroll', pin); clear(); });
  });
})();
