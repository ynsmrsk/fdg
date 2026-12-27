// Google Haritalar'ın "Paylaş › Harita yerleştir" adresi: anahtarsız ve ücretsiz. Görüntü değişirse Google en yakındakini açar
const EGIM = 6; // derece: üstten kesilen pay kadar yukarı bakar, ufuk ortada kalır
export const sokakAdres = ([id, enlem, boylam, yon]) => `https://www.google.com/maps/embed?pb=!4v1!6m8!1m7!1s${id}!2m2!1d${enlem}!2d${boylam}!3f${yon}!4f${EGIM}!5f0.4`;
// sokak.json'daki adı: yeri bilinen ilanda noktası, bilinmeyende mahallesi
export const sokakAd = l => l.konum?.join() ?? l.mahalle;
