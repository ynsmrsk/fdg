// Telefonda listeden açılan ilan aşağı çekilerek kapanır: sayfa parmağın altında küçülür, arkasında liste görünür,
// bırakınca fotoğraf ve yazılar kartlarına uçar (layer.js). Yalnız sayfanın en başındayken ve ilk hareket aşağıya doğruysa
// başlar; kaydırmak, fotoğrafları çevirmek, haritayı gezmek eskisi gibidir
import { $, onPage, reduced } from './ui.js';
import { canPull, leave, lift, sink } from './layer.js';

const root = document.documentElement;
const FAR = 110, FLING = .5; // bu kadar çekilince ya da bu hızla (px/ms) aşağı fırlatılınca kapanır
let page, state = 'off', x0, y0, bx, by, x = 0, y = 0, past, timer;

// Çektikçe küçülür, yavaşlayarak; yukarı itilince direnir
const shape = () => `translate(${x}px, ${y < 0 ? -12 * (1 - 1 / (1 - y / 40)) : y}px) scale(${1 - .3 * Math.max(0, y) / (Math.max(0, y) + 420)})`;
const draw = () => { page.style.transform = shape(); };
function clear() {
  clearTimeout(timer);
  state = 'off';
  page.style.transform = page.style.transformOrigin = '';
  sink();
}
function back() {
  state = 'off';
  root.classList.add('let-go');
  page.style.transform = 'none';
  timer = setTimeout(clear, reduced() ? 0 : 420);
}
function down(e) {
  if (state === 'drag') { if (e.touches.length > 1) back(); return; }
  const t = e.touches[0], live = root.classList.contains('pulling');
  state = 'off';
  if (e.touches.length > 1 || scrollY > 1 || !canPull() || (visualViewport?.scale || 1) > 1.01) return;
  if ($('.mnu[open], dialog[open], .lb') || e.target.closest('dialog, input, textarea, :is(.on-map, .on-street) :is(.g-map, .g-street)')) return;
  state = 'wait';
  x0 = t.clientX; y0 = t.clientY; bx = by = 0;
  past = [[performance.now(), y0]];
  if (!live) return;
  // Yerine dönerken yakalanan sayfa parmağın altında durur
  clearTimeout(timer);
  const m = new DOMMatrixReadOnly(getComputedStyle(page).transform);
  root.classList.remove('let-go');
  bx = x = m.e; by = y = m.f;
  draw();
  state = 'drag';
}
function move(e) {
  if (state !== 'drag' && state !== 'wait') return;
  const t = e.touches[0], mx = t.clientX - x0, my = t.clientY - y0;
  if (state === 'wait') {
    if (!mx && !my) return;
    // İlk harekette karar verilir: iPhone bir kez kendi kaydırmaya başlarsa durdurulamaz
    if (!e.cancelable || my <= 0 || my < Math.abs(mx) * 1.2) return void (state = 'off');
    if (my < 4) return void e.preventDefault();
    if (!canPull()) return void (state = 'off');
    state = 'drag';
    x0 = t.clientX; y0 = t.clientY; // karar için geçen yol sıçrama olmasın
    page.style.transformOrigin = `${x0}px ${y0 + scrollY}px`;
    lift();
  }
  e.preventDefault();
  past.push([performance.now(), t.clientY]);
  if (past.length > 12) past.shift();
  x = bx + t.clientX - x0;
  y = by + t.clientY - y0;
  draw();
}
function up(e) {
  if (state !== 'drag') { if (state === 'wait') state = 'off'; return; }
  // Hız son 100 ms'den ölçülür; parmak durup kalktıysa fırlatma sayılmaz
  const now = performance.now(), near = past.filter(p => now - p[0] < 100), speed = near.length > 1 ? (near.at(-1)[1] - near[0][1]) / Math.max(1, near.at(-1)[0] - near[0][0]) : 0;
  if (Math.abs(y) > 6) addEventListener('click', stop, { capture: true });
  setTimeout(() => removeEventListener('click', stop, { capture: true }), 60);
  // Son anda yukarı itildiyse vazgeçilmiştir
  if (e.type !== 'touchend' || speed < -.2 || !(y > FAR || (speed > FLING && y > 24))) return back();
  state = 'off';
  leave({ now: shape(), origin: page.style.transformOrigin });
}
// Çekişin sonunda parmağın altındaki düğme ya da fotoğraf açılmaz
const stop = e => { if (e.isTrusted) { e.preventDefault(); e.stopImmediatePropagation(); } };

onPage(() => {
  if (!canPull() || page === $('.page')) return;
  page = $('.page');
  state = 'off';
  page.addEventListener('touchstart', down, { passive: true });
  page.addEventListener('touchmove', move, { passive: false });
  page.addEventListener('touchend', up);
  page.addEventListener('touchcancel', up);
});
