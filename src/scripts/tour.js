import { $, $$, clamp, reduced, smooth, onPage, shotIndex, goToShot, openSheet } from './ui.js';

/* ---------- İlan fotoğraflarının tam ekran turu ---------- */
const shots = () => $('#tshots');
let at = -1;
function open(i) {
  openSheet($('#tour'));
  at = -1;
  goToShot(shots(), i);
  sync(i);
}
// Öndeki fotoğraf değişince sayaç, küçük resim ve oklar ona uyar; yakınlaştırma sıfırlanır
function sync(i) {
  const n = shots().children.length;
  if (i === at) return;
  at = i;
  resetZoom();
  $('#tcount').textContent = `${i + 1} / ${n}`;
  $('#tour .tnav.prev').hidden = i <= 0;
  $('#tour .tnav.next').hidden = i >= n - 1;
  const thumbs = $('#tthumbs');
  if (!thumbs) return;
  $$('button', thumbs).forEach((b, k) => b.toggleAttribute('aria-current', k === i));
  thumbs.children[i]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: smooth() });
}
const go = i => goToShot(shots(), clamp(i, 0, shots().children.length - 1), smooth());

document.addEventListener('click', e => {
  const el = e.target.closest('[data-tour], [data-shot], [data-tstep]');
  if (!el) return;
  if (el.dataset.tour) return open(+el.dataset.tour);
  if (el.dataset.shot) return go(+el.dataset.shot);
  go(shotIndex(shots()) + +el.dataset.tstep);
});

/* ---------- Turda yakınlaştırma: iki parmak, çift dokunuş, Ctrl/trackpad tekerleği, klavye ---------- */
const Z = { s: 1, x: 0, y: 0, img: null };
const shown = () => $(`#tshots .slide:nth-child(${shotIndex(shots()) + 1}) img`);
function apply(anim) {
  const img = Z.img;
  if (!img) return;
  // Büyütülmüş fotoğrafın kenarı ekranın içine kaçmaz
  const mx = Math.max(0, (img.offsetWidth * Z.s - innerWidth) / 2), my = Math.max(0, (img.offsetHeight * Z.s - innerHeight) / 2);
  Z.x = clamp(Z.x, -mx, mx);
  Z.y = clamp(Z.y, -my, my);
  img.style.transition = anim && !reduced() ? 'transform .25s ease-out' : 'none';
  img.style.transform = Z.s > 1 ? `translate(${Z.x}px, ${Z.y}px) scale(${Z.s})` : '';
  $('#tour').classList.toggle('zoomed', Z.s > 1);
}
// cx, cy ekran noktası: yakınlaştırma o noktanın etrafında olur
function zoomTo(s, cx, cy, anim = true) {
  Z.img ||= shown();
  if (!Z.img) return;
  s = clamp(s, 1, 4);
  const r = Z.img.getBoundingClientRect();
  const ox = r.left + r.width / 2 - Z.x, oy = r.top + r.height / 2 - Z.y;
  const px = (cx ?? ox) - ox, py = (cy ?? oy) - oy;
  Z.x = px - (px - Z.x) * s / Z.s;
  Z.y = py - (py - Z.y) * s / Z.s;
  Z.s = s;
  if (s === 1) Z.x = Z.y = 0;
  apply(anim);
}
const panBy = (dx, dy) => { Z.x += dx; Z.y += dy; apply(false); };
function resetZoom() {
  if (Z.img) { Z.s = 1; Z.x = Z.y = 0; apply(false); }
  Z.img = null;
}

onPage(() => {
  const t = $('#tour');
  if (!t) return;
  shots().addEventListener('shot', e => sync(e.detail));
  t.addEventListener('close', resetZoom);
  const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  let pinch = null, pan = null, lastTap = null, moved = false, sx = 0, sy = 0;
  t.addEventListener('touchstart', e => {
    moved = false;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    if (!e.target.closest('#tshots')) return;
    if (e.touches.length === 2) {
      e.preventDefault();
      pinch = { d: dist(...e.touches), s: Z.s };
      pan = null;
      t.classList.add('pinching');
    } else if (e.touches.length === 1 && Z.s > 1) pan = { x: sx, y: sy };
  }, { passive: false });
  t.addEventListener('touchmove', e => {
    const [a, b] = e.touches;
    if (Math.hypot(a.clientX - sx, a.clientY - sy) > 10) moved = true;
    if (pinch && b) {
      e.preventDefault();
      zoomTo(pinch.s * dist(a, b) / pinch.d, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2, false);
    } else if (pan && !b) {
      e.preventDefault();
      panBy(a.clientX - pan.x, a.clientY - pan.y);
      pan = { x: a.clientX, y: a.clientY };
    }
  }, { passive: false });
  t.addEventListener('touchend', e => {
    if (pinch && e.touches.length < 2) {
      pinch = null;
      t.classList.remove('pinching');
      if (Z.s < 1.1) zoomTo(1);
      return void (lastTap = null);
    }
    if (pan) return void (pan = null);
    // Çift dokunuş: dokunulan yere yakınlaşır, büyükken eski haline döner
    const p = e.changedTouches[0];
    if (moved) return void (lastTap = null);
    if (e.touches.length || !e.target.closest('#tshots')) return;
    const now = performance.now();
    if (lastTap && now - lastTap.t < 300 && Math.hypot(p.clientX - lastTap.x, p.clientY - lastTap.y) < 30) {
      Z.s > 1 ? zoomTo(1) : zoomTo(2.5, p.clientX, p.clientY);
      lastTap = null;
    } else lastTap = { t: now, x: p.clientX, y: p.clientY };
  });
  t.addEventListener('dblclick', e => {
    if (!e.target.closest('#tshots img') || matchMedia('(hover: none)').matches) return;
    Z.s > 1 ? zoomTo(1) : zoomTo(2.5, e.clientX, e.clientY);
  });
  // Büyükken fareyle sürüklemek fotoğrafı gezdirir, sırayı kaydırmaz
  t.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || Z.s <= 1 || !e.target.closest('#tshots')) return;
    e.stopPropagation();
    e.preventDefault();
    let x = e.clientX, y = e.clientY;
    const move = ev => { panBy(ev.clientX - x, ev.clientY - y); x = ev.clientX; y = ev.clientY; };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
  }, true);
  // Ctrl + tekerlek ve trackpad sıkıştırması imlecin olduğu yere yakınlaşır
  t.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      e.stopPropagation();
      return zoomTo(Z.s * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY, false);
    }
    if (Z.s > 1) { e.preventDefault(); e.stopPropagation(); panBy(-e.deltaX, -e.deltaY); }
  }, { passive: false, capture: true });
  // Safari masaüstü trackpad sıkıştırması
  if (!('ontouchstart' in window)) {
    let base = 1;
    t.addEventListener('gesturestart', e => { e.preventDefault(); base = Z.s; });
    t.addEventListener('gesturechange', e => { e.preventDefault(); zoomTo(base * e.scale, e.clientX, e.clientY, false); });
  }
});

// Turda klavye: oklar fotoğraf değiştirir (büyükken gezdirir), + − 0 yakınlaştırır
addEventListener('keydown', e => {
  if (!$('#tour')?.open || e.ctrlKey || e.metaKey || e.altKey) return;
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (arrows[e.key]) {
    e.preventDefault();
    const [x, y] = arrows[e.key];
    if (Z.s > 1) return panBy(-x * 50, -y * 50);
    if (x) go(shotIndex(shots()) + x * (document.dir === 'rtl' ? -1 : 1));
  } else if (e.key === '+' || e.key === '=') zoomTo(Z.s * 2);
  else if (e.key === '-' || e.key === '_') zoomTo(Z.s / 2);
  else if (e.key === '0') zoomTo(1);
});
