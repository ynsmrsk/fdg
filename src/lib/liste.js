import { TURLER, BOLGELER, UI, href, listName, turKey } from '../i18n.js';

// Hangi ilan listelerinin kendi sayfası var. Bölge sayfası yalnız yeterince ilan varsa açılır; birkaç ilanlık benzer sayfalar Google'da zarar verir
const EN_AZ = { bolge: 4, dar: 5 };
export function lists(all) {
  const out = [], add = (page, min) => {
    const b = BOLGELER.find(b => b[0] === page.bolge);
    const list = all.filter(l => (!page.durum || l.durum === page.durum) && (!page.tur || turKey(l.tur) === page.tur) && (!b || b[2](l)));
    if (list.length >= min) out.push({ page, list });
  };
  for (const durum of [undefined, 'satilik', 'kiralik']) for (const tur of [undefined, ...Object.keys(TURLER)]) add({ durum, tur }, durum || tur ? 1 : 0);
  for (const [bolge] of BOLGELER) add({ bolge }, EN_AZ.bolge);
  for (const durum of ['satilik', 'kiralik']) for (const tur of Object.keys(TURLER)) for (const [bolge] of BOLGELER) add({ durum, tur, bolge }, EN_AZ.dar);
  return out;
}
const AD = ['durum', 'tur', 'bolge'];
export const same = (a, b) => AD.every(k => a[k] === b[k]);

// Listenin altındaki bağlantılar: bir adım daraltan listeler; daralmıyorsa komşu listeler ve bir adım geniş olanlar
export function related(all, page) {
  const others = lists(all).filter(x => !same(x.page, page) && AD.some(k => x.page[k])), given = AD.filter(k => page[k]), size = p => AD.filter(k => p[k]).length;
  const inside = others.filter(x => given.every(k => x.page[k] === page[k])), step = Math.min(...inside.map(x => size(x.page)));
  if (inside.length) return inside.filter(x => size(x.page) === step);
  const beside = others.filter(x => size(x.page) === given.length && given.every(k => x.page[k]) && given.filter(k => x.page[k] !== page[k]).length === 1);
  return [...beside, ...others.filter(x => size(x.page) === given.length - 1 && AD.every(k => !x.page[k] || x.page[k] === page[k]))];
}

// Google'daki yol: Ana sayfa › Satılık › Daire › Kayacık
export function crumbs(lang, site, all, page, title) {
  const t = UI[lang], { durum, tur, bolge } = page, has = lists(all);
  const steps = [{ durum }, tur && { durum, tur }, bolge && { durum, tur, bolge }].filter(p => p && has.some(x => same(x.page, p)));
  const name = p => p.bolge ? listName(lang, { bolge: p.bolge }) : p.tur ? t.tur[p.tur] : p.durum ? t[p.durum] : t.listings;
  const items = [[t.home, href(lang)], ...steps.map(p => [name(p), href(lang, p)]), ...(title ? [[title, href(lang, page)]] : [])];
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, to], i) => ({ '@type': 'ListItem', position: i + 1, name, item: new URL(to, site).href })) };
}
