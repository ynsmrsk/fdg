import { useCallback, useEffect, useRef } from 'react';
import { useLightboxContext } from '@ramka/react';
import * as Lightbox from '@ramka/react/lightbox';

// İlan fotoğrafları ve tam ekran görüntüleyici (Ramka). Sayfanın geri kalanı React'sız.
const Arrow = ({ d }) => <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

// Sayfadaki galeri tam ekranda bakılan fotoğrafı izler; kapanınca fotoğraf ekranın dışına uçmaz
const FOLLOW = ['onChange', 'onOpenComplete', 'onClose'].map(type => ({ type, behavior: 'instant', inline: 'center' }));

// Ramka uçan fotoğrafın köşesini fotoğrafın kendisinden okur; bizde köşeyi dıştaki kutu (.gal) keser. Görüntüleyici açıkken
// kutunun köşesine denk gelen fotoğraf köşeleri kutununkiyle aynı olur, yoksa fotoğraf köşeli uçup sonunda birden yuvarlanır.
// Hep dursaydı galeri parmakla kayarken fotoğrafların arasında boşluk görünürdü
const CORNERS = [['TopLeft', 'left', 'top'], ['TopRight', 'right', 'top'], ['BottomRight', 'right', 'bottom'], ['BottomLeft', 'left', 'bottom']];
function round(shots) {
  const gal = shots.closest('.gal'), box = gal.getBoundingClientRect(), look = getComputedStyle(gal);
  for (const img of shots.querySelectorAll('.shot img')) {
    const b = img.getBoundingClientRect();
    const whole = Math.abs(b.width - box.width) < 2 && Math.abs(b.height - box.height) < 2; // telefonda her fotoğraf kutuyu doldurur; galeri henüz ona kaymamış olabilir
    img.style.borderRadius = CORNERS.map(([name, x, y]) => whole || Math.abs(b[x] - box[x]) < 2 && Math.abs(b[y] - box[y]) < 2 ? look[`border${name}Radius`] : '0px').join(' ');
  }
}
const square = shots => shots.querySelectorAll('.shot img').forEach(img => { img.style.borderRadius = ''; });

// imageRef yalnız önizlemenin kaynağıdır; ekrana uçan öğeyi morphRef belirler. Verilmezse fotoğraf yerine köşesiz düğme uçar
function Photo({ imageRef, morphRef, open, active, ...img }) {
  const ref = useCallback(el => { imageRef(el); morphRef(el); }, [imageRef, morphRef]);
  return <img ref={ref} {...img} />;
}

// Küçük resimler. Ramka'nın bu şeridi kendi kaymaz; bakılan fotoğrafınki hep ortaya gelir. Kendi ortalayan şeridi (ThumbnailStrip)
// parmakla kaydırılamadığı için kullanılmadı
function Thumbs({ photos, t }) {
  const { activeIndex } = useLightboxContext(), strip = useRef(null), shown = useRef(false);
  useEffect(() => {
    const el = strip.current, a = el.children[activeIndex].getBoundingClientRect(), b = el.getBoundingClientRect();
    const smooth = shown.current && !matchMedia('(prefers-reduced-motion: reduce)').matches; // açılırken kaymaz, yerinde durur
    el.scrollTo({ left: el.scrollLeft + a.x + a.width / 2 - b.x - b.width / 2, behavior: smooth ? 'smooth' : 'instant' });
    shown.current = true;
  }, [activeIndex]);
  return (
    <Lightbox.ThumbnailGroup ref={strip} className="thumbs" aria-label={t.photos}>
      {photos.map((p, i) => <Lightbox.Thumbnail key={i} index={i} aria-label={`${t.open} ${i + 1}`}><img src={p.thumb} alt="" loading="lazy" /></Lightbox.Thumbnail>)}
    </Lightbox.ThumbnailGroup>
  );
}

// Tam ekran görüntüleyici: ilan fotoğrafları ve ofisin belgeleri
function Viewer({ photos, t }) {
  return (
    <Lightbox.Portal>
      <Lightbox.Backdrop className="lb-bg" />
      <Lightbox.Content className="lb" aria-label={t.photos}>
        <Lightbox.Slides className="lb-slides" aria-roledescription={t.carousel} aria-label={t.photos}>
          {photos.map((p, i) => (
            <Lightbox.Slide key={i} className="lb-slide">
              <Lightbox.Item index={i} itemId={String(i)} aria-roledescription={t.slide} aria-label={`${i + 1} / ${photos.length}`}>
                <Lightbox.Zoom>
                  <Lightbox.Media width={p.w} height={p.h}><img src={p.big} alt={p.alt} draggable="false" /></Lightbox.Media>
                </Lightbox.Zoom>
              </Lightbox.Item>
            </Lightbox.Slide>
          ))}
        </Lightbox.Slides>
        <Lightbox.Close className="close" aria-label={t.close}>×</Lightbox.Close>
        <Lightbox.Previous className="tnav prev" aria-label={t.prev}><Arrow d="M15 6l-6 6 6 6" /></Lightbox.Previous>
        <Lightbox.Next className="tnav next" aria-label={t.next}><Arrow d="M9 6l6 6-6 6" /></Lightbox.Next>
        <div className="tbar">
          <Lightbox.Counter className="count" dir="ltr" />
          {photos.length > 1 && <Thumbs photos={photos} t={t} />}
        </div>
      </Lightbox.Content>
    </Lightbox.Portal>
  );
}

// Ofisin belgeleri (ana sayfa). Küçük resimde çerçeve yoktur, büyüğünde vardır: iki ayrı resim uçarken birbirine karışır (crossfade),
// yoksa çerçeve yol sonunda bir anda kaybolur
export function Docs({ photos, dir, t }) {
  return (
    <Lightbox.Root dir={dir}>
      <ul className="docs">
        {photos.map((p, i) => (
          <li key={i}>
            <Lightbox.Trigger itemId={String(i)} className="doc" crossfade="both" aria-label={`${t.open}: ${p.alt}`}>
              {refs => <Photo {...refs} src={p.src} width={p.iw} height={p.ih} alt="" loading="lazy" decoding="async" />}
            </Lightbox.Trigger>
            <p>{p.title}{p.note && <small>{p.note}</small>}</p>
          </li>
        ))}
      </ul>
      <Viewer photos={photos} t={t} />
    </Lightbox.Root>
  );
}

export default function Gallery({ photos, dir, t }) {
  const shots = useRef(null);
  useEffect(() => { // kuruldu: gecis.js sayfayı kaldırırken buna bakar
    const gal = shots.current.closest('.gal');
    gal.dataset.live = 1;
    gal.dispatchEvent(new Event('live'));
  }, []);
  return (
    <Lightbox.Root dir={dir} scrollTriggerIntoView={FOLLOW}>
      <blossom-carousel ref={shots} class="shots" suppressHydrationWarning
        onClickCapture={e => round(e.currentTarget)}
        onScroll={e => (document.querySelector('.lb') ? round : square)(e.currentTarget)}>
        {photos.map((p, i) => (
          <Lightbox.Trigger key={i} itemId={String(i)} className="shot" aria-label={`${t.open} ${i + 1}`}>
            {refs => <Photo {...refs} src={p.src} srcSet={p.srcset} sizes={p.sizes} width={p.w} height={p.h} alt={p.alt}
              loading={i ? 'lazy' : 'eager'} fetchPriority={i ? undefined : 'high'} decoding={i ? 'async' : 'sync'} />}
          </Lightbox.Trigger>
        ))}
      </blossom-carousel>
      {photos.length > 1 && (
        // Trigger değil: ilk fotoğrafın iki açanı olunca kapanış, telefonda gizli olan bu düğmeye gidiyordu
        <button type="button" className="btn all" aria-haspopup="dialog" onClick={e => e.currentTarget.closest('.gal').querySelector('.shot').click()}>
          <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /></svg>{t.all}
        </button>
      )}
      <Viewer photos={photos} t={t} />
    </Lightbox.Root>
  );
}
