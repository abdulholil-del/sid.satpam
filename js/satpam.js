/* Langkah 4 (satpam): lencana status, kompres foto, Laporan Tugas, statistik bulan */
const STN = { H:'HADIR', T:'TERLAMBAT', PC:'PULANG CEPAT', A:'ALPA', I:'IZIN', S:'SAKIT', DL:'DINAS LUAR', M:'MENUNGGU' };
const statusBadge = s => s ? String(s).split('+').map(x => `<span class="stb ${x}">${STN[x] || esc(x)}</span>`).join('') : '<span class="stb N">BELUM</span>';
function kompresFoto(file, max, q, fmt) {                      // foto → JPEG ≤1024px (±100 KB) agar cepat diunggah
  max = max || 1024; q = q || 0.7;
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onerror = () => rej(new Error('Gagal membaca file.'));
    r.onload = () => { const i = new Image(); i.onerror = () => rej(new Error('File bukan gambar.'));
      i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); res(c.toDataURL(fmt || 'image/jpeg', q)); };
      i.src = r.result; };
    r.readAsDataURL(file);
  });
}

const LP = (() => {
  const JENIS = ['Patroli Lingkungan', 'Tamu & Pengunjung', 'Gerbang & Parkir', 'Fasilitas & Sarpras'];
  const LOK = ['Gerbang Utama', 'Gedung Lab & Kelas Atas', 'Area Parkir', 'Lapangan Olahraga', 'Kantin & Sekitar'];
  let F = null, gps = null, rows = null, busy = false, loaded = 0, st = null, stT = 0, gpsMsg = '';
  const fresh = () => ({ tingkat:'Biasa', jenis:JENIS[0], lokasi:LOK[0], custom:'', uraian:'', fotos:[] });
  const root = () => $('#lp-root');
  const active = () => !!(ST && ST.shift && ST.rec && !ST.rec.pulang && Date.now() + ST.off <= ST.shift.pulangTutupAt);
  const jam = ts => new Date(ts).toLocaleTimeString('id-ID', { ...WIB, hour:'2-digit', minute:'2-digit', hour12:false }).replace('.', ':');
  const gpsHTML = () => gps ? `GPS aktif • ±${Math.round(gps.acc)} m • ${gps.lat.toFixed(6)}, ${gps.lng.toFixed(6)}` : (gpsMsg || 'Mencari lokasi GPS…');

  function formHTML() {
    const n = F.fotos.length, chip = (a, v, on, cls) => `<button type="button" class="lp-ch${cls ? ' ' + cls : ''}${on ? ' on' : ''}" data-lp="${a}" data-v="${esc(v)}">${esc(v)}</button>`;
    return `<div class="card lp-form"><label>Tingkat Kepentingan<span>Wajib diisi</span></label>
      <div class="lp-2">${chip('tingkat', 'Biasa', F.tingkat === 'Biasa')}${chip('tingkat', 'Penting', F.tingkat === 'Penting', 'warn')}</div>
      <label>Jenis Tugas &amp; Pantauan</label><div class="lp-2">${JENIS.map(j => chip('jenis', j, F.jenis === j)).join('')}</div>
      <label>Lokasi Penugasan</label><div class="chips">${LOK.map(l => `<button type="button" class="fchip${!F.custom && F.lokasi === l ? ' on' : ''}" data-lp="lokasi" data-v="${esc(l)}">${esc(l)}</button>`).join('')}</div>
      <input id="lp-lok" placeholder="Atau tulis lokasi lain" maxlength="60" value="${esc(F.custom)}" aria-label="Lokasi lain">
      <label>Uraian Kejadian &amp; Situasi<span id="lp-cnt">${F.uraian.length}/300</span></label>
      <textarea id="lp-ur" rows="4" maxlength="300" placeholder="Tuliskan detail temuan patroli, nama tamu, plat nomor kendaraan, atau situasi pengamanan terkini…">${esc(F.uraian)}</textarea>
      <label>Foto Dokumentasi Lapangan<span>${n}/3 terunggah</span></label>
      <div class="lp-ph">${F.fotos.map((f, i) => `<div class="th"><img src="${f}" alt="Foto ${i + 1}"><button type="button" class="rm" data-lp="rm" data-v="${i}" aria-label="Hapus foto ${i + 1}">✕</button></div>`).join('')}${n < 3 ? '<button type="button" class="lp-add" data-lp="add">+ Foto</button>' : ''}</div>
      <input type="file" id="lp-f" accept="image/*" capture="environment" multiple hidden>
      <div class="lp-gps${gps ? '' : ' wait'}" id="lp-gps">${gpsHTML()}</div>
      <p class="err" id="lp-err" role="alert"></p><button class="btn-primary" id="lp-send">KIRIM LAPORAN TUGAS</button></div>`;
  }
  function listHTML() {
    if (!rows) return '<div class="card skel" style="height:110px"></div>';
    if (!rows.length) return '<div class="card sj-empty"><b>Belum ada laporan</b><span>Laporan yang Anda kirim akan tampil di sini.</span></div>';
    return rows.map(x => `<div class="card lp-it"><div class="lp-h"><b>${esc(x.jenis)}</b><span class="stb ${x.tingkat === 'Penting' ? 'A' : 'N'}">${x.tingkat === 'Penting' ? 'PENTING' : 'BIASA'}</span></div>
      <small class="mono">${jam(x.jam)} WIB • ${esc(x.lokasi)}</small><p>${esc(x.uraian)}</p>${x.catatan ? `<p class="pj-note">Catatan pengelola: ${esc(x.catatan)}</p>` : ''}
      <div class="meta"><span>${x.nFoto} foto</span><span>Tercatat di server</span></div></div>`).join('');
  }
  function draw() {
    const el = root(); if (!el) return; const on = active(), s = ST && ST.shift, u = (Store.get() || {}).user || {};
    const banner = on ? `<div class="lp-ban g${s.kode}"><i class="lp-live"></i><div><small>${esc(s.nama).toUpperCase()} • AKTIF</small><b>${esc(u.nama || '')}</b><span>Tersimpan ke server &amp; Google Drive</span></div></div>`
      : `<div class="card lp-lock"><b>Laporan hanya saat shift berjalan</b><span>Absen datang dulu di Beranda. Laporan tidak bisa dibuat sebelum absen datang atau setelah absen pulang.</span><button class="btn-primary" data-go="beranda">Ke Beranda</button></div>`;
    el.innerHTML = '<h2 class="sj-title">Laporan Tugas</h2>' + banner + (on ? formHTML() : '') + '<h3 class="sec">Laporan Baru Saja Dikirim</h3><div id="lp-list">' + listHTML() + '</div>';
  }
  async function loadList() {
    const r = await API.call('laporanSaya'); loaded = Date.now();
    if (r.success) rows = r.data.rows; else if (r.code === 'AUTH') return logout(r.message);
    const l = $('#lp-list'); if (l) l.innerHTML = listHTML();
  }
  function startGps() {
    if (!navigator.geolocation) { gpsMsg = 'GPS tidak tersedia — laporan tetap bisa dikirim'; return; }
    navigator.geolocation.getCurrentPosition(p => { gps = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }; const g = $('#lp-gps'); if (g) { g.textContent = gpsHTML(); g.classList.remove('wait'); } },
      () => { gpsMsg = 'Lokasi tidak terbaca — laporan tetap bisa dikirim'; const g = $('#lp-gps'); if (g) g.textContent = gpsMsg; }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
  }
  async function send() {
    if (busy) return; const err = $('#lp-err'), b = $('#lp-send'); err.textContent = '';
    const lok = (F.custom.trim() || F.lokasi).trim(), ur = F.uraian.trim();
    if (!active()) return err.textContent = 'Shift tidak sedang berjalan.';
    if (lok.length < 2) return err.textContent = 'Lokasi wajib diisi.';
    if (ur.length < 10) return err.textContent = 'Uraian minimal 10 karakter.';
    busy = true; b.disabled = true; b.textContent = 'Mengirim…';
    const r = await API.call('laporanBuat', { tingkat: F.tingkat, jenis: F.jenis, lokasi: lok, uraian: ur, fotos: F.fotos, lat: gps ? gps.lat : null, lng: gps ? gps.lng : null, akurasi: gps ? gps.acc : null });
    busy = false;
    if (r.success) { F = fresh(); toast('Laporan tugas terkirim.', 'ok'); draw(); loadList(); return; }
    if (r.code === 'AUTH') return logout(r.message);
    b.disabled = false; b.textContent = 'KIRIM LAPORAN TUGAS'; err.textContent = r.message || 'Gagal mengirim.';
  }
  async function addFiles(files) {
    for (const f of [...files]) { if (F.fotos.length >= 3) break; try { F.fotos.push(await kompresFoto(f)); } catch (e) { toast(e.message, 'err'); } }
    draw();
  }
  function init() {
    const el = root(); if (!el) return;
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-lp]'); if (!a) return; const x = a.dataset.lp, v = a.dataset.v;
      if (x === 'tingkat') F.tingkat = v; else if (x === 'jenis') F.jenis = v; else if (x === 'lokasi') { F.lokasi = v; F.custom = ''; }
      else if (x === 'rm') F.fotos.splice(Number(v), 1); else if (x === 'add') return $('#lp-f').click();
      draw();
    });
    el.addEventListener('input', e => { if (e.target.id === 'lp-ur') { F.uraian = e.target.value; $('#lp-cnt').textContent = F.uraian.length + '/300'; } else if (e.target.id === 'lp-lok') F.custom = e.target.value; });
    el.addEventListener('change', e => { if (e.target.id === 'lp-f') { const fl = e.target.files; e.target.value = ''; addFiles(fl); } });
    el.addEventListener('click', e => { if (e.target.id === 'lp-send') send(); });
  }
  function open() { if (!F) F = fresh(); draw(); if (!rows || Date.now() - loaded > 20000) loadList(); if (active() && !gps) startGps(); }

  /* Statistik bulan berjalan (Beranda) */
  function paintStat() {
    const el = $('#st-sum'); if (!el || !st) return; const c = { H:0, T:0, PC:0, A:0 };
    Object.values(st).forEach(v => String(v).split('+').forEach(x => c[x] != null && c[x]++));
    el.innerHTML = ['H', 'T', 'PC', 'A'].map(k => `<div class="pg-t ${k}"><b>${c[k]}</b><small>${{ H:'Hadir', T:'Terlambat', PC:'Pulang Cepat', A:'Alpa' }[k]}</small></div>`).join('');
  }
  async function statLoad(force) {
    if (!force && st && Date.now() - stT < 60000) return paintStat();
    const m = new Date(Date.now() + (ST ? ST.off : 0)).toLocaleDateString('sv-SE', WIB).slice(0, 7), r = await API.call('jadwalSaya', { bulan: m });
    if (r.success) { st = r.data.st || {}; stT = Date.now(); paintStat(); } else if (r.code === 'AUTH') logout(r.message);
  }
  function reset() { F = null; gps = null; rows = null; st = null; stT = 0; loaded = 0; busy = false; gpsMsg = ''; }
  return { init, open, statLoad, reset };
})();
