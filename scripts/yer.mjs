// Haritada yeri bilinmeyen mahallenin yaklaşık yeri (OpenStreetMap). Yaklaşık 1 km'ye yuvarlanır; ilanın tam yeri değildir.
const ADRES = process.env.FDG_HARITA || 'https://nominatim.openstreetmap.org/search'; // FDG_HARITA yalnız denemede

async function ara(q) {
  const r = await fetch(`${ADRES}?${new URLSearchParams({ q, format: 'jsonv2', countrycodes: 'tr', limit: 1 })}`, { headers: { 'User-Agent': 'emlak-harita/1.0' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`harita ${r.status}`);
  const [x] = await r.json(), yer = [x?.lat, x?.lon].map(n => Math.round(n * 100) / 100);
  return yer[0] > 35 && yer[0] < 43 && yer[1] > 25 && yer[1] < 46 ? yer : undefined;
}

export async function yerBul({ mahalle, ilce, il }) {
  for (const q of [`${mahalle} Mahallesi, ${ilce}, ${il}`, `${mahalle}, ${ilce}, ${il}`, `${ilce}, ${il}`]) {
    const y = await ara(q).catch(() => {});
    if (y) return y;
    await new Promise(r => setTimeout(r, 1100)); // saniyede en çok bir istek
  }
}
