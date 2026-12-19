import {JSDOM} from 'jsdom';
const dir=new URL('../public/', import.meta.url).pathname;
import fs from 'fs';
let html=fs.readFileSync(dir+'index.html','utf8');
for (const f of ['ilanlar.js','app.js']) html=html.replace(`<script src="${f}"></script>`,()=>`<script>${fs.readFileSync(dir+f,'utf8')}</script>`);
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/#',beforeParse(w){w.requestAnimationFrame=f=>setTimeout(f,0);
 w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')};
 w.matchMedia=()=>({matches:false});w.scrollTo=()=>{};w.Element.prototype.scrollBy=function(){};w.Element.prototype.scrollIntoView=function(){};
 w.addEventListener('error',e=>console.log('ERR',e.message,e.filename,e.lineno));}});
const w=dom.window,d=w.document,wait=ms=>new Promise(r=>setTimeout(r,ms));
await wait(80);
const go=async h=>{w.location.hash=h;await wait(30)};
const cnt=()=>d.querySelector('#count').textContent;
console.log('home rails',d.querySelectorAll('#rows .rail-sec').length,'cards',d.querySelectorAll('#rows .card').length,'chips',d.querySelectorAll('#quick .chip').length);
await go('ilanlar'); console.log('all',cnt());
await go('ilanlar-kiralik'); console.log('kiralik',cnt());
await go('ilanlar-satilik-daire-oda3'); console.log('satilik daire 3+1',cnt(), d.querySelector('#active').textContent.trim());
d.querySelector('#sort').value='artan';d.querySelector('#sort').dispatchEvent(new w.Event('change'));await wait(10);
console.log('hash after sort',w.location.hash,'first',d.querySelector('#results .price').textContent);
await go('ilanlar-villa-golcuk'); console.log('villa golcuk',cnt(),'| tips:',[...d.querySelectorAll('[data-loosen]')].map(b=>b.textContent).join(' / '));
d.querySelector('[data-loosen]').click();await wait(10);console.log('after loosen',cnt(),w.location.hash);
const q=d.querySelector('#q');q.value='kayacik';q.dispatchEvent(new w.Event('input'));console.log('q kayacik',cnt());
q.value='';q.dispatchEvent(new w.Event('input'));
d.querySelector('#fbtn').click();const cb=d.querySelector('#o-tur input[value=Arsa]');cb.checked=true;cb.dispatchEvent(new w.Event('input',{bubbles:true}));
console.log('arsa via form',cnt(),d.querySelector('#fgo').textContent,w.location.hash,'filters open',d.querySelector('#filters').open);
const pm=d.querySelector('#pmax');pm.value='5000000';pm.dispatchEvent(new w.Event('input',{bubbles:true}));console.log('max 5M',cnt(),pm.value,w.location.hash);
d.querySelector('#fgo').click();await wait(250);console.log('filters closed',!d.querySelector('#filters').open);
// favs
await go('ilanlar-x');await go('ilanlar');d.querySelector('#results [data-fav]').click();
await go('ilanlar');d.querySelectorAll('#results [data-fav]')[1].click();
console.log('fav count',d.querySelector('#favn').textContent);
await go('favoriler');console.log('favs view',d.querySelectorAll('#favlist .card').length,'cmp hidden',d.querySelector('#cmpbtn').hidden);
d.querySelector('#cmpbtn').click();console.log('compare rows',d.querySelectorAll('#cbody tbody tr').length,'cols',d.querySelectorAll('#cbody thead th').length,'open',d.querySelector('#compare').open);
d.querySelector('#compare [data-close]').click();await wait(250);
// detail
await go('ilan-20129171');console.log('detail',d.querySelector('#detail').open,d.querySelector('#dbody h1').textContent,'|',d.querySelector('.sub').textContent,'| kv',d.querySelectorAll('#dbody .kv div').length);
d.querySelector('#detail [data-close]').click();await wait(250);console.log('after close hash',w.location.hash,'open',d.querySelector('#detail').open);
await go('iletisim');console.log('home shown',!d.querySelector('#home').hidden);
// view toggle
await go('ilanlar');d.querySelector('#vbtn').click();console.log('compact',d.querySelector('#results').classList.contains('compact'));
// similar
await go('ilanlar');await go('ilan-20217014');const sim=d.querySelectorAll('#dbody .similar .card');console.log('similar',sim.length,[...sim].map(c=>c.querySelector('a.meta').hash).join(' '));
sim[0].querySelector('a.meta').click();await wait(60);console.log('after similar click',w.location.hash,d.querySelector('#dbody h1').textContent,'len',w.history.length);
d.querySelector('#detail [data-close]').click();await wait(300);console.log('closed to',w.location.hash,'open',d.querySelector('#detail').open);
// oda hidden for arsa
await go('ilanlar-oda3');d.querySelector('#fbtn').click();await wait(50);
const odaFs=d.querySelector('#o-oda').parentElement;console.log('oda visible',!odaFs.hidden);
const arsa=d.querySelector('#fform input[name=tur][value=Arsa]');arsa.checked=true;arsa.dispatchEvent(new w.Event('input',{bubbles:true}));
console.log('after arsa: oda hidden',odaFs.hidden,'hash',w.location.hash,'count',d.querySelector('#count').textContent);
const daire=d.querySelector('#fform input[name=tur][value=Daire]');daire.checked=true;daire.dispatchEvent(new w.Event('input',{bubbles:true}));
console.log('after daire: oda hidden',odaFs.hidden);
// unfav in favs view keeps card
await go('favoriler');const before=d.querySelectorAll('#favlist .card').length;d.querySelector('#favlist [data-fav]').click();
console.log('favs unfav: cards',before,'->',d.querySelectorAll('#favlist .card').length,'badge',d.querySelector('#favn').textContent,'cmp hidden',d.querySelector('#cmpbtn').hidden);
d.querySelector('#favlist [data-fav]').click();console.log('refav badge',d.querySelector('#favn').textContent,'cmp hidden',d.querySelector('#cmpbtn').hidden);
await go('');await go('favoriler');console.log('revisit cards',d.querySelectorAll('#favlist .card').length);
await go('ilanlar-kiralik');d.querySelector('#fbtn').click();await wait(50);console.log('kiralik placeholder',d.querySelector('#pmin').placeholder);
// photo tour
await go('ilanlar');await go('ilan-20217014');
d.querySelector('#dbody .gal img').click();await wait(60);
console.log('tour hash',w.location.hash,'open',d.querySelector('#tour').open,'imgs',d.querySelectorAll('#tshots img').length,'count',d.querySelector('#tcount').textContent,'detail still',d.querySelector('#detail').open);
d.querySelector('#tour').dispatchEvent(new w.Event('cancel',{cancelable:true}));await wait(300);
console.log('after esc hash',w.location.hash,'tour',d.querySelector('#tour').open,'detail',d.querySelector('#detail').open);
d.querySelector('#dbody .mosaic [data-tour="1"]').click();await wait(60);console.log('mosaic click hash',w.location.hash,'tour',d.querySelector('#tour').open,'count',d.querySelector('#tcount').textContent);
d.querySelector('#tour [data-close]').click();await wait(300);console.log('x closes tour',d.querySelector('#tour').open,w.location.hash);
d.querySelector('#detail [data-close]').click();await wait(300);console.log('detail closed',d.querySelector('#detail').open,w.location.hash);
// touch drag if supported
console.log('Touch support',typeof w.Touch, typeof w.TouchEvent);
const touch=(el,type,x,y)=>{const ev=new w.Event(type,{bubbles:true,cancelable:true});ev.touches=[{clientX:x,clientY:y}];el.dispatchEvent(ev);return ev;};
await go('ilan-20217014');const det=d.querySelector('#detail');const tgt=d.querySelector('#dbody h1');
touch(tgt,'touchstart',100,100);await wait(40);touch(tgt,'touchmove',102,140);await wait(60);const mv=touch(tgt,'touchmove',103,180);await wait(80);
console.log('drag transform',det.style.transform,'prevented',mv.defaultPrevented);
touch(tgt,'touchend',103,180);await wait(300);console.log('after small drag open',det.open,'hash',w.location.hash,'transform',det.style.transform);
touch(tgt,'touchstart',100,100);touch(tgt,'touchmove',100,150);touch(tgt,'touchmove',100,300);touch(tgt,'touchend',100,300);await wait(300);
console.log('after big drag open',det.open,'hash',w.location.hash);
// horizontal swipe should not drag
await go('ilan-20217014');const g=d.querySelector('#dbody .gal');touch(g,'touchstart',200,100);const hm=touch(g,'touchmove',120,110);touch(g,'touchmove',60,112);
console.log('horizontal: transform',JSON.stringify(det.style.transform),'prevented',hm.defaultPrevented);touch(g,'touchend',60,112);
d.querySelector('#dbody .gal img').click();await wait(60);const tr=d.querySelector('#tour'),ts=d.querySelector('#tshots');
touch(ts,'touchstart',100,100);await wait(30);touch(ts,'touchmove',100,150);await wait(30);touch(ts,'touchmove',100,320);
console.log('tour drag',ts.style.transform,tr.style.backgroundColor);touch(ts,'touchend',100,320);await wait(300);
console.log('tour closed',!tr.open,'detail',d.querySelector('#detail').open,w.location.hash,'ts transform',JSON.stringify(ts.style.transform));
