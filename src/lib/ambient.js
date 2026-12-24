// Fotoğrafın alt yarısının koyulaştırılmış rengi: yazı bu zeminin üstünde okunur. Fotoğraf eklenirken bir kez hesaplanır (scripts/foto.mjs)
export async function ambient(img, w, h) {
  const { data } = await img.extract({ left: 0, top: h >> 1, width: w, height: h - (h >> 1) }).resize(16, 8, { fit: 'fill' }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const sum = [0, 0, 0];
  let all = 0;
  // Canlı renkler daha çok sayılır, yoksa her fotoğraf griye döner
  for (let i = 0; i < data.length; i += 3) {
    const px = [data[i], data[i + 1], data[i + 2]], weight = .1 + (Math.max(...px) - Math.min(...px)) / 255;
    px.forEach((v, j) => { sum[j] += v * weight; });
    all += weight;
  }
  const mean = sum.map(v => v / all), grey = (mean[0] + mean[1] + mean[2]) / 3;
  const rgb = mean.map(v => Math.max(0, grey + (v - grey) * 1.5)), light = .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
  return rgb.map(v => Math.min(255, Math.round(v * 42 / Math.max(1, light)))).join(' ');
}
