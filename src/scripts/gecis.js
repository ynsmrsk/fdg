(() => {
  const $ = (s, el = document) => el.querySelector(s), path = u => u && new URL(u).pathname;
  let tapped, named = [], at = 0, turn = 0;
  const root = document.documentElement, phone = () => innerWidth < 900;
  const clear = () => { for (const el of named) el.style.viewTransitionName = ''; named = []; };
  const inView = el => { const b = el.getBoundingClientRect(); return b.width && b.bottom > 90 && b.top < innerHeight - 90 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
  // Öbür sayfaya giden kart; ilanın kendi sayfasındaysa galerisi. Ekranda değilse geçiş yapılmaz
  const parts = url => {
    if (!url || $('dialog[open]')) return;
    const c = [tapped, ...document.querySelectorAll('.card')].find(c => c?.isConnected && !c.closest('.similar') && path($('a.meta', c).href) === url && inView($('.ph', c)));
    const own = !c && !/\/(ilan|listing)\//.test(url) && $(phone() ? '.gal' : '.gal .shot');
    const all = c ? ['.ph', '.price', '.loc'].map(s => $(s, c)) : own && inView(own) ? [own, $('.d-top .price'), $('.d-main > .loc')] : null;
    return all?.every(Boolean) && all;
  };
  const tag = (el, n) => { el.style.viewTransitionName = n; named.push(el); };
  // Telefonda sayfanın resmi çekilmez: Safari o katmanı kendi çubuklarında kesiyor, renkler sıçrıyor, tam ekran solma da ağır geliyordu.
  // Tarayıcı yeni sayfayı tek karede gösterir, onun kendi fotoğrafı, fiyatı ve yeri eski yerlerinden kayar. Yalnız transform ve opacity oynar
  const fly = (all, box, y) => {
    const how = { duration: 420, easing: 'cubic-bezier(.3, .2, .1, 1)', fill: 'backwards' }, rtl = document.dir === 'rtl';
    const mine = ++turn, held = [], play = (el, frames, timing) => { const a = el.animate(frames, timing); a.pause(); held.push(a); return a; };
    const card = all[0].closest('.card'), tops = card ? [card] : [all[0], all[1]];
    for (const el of tops) { el.style.zIndex = 2; if (!card && el !== all[0]) el.style.position = 'relative'; }
    // İlanın yazıları, fotoğraf ve fiyat üstlerinden geçtikten sonra belirir
    const show = el => el && play(el, { opacity: [0, 1] }, { duration: 180, delay: 230, easing: 'ease-out', fill: 'backwards' });
    if (card) show($('.facts', card));
    // Yana kayan satır (ana sayfa) taşanı keser; hareket boyunca üstten ve alttan yer açılır, kartlar kıpırdamaz
    const rail = card?.closest('.rail');
    if (rail) Object.assign(rail.style, { paddingBlock: '100vh', marginBlock: '-100vh', pointerEvents: 'none' });
    if (!card) for (const s of ['.d-top > div', '.d-main > h1', '.d-main > h1 ~ ul']) show($(s));
    if (!card && box[0][1] < 66) play($('.veil b'), { opacity: [1, 0] }, how); // kart üst tülün altındaysa gölge birden kalkmaz
    const runs = all.map((el, i) => {
      for (const a of el.getAnimations()) a.cancel();
      const b = el.getBoundingClientRect(), [x, top, w, h, font] = box[i], size = parseFloat(getComputedStyle(el).fontSize);
      const k = i ? font / size : w / b.width, dx = rtl && i ? x + w - b.right : x - b.x, dy = top - (b.top + scrollY - y); // Safari dönülen sayfada kaydırmayı bir an 0 bildirir
      el.style.transformOrigin = rtl && i ? '100% 0' : '0 0';
      if (i === 2) show(el);
      return play(el, { transform: [`translate(${dx}px, ${dy}px) scale(${i === 2 ? 1 : k}, ${i ? i === 2 ? 1 : k : h / b.height})`, 'none'] }, how);
    });
    // Sayfanın ilk karesi ekrana geldikten sonra başlar: Safari dönülen sayfayı çizene dek süre işliyor, yolun yarısı tek karede atlanıyordu
    let frames = 0;
    const go = () => { if (++frames < 3) return requestAnimationFrame(go); for (const a of held) a.play(); };
    requestAnimationFrame(go);
    Promise.allSettled(runs.map(a => a.finished)).then(() => {
      if (mine !== turn) return; // yarıda kesilen hareket, yenisinin yerini silmesin
      for (const el of [...tops, ...all]) el.style.zIndex = el.style.position = el.style.transformOrigin = '';
      if (rail) rail.style.paddingBlock = rail.style.marginBlock = rail.style.pointerEvents = '';
    });
  };
  addEventListener('click', e => { tapped = e.target.closest?.('.card'); }, true);

  const skip = vt => { vt.ready.catch(() => {}); vt.finished.catch(() => {}); vt.skipTransition(); };
  addEventListener('pageswap', e => {
    if (!e.viewTransition) return;
    const all = parts(path(e.activation?.entry?.url));
    at = scrollY;
    tag(phone() || !all ? root : all[0], phone() || !all ? 'none' : 'shot');
    try {
      sessionStorage['fdg-shot'] = all ? JSON.stringify({ from: location.pathname, src: $('img', all[0])?.currentSrc,
        box: all.map(el => { const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height, parseFloat(getComputedStyle(el).fontSize)]; }) }) : '';
    } catch {}
    if (!all) skip(e.viewTransition);
  });

  let back = false;
  addEventListener('pageshow', e => { back = e.persisted; });
  addEventListener('pagereveal', e => {
    clear();
    const vt = e.viewTransition;
    if (!vt) return;
    // Nereden gelindiğini ayrılan sayfa yazar: telefonun kapatıp geri açtığı sekmede Safari (navigation.activation.from) boş veriyor
    let was = {};
    try { was = JSON.parse(sessionStorage['fdg-shot']); } catch {}
    const all = parts(was.from);
    if (!all) return skip(vt);
    if (phone()) {
      skip(vt); // vt yine de gerekli: parmakla geri kaydırınca (Safari sayfayı kendi oynatır) gelmez, ikinci bir hareket olmaz
      fly(all, was.box, back ? at : scrollY);
    } else {
      tag(all[0], 'shot'); // masaüstünde fiyat öbür fotoğrafların üstünden uçardı; yalnız fotoğraf büyür
      tag(root, 'none'); // eskisi canlı sayfanın üstünde söner
      vt.finished.catch(() => {}).then(clear);
    }
    // Büyük fotoğraf inene dek karttaki görünür
    const box = all[0], img = $('img', box);
    if (img) img.decoding = 'sync';
    if (was.src && img && !img.complete && !box.matches('.ph')) {
      box.style.background = `center / cover url("${was.src}")`;
      img.addEventListener('load', () => { box.style.background = ''; }, { once: true });
    }
  });
})();
