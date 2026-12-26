// Hangi sayfada olunduğunu izler ve olanları arka plana bildirir.
(() => {
  const adim = () => location.pathname.match(/\/ilan-ver\/adim-(\d)/)?.[1];
  const bildir = m => { try { return chrome.runtime.sendMessage(m).catch(() => {}); } catch { clearInterval(saat); } }; // eklenti yenilendiyse eski sayfa susar
  let son = {}, bitenNo = '';

  function bak() {
    if (location.pathname.endsWith('/ilanlarim')) {
      const l = FDG.liste(), o = JSON.stringify(l);
      // Sekme ya da sayfa değişirken satırlar eski kalabilir: iki kez aynı görülen gönderilir
      if (l && o === son.liste && o !== son.gonderilen) { son.gonderilen = o; bildir({ is: 'olay', olay: l }); }
      son.liste = o;
      return;
    }
    son.liste = son.gonderilen = ''; // listeye dönünce yeniden okunur. Açık bekleyen liste yeniden gönderilmez: eskimiş olabilir
    if (!location.pathname.startsWith('/ilan-ver')) return;
    if (adim() === '2') {
      const f = FDG.form(), o = JSON.stringify(f);
      if (f && o !== son.form) { son.form = o; son.ozellik = ''; bitenNo = ''; bildir({ is: 'taslak', form: f }); }
      return;
    }
    const z = FDG.ozellikler(), t = FDG.bilgiler(), y = JSON.stringify([z, t]);
    if (z && y !== son.ozellik) { son.ozellik = y; bildir({ is: 'ozellik', ozellikler: z, onizleme: t }); }
    const b = FDG.bitti();
    if (b && b.no !== bitenNo) { bitenNo = b.no; son = {}; bildir({ is: 'bitti', ...b }); } // aynı ilan yeniden açılırsa baştan okunur
  }

  // Fotoğrafın aslı eklendiği anda alınır; Sahibinden'e giden dosyaya dokunulmaz
  let sira = Promise.resolve();
  function asil(dosyalar) {
    for (const d of dosyalar) if (/^image\/(jpeg|png|webp)$/.test(d.type)) sira = sira.then(async () => {
      const b = await createImageBitmap(d), o = Math.min(1, 1920 / Math.max(b.width, b.height));
      const t = new OffscreenCanvas(Math.round(b.width * o), Math.round(b.height * o)), c = t.getContext('2d');
      c.fillStyle = '#fff'; c.fillRect(0, 0, t.width, t.height); c.drawImage(b, 0, 0, t.width, t.height); b.close();
      const v = new Uint8Array(await (await t.convertToBlob({ type: 'image/jpeg', quality: .92 })).arrayBuffer());
      let s = ''; for (let i = 0; i < v.length; i += 32768) s += String.fromCharCode(...v.subarray(i, i + 32768));
      await bildir({ is: 'foto', veri: btoa(s) });
    }).catch(() => {});
  }
  addEventListener('change', e => { if (e.target.matches?.('input[type=file].photo-upload-input')) asil([...e.target.files]); }, true);
  addEventListener('drop', e => { if (adim() === '2' && !e.target.closest?.('[class*="video"]')) asil([...e.dataTransfer?.files || []]); }, true);

  // "İlanı Yayından Kaldır" düğmesi: pencere kapanınca ilan kalkmış demektir; açık kalırsa vazgeçilmiştir
  addEventListener('click', e => {
    const d = e.composedPath().find(x => x.matches?.('button, a, sui-button'));
    if (!d || !/^İlanı Yayından Kaldır$/i.test(FDG.yazi(d))) return;
    const p = d.closest('efes-modal-container'), no = p && FDG.kaldirma(p);
    if (!no) return;
    const acik = () => p.isConnected && p.checkVisibility() && FDG.kaldirma(p) === no && d.isConnected && d.checkVisibility();
    let n = 0;
    const t = setInterval(() => {
      if (!acik()) { clearInterval(t); bildir({ is: 'olay', olay: { tur: 'kalkti', no } }); } else if (++n > 60) clearInterval(t);
    }, 500);
  }, true);

  const saat = setInterval(bak, 700);
})();
