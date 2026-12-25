// Eklenti, inen ilan dosyasını bununla karşılaştırıp neyin değişeceğini gösterir (eklenti/dosya.js)
import '../../../eklenti/dosya.js';
import ilanlar from '../../data/ilanlar.json';
import kaynak from '../../data/kaynak.json';

export const GET = () => new Response(JSON.stringify(globalThis.FDGD.gorunum(ilanlar, kaynak)));
