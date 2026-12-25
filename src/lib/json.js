// Sayfaya gömülen veri: metindeki "<" bir etiketi kapatamaz
export const gom = v => JSON.stringify(v).replace(/</g, '\\u003c');
