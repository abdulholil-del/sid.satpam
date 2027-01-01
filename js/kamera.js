/* Kamera selfie + validasi GPS (dipakai presensi pegawai; dipakai ulang untuk satpam di Langkah 4) */
const Kamera = (() => {
  const rad = x => x * Math.PI / 180;
  const dist = (a, b, c, d) => { const p = rad(c - a), q = rad(d - b), h = Math.sin(p / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(q / 2) ** 2; return 2 * 6371000 * Math.asin(Math.sqrt(h)); };

  /* o: { judul, geo:{lat,lng,radius}, now:()=>ms, kirim: async({foto,lat,lng,akurasi}) => {success,message} } → Promise<boolean> */
  function buka(o) {
    return new Promise(resolve => {
      const ov = document.createElement('div'); ov.className = 'cam'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
      ov.innerHTML = `<div class="cam-in"><div class="cam-top"><button class="cam-x" data-x aria-label="Tutup kamera">‹</button><b>${esc(o.judul)}</b></div>
        <div class="cam-frame"><video playsinline muted autoplay></video><img class="cam-shot" alt="Hasil foto selfie" hidden><div class="cam-guide"></div>
        <div class="cam-time mono" data-t></div><p class="cam-msg" data-m>Menyalakan kamera…</p></div>
        <div class="card cam-gps"><span class="gpill" data-p>Mencari lokasi…</span><div class="mono cam-co" data-c>—</div></div>
        <p class="err" data-e role="alert"></p>
        <div class="cam-act"><button class="btn-primary" data-shot disabled>AMBIL FOTO</button><button class="btn-primary ok" data-send hidden>KIRIM PRESENSI</button><button class="ghost wide" data-re hidden>Ulangi Foto</button></div></div>`;
      document.body.appendChild(ov); document.body.style.overflow = 'hidden';
      const q = s => ov.querySelector(s), vid = q('video'), img = q('.cam-shot'), g = o.geo;
      let stream = null, wid = null, pos = null, foto = null, busy = false;
      const setE = m => q('[data-e]').textContent = m || '';
      const clock = setInterval(() => { q('[data-t]').textContent = new Date(o.now()).toLocaleTimeString('id-ID', { timeZone:'Asia/Jakarta', hour12:false }).replace(/\./g, ':') + ' WIB'; }, 1000);
      function done(ok) { clearInterval(clock); if (wid != null) navigator.geolocation.clearWatch(wid); if (stream) stream.getTracks().forEach(t => t.stop()); ov.remove(); document.body.style.overflow = ''; resolve(ok); }
      function upd() {
        const p = q('[data-p]'), c = q('[data-c]');
        if (!pos) return;
        const pts = g.titik && g.titik.length ? g.titik : [g], maxA = g.akurasi || 200; let best = null;
        pts.forEach(t => { const d = Math.round(dist(pos.lat, pos.lng, t.lat, t.lng)); if (!best || d - t.radius < best.d - best.t.radius) best = { t: t, d: d }; });   // titik terdekat
        const j = best.d, inn = j <= best.t.radius; pos.maxA = maxA;
        p.className = 'gpill ' + (inn ? 'in' : 'out'); p.textContent = inn ? 'Dalam radius' + (pts.length > 1 ? ' ' + best.t.nama : ' sekolah') + ' (' + j + ' m)' : 'Di luar radius (' + (j - best.t.radius) + ' m dari batas' + (pts.length > 1 ? ' ' + best.t.nama : '') + ')';
        c.textContent = pos.lat.toFixed(6) + ', ' + pos.lng.toFixed(6) + '  ±' + Math.round(pos.acc) + ' m'; pos.ok = inn && pos.acc <= maxA;
        q('[data-send]').disabled = busy || !(foto && pos.ok);
        if (pos.acc > maxA) setE('Akurasi GPS rendah. Pindah ke area terbuka.'); else if (!inn) setE('Anda berada di luar radius presensi.'); else setE('');
      }
      if (!navigator.geolocation) q('[data-p]').textContent = 'GPS tidak didukung perangkat ini';
      else wid = navigator.geolocation.watchPosition(p => { pos = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }; upd(); },
        () => { q('[data-p]').className = 'gpill out'; q('[data-p]').textContent = 'Lokasi tidak dapat dibaca'; setE('Izinkan akses lokasi (GPS) pada browser, lalu buka kamera lagi.'); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) q('[data-m]').textContent = 'Kamera tidak didukung. Gunakan Chrome/Safari terbaru lewat HTTPS.';
      else navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 720 } }, audio: false })
        .then(s => { stream = s; vid.srcObject = s; vid.onloadedmetadata = () => { q('[data-m]').hidden = true; q('[data-shot]').disabled = false; }; })
        .catch(() => { q('[data-m]').textContent = 'Kamera tidak dapat diakses. Izinkan akses kamera pada pengaturan browser.'; });
      q('[data-shot]').onclick = () => {                      // foto persegi 640px + watermark jam server & koordinat
        const S = 640, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), vw = vid.videoWidth, vh = vid.videoHeight, s = Math.min(vw, vh);
        x.drawImage(vid, (vw - s) / 2, (vh - s) / 2, s, s, 0, 0, S, S);
        const t = new Date(o.now()).toLocaleString('id-ID', { timeZone:'Asia/Jakarta', hour12:false }).replace(/\./g, ':') + ' WIB';
        x.fillStyle = 'rgba(15,23,42,.6)'; x.fillRect(0, S - 56, S, 56); x.fillStyle = '#fff'; x.font = '600 20px sans-serif'; x.fillText(t, 16, S - 32);
        x.font = '500 16px monospace'; x.fillText(pos ? pos.lat.toFixed(6) + ', ' + pos.lng.toFixed(6) : 'GPS —', 16, S - 10);
        foto = c.toDataURL('image/jpeg', 0.72); img.src = foto; img.hidden = false; vid.hidden = true; q('.cam-guide').hidden = true;
        q('[data-shot]').hidden = true; q('[data-send]').hidden = false; q('[data-re]').hidden = false; upd();
      };
      q('[data-re]').onclick = () => { foto = null; img.hidden = true; vid.hidden = false; q('.cam-guide').hidden = false; q('[data-shot]').hidden = false; q('[data-send]').hidden = true; q('[data-re]').hidden = true; setE(''); };
      q('[data-send]').onclick = async () => {
        if (!foto || !pos || !pos.ok) return; busy = true; const b = q('[data-send]'); b.disabled = true; b.textContent = 'Mengirim…'; setE('');
        const r = await o.kirim({ foto: foto, lat: pos.lat, lng: pos.lng, akurasi: pos.acc });
        busy = false; b.textContent = 'KIRIM PRESENSI';
        if (r && r.success) return done(true);
        if (r && r.code === 'AUTH') { done(false); return logout(r.message); }
        setE((r && r.message) || 'Gagal mengirim. Coba lagi.'); upd();
      };
      q('[data-x]').onclick = () => done(false);
    });
  }
  function lihat(url, judul) {                              // penampil foto (pengelola)
    const ov = document.createElement('div'); ov.className = 'cam';
    ov.innerHTML = `<div class="cam-in"><div class="cam-top"><button class="cam-x" aria-label="Tutup">‹</button><b>${esc(judul)}</b></div><img class="cam-view" src="${esc(url)}" alt="${esc(judul)}"></div>`;
    document.body.appendChild(ov); ov.querySelector('.cam-x').onclick = () => ov.remove();
  }
  return { buka, lihat };
})();
