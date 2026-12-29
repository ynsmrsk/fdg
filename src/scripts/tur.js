// Hakkımızda'nın girişi: kaydırdıkça ilerleyen Karamürsel uçuşu. Resim ekranın dibinden ortaya çıkar; telefonda kenardan kenaradır, geniş ekranda büyüyüp ekranı doldurur;
// sonunda yerinde solar, sayfanın yazısı onun üstüne gelir.
// Kaydırmayla sarılan video takıldığı için kareler tek tek resimdir (scripts/tur.mjs). Hareket istemeyende ve betiksiz sayfada ilk kare duran bir fotoğraftır (site.css, .stage)
const stage = document.querySelector('.stage');
if (stage && matchMedia('(prefers-reduced-motion: no-preference) and (scripting: enabled)').matches) {
  const box = stage.querySelector('.tour'), hello = stage.querySelector('.hello'), canvas = stage.querySelector('canvas'), ctx = canvas.getContext('2d', { alpha: false });
  const { genis, telefon } = JSON.parse(stage.dataset.boy), wide = matchMedia('(min-width: 700px)'), tall = matchMedia('(min-height: 560px)'); // yan tutulan telefon geniş kareleri kullanır ama resim büyümez
  const NEAR = 8; // çözülmüş duran kareler: iki yanda bu kadarı. Hepsi çözülürse telefonun belleği yetmez
  const clamp = n => Math.min(1, Math.max(0, n)), ease = n => n * n * (3 - 2 * n);
  let set, blobs, ready, busy, geo, now = 0, goal = 0, dir = 1, drawn, raf = 0, last = 0, began = false;

  const draw = () => {
    const i = Math.round(now);
    let best = -1;
    for (const j of ready.keys()) if (best < 0 || Math.abs(j - i) < Math.abs(best - i)) best = j;
    if (best < 0 || best === drawn) return;
    ctx.drawImage(ready.get(best), 0, 0, canvas.width, canvas.height);
    drawn = best;
    canvas.style.opacity = 1;
  };
  // İnen karelerden sıradakine en yakın olanı çözer; iş tarayıcının ayrı kolunda yapılır, kaydırmayı bekletmez
  const decode = () => {
    const mine = set, c = Math.round(now);
    for (let d = 0; d <= NEAR && busy.size < 3; d++) for (const j of d ? [c + d * dir, c - d * dir] : [c]) {
      if (busy.size >= 3 || !blobs[j] || ready.has(j) || busy.has(j)) continue;
      busy.add(j);
      createImageBitmap(blobs[j]).then(b => {
        if (mine !== set) return b.close();
        busy.delete(j); ready.set(j, b);
        for (const k of ready.keys()) if (Math.abs(k - Math.round(now)) > NEAR + 2 && ready.size > NEAR) { ready.get(k).close(); ready.delete(k); }
        draw(); decode();
      }, () => { busy.delete(j); delete blobs[j]; }); // çözülmeyen kare atlanır, yanındaki çizilir
    }
  };
  // Önce seyrek, sonra araları: hızlı kaydıran da bütün turu görür
  const load = async () => {
    const mine = set, list = [];
    for (let step = 16; step; step >>= 1) for (let i = 0; i < mine.kare; i += step) if (!list.includes(i)) list.push(i);
    const pull = async () => {
      for (let i; mine === set && (i = list.shift()) !== undefined;) {
        const r = await fetch(`/tur/${mine.ad}/${String(i).padStart(3, '0')}.avif`).catch(() => null);
        if (r?.ok) { blobs[i] = await r.blob(); if (mine === set) decode(); }
      }
    };
    await Promise.all(Array.from({ length: 6 }, pull));
  };

  const measure = () => {
    const s = getComputedStyle(stage), px = n => parseFloat(s.getPropertyValue(n)), next = wide.matches ? genis : telefon;
    geo = { rise: px('--rise'), out: px('--out'), scrub: stage.offsetHeight - stage.firstElementChild.offsetHeight - px('--rise') - px('--out'), w: px('--w'), h: px('--h'), r: px('--r'), W: box.offsetWidth, H: box.offsetHeight, grow: wide.matches && tall.matches };
    if (next !== set) {
      ready?.forEach(b => b.close());
      set = next; blobs = []; ready = new Map(); busy = new Set(); drawn = undefined;
      canvas.width = set.w; canvas.height = set.h; canvas.style.opacity = 0; // ilk kareye kadar alttaki resim görünür
      if (began) load();
    }
    if (!geo.grow) { box.style.clipPath = ''; document.documentElement.classList.remove('on-tour'); }
    kick();
  };
  const tick = at => {
    raf = 0;
    const y = Math.max(0, -stage.getBoundingClientRect().top), up = clamp(y / geo.rise), p = clamp((y - geo.rise) / geo.scrub), off = clamp((y - geo.rise - geo.scrub) / geo.out);
    let move = `translateY(${(geo.rise * (1 - up)).toFixed(1)}px)`;
    hello.style.opacity = 1 - up; hello.style.filter = up && up < 1 ? `blur(${(up * 10).toFixed(1)}px)` : '';
    box.style.opacity = 1 - ease(off); box.style.visibility = off === 1 ? 'hidden' : '';
    hello.inert = up > .6;
    if (geo.grow) {
      // Resim bütünüyle küçükken başlar ve büyür: boyu ölçekle, ekranla oran farkı kırpmayla kapanır
      const g = ease(clamp(p / .36)), w = geo.w + (geo.W - geo.w) * g, h = geo.h + (geo.H - geo.h) * g, k = Math.max(w / geo.W, h / geo.H);
      move += ` scale(${k.toFixed(4)})`;
      box.style.clipPath = g === 1 ? 'none' : `inset(${((geo.H - h / k) / 2).toFixed(1)}px ${((geo.W - w / k) / 2).toFixed(1)}px round ${(geo.r * (1 - g) / k).toFixed(1)}px)`;
      document.documentElement.classList.toggle('on-tour', (geo.H - h) / 2 < 60 && off < .5); // resim ekranı kaplarken üst çubuk çekilir
    }
    box.style.transform = move;
    // Kare kaydırmayı yumuşakça izler: fare tekerleğinin basamakları görünmez
    const to = p * (set.kare - 1);
    if (to !== goal) { dir = to > goal ? 1 : -1; goal = to; }
    now = Math.abs(goal - now) < .4 ? goal : now + (goal - now) * (1 - Math.exp(-Math.min(at - last, 100) / 70)); // süreye bağlı: 60 ve 120 karede aynı hızda
    last = at;
    draw(); decode();
    if (now !== goal) raf = requestAnimationFrame(tick);
  };
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

  // Kareler sayfa oturduktan sonra iner; veri tasarrufu açıksa hiç inmez
  const begin = () => { if (!began && !navigator.connection?.saveData) { began = true; load(); } };
  measure();
  addEventListener('scroll', kick, { passive: true });
  new ResizeObserver(measure).observe(stage);
  if (document.readyState === 'complete') begin(); else addEventListener('load', () => setTimeout(begin, 300), { once: true });
}
