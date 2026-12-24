import BILGI from '../data/foto.json' with { type: 'json' };

// Hazır boylar (scripts/foto.mjs). Yenisi eklenirse bütün fotoğraflar yeniden üretilmeli
export const ENLER = [120, 400, 720, 1280];

export function foto(ad) {
  if (!BILGI[ad]) throw new Error(`Fotoğraf yok: ${ad}`);
  const [w, h, amb] = BILGI[ad], src = en => `/foto/${ad}-${en}.avif`;
  // Küçük fotoğraf büyütülmez: dosyanın gerçek eni yazılır
  const set = (...enler) => enler.filter((en, i) => !i || enler[i - 1] < w).map(en => `${src(en)} ${Math.min(en, w)}w`).join(', ');
  return { w, h, amb, src, kart: set(400, 720), genis: set(400, 720, 1280), kapak: `/foto/${ad}-og.jpg` };
}
