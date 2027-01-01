/* Pengaturan Sekolah (pengelola) — identitas & kop surat, lingkungan/geofence, konfigurasi & keamanan.
   Cepat (gas-scale-turbo2): seluruh halaman dimuat dengan 1 panggilan (sekolahSemua); setiap simpan memakai 1 panggilan (tulis + baca terbaru). */
const SK = (() => {
  const SES = { sesudah: [['sekolahSemua', {}]] };
  let S = null, F = null, tab = 'id', logo = null, M = null, busy = false, sel = null, info = null, selisih = null;
  const root = () => $('#sk-root');
  const hh = ts => new Date(ts).toLocaleTimeString('id-ID', { ...WIB, hour12: false }).replace(/\./g, ':');
  const num = v => Number(String(v == null ? '' : v).trim().replace(',', '.'));
  const mapUrl = (lat, lng) => { const d = 0.004; return 'https://www.openstreetmap.org/export/embed.html?bbox=' + (lng - d) + '%2C' + (lat - d * 0.75) + '%2C' + (lng + d) + '%2C' + (lat + d * 0.75) + '&layer=mapnik&marker=' + lat + '%2C' + lng; };
  const gmaps = (lat, lng) => 'https://www.google.com/maps?q=' + lat + ',' + lng;

  function modal(html) { closeM(); const e = document.createElement('div'); e.className = 'sheet open w'; e.innerHTML = '<div class="scrim" data-x></div><div class="panel" role="dialog" aria-modal="true">' + html + '</div>'; document.body.appendChild(e); document.body.style.overflow = 'hidden'; e.addEventListener('click', ev => { if (ev.target.closest('[data-x]')) closeM(); }); M = e; return e; }
  function closeM() { if (M) { M.remove(); M = null; document.body.style.overflow = ''; } }

  /* ---------- data ---------- */
  async function load(quiet) {
    const r = await API.call('sekolahSemua');
    if (r.success) { S = Object.assign({ t: Date.now() }, r.data); if (!F) F = Object.assign({}, S.sekolah); }
    else if (r.code === 'AUTH') return logout(r.message); else if (!S && !quiet && root()) { root().innerHTML = `<div class="card"><p class="err">${esc(r.message)}</p></div>`; return; }
    if (S && root()) draw();
  }
  function terap(r) { const x = r && r.sesudah && r.sesudah[0]; if (!x || !x.success) return false; S = Object.assign({ t: Date.now() }, x.data); return true; }
  async function muatLogo() {
    if (logo || !S || !S.logoAda) return;
    try { logo = sessionStorage.getItem('ps_logo'); } catch (e) {}
    if (!logo) { const r = await API.call('sekolahLogo'); if (r.success && r.data.url) { logo = r.data.url; try { sessionStorage.setItem('ps_logo', logo); } catch (e) {} } }
    const i = $('#sk-logo'); if (i && logo) i.src = logo; const p = $('#sk-prev'); if (p) p.innerHTML = kopHTML();
  }

  /* ---------- tab 1: identitas & kop ---------- */
  function kopHTML() {
    const t = new Date().toLocaleDateString('id-ID', { ...WIB, day: 'numeric', month: 'long', year: 'numeric' }), v = k => esc(F[k] || '');
    return `<div class="sk-kop"><div class="sk-kt"><img src="${esc(logo || 'assets/logo.png')}" alt="Logo sekolah"><div><small>${v('kop_1')}</small><small>${v('kop_2')}</small><b>${esc(String(F.nama_sekolah || '').toUpperCase())}</b>
      <span>${v('alamat')}</span><span>${F.telepon ? 'Telp. ' + v('telepon') : ''}${F.telepon && F.email ? ' • ' : ''}${v('email')}</span></div></div><hr class="sk-dbl">
      <div class="sk-sg"><div><small>Mengetahui,</small><small>Kepala Sekolah</small><u>${v('nama_kepala_sekolah') || '………………'}</u><small>${F.nip_kepala_sekolah ? 'NIP. ' + v('nip_kepala_sekolah') : ''}</small></div>
      <div><small>${v('kota_ttd')}${F.kota_ttd ? ', ' : ''}${t}</small><small>Pengelola</small><u>${v('nama_pengelola') || '………………'}</u><small>${F.nip_pengelola ? 'NIP. ' + v('nip_pengelola') : ''}</small></div></div></div>`;
  }
  function tabId() {
    const f = (k, lab, o) => { o = o || {}; const val = esc(F[k] || '');
      const c = o.sel ? `<select id="s-${k}" data-k="${k}"><option value="">— pilih —</option>${o.sel.map(x => `<option${F[k] === x ? ' selected' : ''}>${x}</option>`).join('')}</select>` : o.ta ? `<textarea id="s-${k}" data-k="${k}" rows="2" maxlength="255">${val}</textarea>` : `<input id="s-${k}" data-k="${k}" value="${val}" maxlength="${o.max || 100}"${o.im ? ` inputmode="${o.im}"` : ''} autocomplete="off">`;
      return `<div class="dm-f${o.full ? ' full' : ''}"><label for="s-${k}">${lab}${o.req ? ' <b>*</b>' : ''}</label>${c}</div>`; };
    return `<div class="sk-grid"><div class="sk-col">
      <div class="card sk-c"><h3 class="sk-h">Data Pokok Lembaga Pendidikan</h3><div class="dm-g">${f('nama_sekolah', 'Nama Resmi Sekolah', { req: 1, max: 120, full: 1 })}${f('npsn', 'NPSN (8 digit)', { max: 8, im: 'numeric' })}${f('status_lembaga', 'Status Lembaga', { sel: ['Negeri', 'Swasta'] })}
        ${f('alamat', 'Alamat Lengkap Sekolah', { ta: 1, full: 1 })}${f('telepon', 'Nomor Telepon / Fax', { max: 30 })}${f('email', 'Email Korespondensi', { max: 100 })}${f('website', 'Website', { max: 100, full: 1 })}</div></div>
      <div class="card sk-c"><h3 class="sk-h">Kop Dokumen &amp; Penandatanganan</h3><p class="muted" style="margin:0 0 12px;font-size:12.5px">Dipakai pada kop dan tanda tangan dokumen resmi (rekap PDF).</p><div class="dm-g">${f('kop_1', 'Baris Kop 1 (instansi induk)', { max: 80, full: 1 })}${f('kop_2', 'Baris Kop 2 (dinas)', { max: 80, full: 1 })}
        ${f('nama_kepala_sekolah', 'Nama Kepala Sekolah (lengkap gelar)', { max: 100 })}${f('nip_kepala_sekolah', 'NIP Kepala Sekolah', { max: 18, im: 'numeric' })}${f('kota_ttd', 'Kota Titimangsa Surat', { max: 50 })}
        ${f('nama_pengelola', 'Nama Koordinator / Pengelola', { max: 100 })}${f('nip_pengelola', 'NIP Pengelola (opsional)', { max: 18, im: 'numeric' })}</div></div></div>
      <div class="sk-col"><div class="card sk-c"><h3 class="sk-h">Logo Lembaga Aktif</h3><div class="sk-lg"><img id="sk-logo" src="${esc(logo || 'assets/logo.png')}" alt="Logo sekolah aktif"></div>
        <p class="muted" style="font-size:12px;margin:8px 0 10px;text-align:center">PNG atau JPEG, tampil di kop dokumen. Disimpan di Google Drive (privat).</p>
        <button class="ghost wide" data-sk="logo">Unggah Logo Baru</button><input type="file" id="sk-file" accept="image/png,image/jpeg" hidden></div>
      <div class="card sk-c"><h3 class="sk-h">Pratinjau Kop Dokumen PDF</h3><div id="sk-prev">${kopHTML()}</div></div></div></div>
      <div class="sk-bar"><span id="sk-dirty" class="muted"></span><button class="ghost" data-sk="batal">Batal</button><button class="a-btn sk-save" data-sk="simpan">Simpan Perubahan</button></div>`;
  }
  const kotor = () => JSON.stringify(SEKF(F)) !== JSON.stringify(SEKF(S.sekolah));
  const SEKF = o => { const r = {}; Object.keys(o).sort().forEach(k => { r[k] = String(o[k] == null ? '' : o[k]).trim(); }); return r; };
  async function simpanId() {
    if (busy) return; if (String(F.nama_sekolah || '').trim().length < 3) return toast('Nama sekolah wajib diisi (min. 3 karakter).', 'err');
    busy = true; const b = $('.sk-save'); if (b) { b.disabled = true; b.textContent = 'Menyimpan…'; }
    const r = await API.call('sekolahSimpan', F, SES); busy = false;
    if (!r.success) { if (r.code === 'AUTH') return logout(r.message); if (b) { b.disabled = false; b.textContent = 'Simpan Perubahan'; } return toast(r.message, 'err'); }
    if (!terap(r)) await load(true); F = Object.assign({}, S.sekolah); draw(); toast('Identitas sekolah disimpan.', 'ok');
  }
  async function unggahLogo(file) {
    if (!file) return; try {
      let u = await kompresFoto(file, 512, 0.92, file.type === 'image/png' ? 'image/png' : 'image/jpeg'); if (u.length > 480000) u = await kompresFoto(file, 320, 0.9, file.type === 'image/png' ? 'image/png' : 'image/jpeg');
      const r = await API.call('sekolahLogoSimpan', { logo: u }, SES); if (!r.success) { if (r.code === 'AUTH') return logout(r.message); return toast(r.message, 'err'); }
      logo = u; try { sessionStorage.setItem('ps_logo', u); } catch (e) {} if (!terap(r)) await load(true); draw(); toast('Logo diperbarui.', 'ok');
    } catch (e) { toast(e.message || 'Gagal memproses logo.', 'err'); }
  }

  /* ---------- tab 2: lingkungan & geofence ---------- */
  function tabLing() {
    const L = S.lingkungan, cur = L.find(l => l.nama === sel) || L[0]; if (cur) sel = cur.nama;
    const kartu = L.map(l => `<div class="card sk-ar${l.nama === sel ? ' on' : ''}" data-sk="pilih" data-n="${esc(l.nama)}"><div class="sk-ah"><b>${esc(l.nama)}</b><span class="sk-chip ${l.untuk}">${l.untuk === 'pegawai' ? 'Presensi pegawai' : 'Presensi satpam'}</span></div>
      <small>${esc(l.keterangan || '—')}</small><div class="mono sk-co">${l.lat}, ${l.lng}</div><div class="sk-rd">Radius <b>${l.radius_m} m</b></div>
      <div class="sk-ac"><button class="ghost sm" data-sk="ling-edit" data-n="${esc(l.nama)}">Edit</button><a class="ghost sm" href="${gmaps(l.lat, l.lng)}" target="_blank" rel="noopener">Google Maps</a>${l.protek ? '' : `<button class="ghost sm" data-sk="ling-hapus" data-n="${esc(l.nama)}">Hapus</button>`}</div></div>`).join('');
    return `<div class="card sk-c sk-note"><b>Cara kerja geofence</b><span>Absen <b>satpam</b> sah bila berada dalam radius <b>salah satu</b> pos jaga. Absen <b>pegawai</b> memakai titik “Area Sekolah (Pegawai)”. Titik bawaan sistem tidak dapat dihapus atau diganti namanya, tetapi koordinat dan radiusnya boleh diubah.</span></div>
      <div class="sk-grid" style="margin-top:14px"><div class="sk-col"><div class="sk-top"><h3 class="sk-h" style="margin:0">Titik Presensi Terdaftar (${L.length})</h3><button class="a-btn" data-sk="ling-tambah">+ Tambah Pos Jaga</button></div>${kartu}</div>
      <div class="sk-col"><div class="card sk-c"><h3 class="sk-h">Pratinjau Peta</h3>${cur ? `<div class="sk-map"><iframe title="Peta ${esc(cur.nama)}" loading="lazy" referrerpolicy="no-referrer" src="${mapUrl(cur.lat, cur.lng)}"></iframe></div><p class="muted" style="font-size:12px;margin:8px 0 0">${esc(cur.nama)} • radius ${cur.radius_m} m. Peta membutuhkan internet.</p>` : '<p class="muted">Belum ada titik.</p>'}</div></div></div>`;
  }
  function bukaLing(l) {
    const e = !!l, v = k => esc(l && l[k] != null ? l[k] : '');
    const m = modal(`<div class="sh-head" style="background:linear-gradient(135deg,#0B3A8F,#1E40AF)"><div><small>${e ? 'Ubah titik' : 'Titik baru'}</small><h3 id="sh-t">${e ? esc(l.nama) : 'Tambah Pos Jaga'}</h3></div></div>
      <form id="sk-lf" class="dm-form" novalidate><div class="dm-g" style="margin-top:14px"><div class="dm-f full"><label for="l-nama">Nama Titik <b>*</b></label><input id="l-nama" value="${v('nama')}" maxlength="60"${l && l.protek ? ' readonly' : ''} autocomplete="off"></div>
        <div class="dm-f full"><label for="l-ket">Keterangan</label><input id="l-ket" value="${v('keterangan')}" maxlength="120" autocomplete="off"></div>
        <div class="dm-f"><label for="l-lat">Latitude <b>*</b></label><input id="l-lat" value="${v('lat')}" inputmode="decimal" placeholder="-6.208842" autocomplete="off"></div><div class="dm-f"><label for="l-lng">Longitude <b>*</b></label><input id="l-lng" value="${v('lng')}" inputmode="decimal" placeholder="106.845618" autocomplete="off"></div>
        <div class="dm-f full"><button type="button" class="ghost" id="l-gps">Gunakan Lokasi Saya Sekarang</button><small id="l-gpsi" class="muted" style="display:block;margin-top:6px"></small></div>
        <div class="dm-f full"><label for="l-rad">Batas Radius GPS: <b id="l-radv">${l ? l.radius_m : 40}</b> meter</label><input type="range" id="l-rr" min="5" max="500" value="${l ? l.radius_m : 40}"><input id="l-rad" type="number" min="5" max="2000" value="${l ? l.radius_m : 40}" inputmode="numeric"></div>
        <div class="dm-f full"><div class="sk-map sm" id="l-map"></div></div></div><p class="err" id="sk-err" role="alert"></p>
        <div class="dm-foot"><button type="button" class="ghost" data-x>Batal</button><button type="submit" class="btn-primary" id="l-save">${e ? 'SIMPAN TITIK' : 'TAMBAH TITIK'}</button></div></form>`);
    const q = s => m.querySelector(s); let tm = null;
    const peta = () => { const a = num(q('#l-lat').value), b = num(q('#l-lng').value); q('#l-map').innerHTML = isFinite(a) && isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 && q('#l-lat').value.trim() && q('#l-lng').value.trim() ? `<iframe title="Pratinjau peta" loading="lazy" referrerpolicy="no-referrer" src="${mapUrl(a, b)}"></iframe>` : '<div class="sk-nomap">Isi latitude dan longitude untuk melihat peta.</div>'; };
    const tunda = () => { clearTimeout(tm); tm = setTimeout(peta, 500); }; peta();
    ['#l-lat', '#l-lng'].forEach(s => q(s).addEventListener('input', tunda));
    q('#l-rr').addEventListener('input', () => { q('#l-rad').value = q('#l-rr').value; q('#l-radv').textContent = q('#l-rr').value; });
    q('#l-rad').addEventListener('input', () => { q('#l-radv').textContent = q('#l-rad').value; q('#l-rr').value = Math.min(500, Math.max(5, Number(q('#l-rad').value) || 5)); });
    q('#l-gps').onclick = () => {
      if (!navigator.geolocation) return toast('GPS tidak didukung perangkat ini.', 'err'); const i = q('#l-gpsi'); i.textContent = 'Mencari lokasi…';
      navigator.geolocation.getCurrentPosition(p => { q('#l-lat').value = p.coords.latitude.toFixed(6); q('#l-lng').value = p.coords.longitude.toFixed(6); i.textContent = 'Lokasi terbaca (akurasi ±' + Math.round(p.coords.accuracy) + ' m). Berdirilah di pusat area untuk hasil terbaik.'; peta(); },
        () => { i.textContent = 'Lokasi tidak terbaca. Izinkan akses lokasi pada browser.'; }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
    };
    q('#sk-lf').addEventListener('submit', async ev => {
      ev.preventDefault(); if (busy) return; const err = q('#sk-err'); err.textContent = '';
      const d = { lama: l ? l.nama : '', nama: q('#l-nama').value.trim(), keterangan: q('#l-ket').value.trim(), lat: num(q('#l-lat').value), lng: num(q('#l-lng').value), radius_m: Math.round(Number(q('#l-rad').value)) };
      if (d.nama.length < 2) return err.textContent = 'Nama titik wajib diisi.'; if (!q('#l-lat').value.trim() || !isFinite(d.lat) || Math.abs(d.lat) > 90) return err.textContent = 'Latitude harus -90 sampai 90.';
      if (!q('#l-lng').value.trim() || !isFinite(d.lng) || Math.abs(d.lng) > 180) return err.textContent = 'Longitude harus -180 sampai 180.'; if (!(d.radius_m >= 5 && d.radius_m <= 2000)) return err.textContent = 'Radius harus 5–2000 meter.';
      busy = true; const b = q('#l-save'); b.disabled = true; b.textContent = 'Menyimpan…'; const r = await API.call('lingkunganSimpan', d, SES); busy = false;
      if (!r.success) { if (r.code === 'AUTH') return logout(r.message); b.disabled = false; b.textContent = e ? 'SIMPAN TITIK' : 'TAMBAH TITIK'; return err.textContent = r.message; }
      closeM(); if (!terap(r)) await load(true); sel = d.nama; draw(); toast(e ? 'Titik diperbarui.' : 'Pos jaga ditambahkan.', 'ok');
    });
  }
  async function hapusLing(n) {
    if (!confirm('Hapus titik "' + n + '"? Satpam tidak bisa lagi absen di titik ini.')) return;
    const r = await API.call('lingkunganHapus', { nama: n }, SES); if (!r.success) { if (r.code === 'AUTH') return logout(r.message); return toast(r.message, 'err'); }
    if (!terap(r)) await load(true); sel = null; draw(); toast('Titik dihapus.', 'ok');
  }

  /* ---------- tab 3: sistem & keamanan ---------- */
  function tabSis() {
    const k = S.konfig, aman = ['Selfie kamera depan wajib (tidak bisa diunggah dari galeri)', 'Jam resmi dari server — jam HP diabaikan', 'Radius GPS dan akurasi divalidasi di server', 'Kunci anti absen ganda pada penulisan data', 'Foto selfie privat di Google Drive, hanya terbuka lewat aplikasi', 'Watermark jam server dan koordinat pada setiap foto'];
    const i = info ? `<dl class="sh-rows"><div><dt>Database (Supabase)</dt><dd>${info.db.ok ? '<span class="stb H">TERHUBUNG</span> ' + info.db.ms + ' ms' : '<span class="stb A">GAGAL</span> ' + esc(info.db.pesan)}</dd></div>
      <div><dt>Folder foto Google Drive</dt><dd>${info.drive.ada ? `<a href="${esc(info.drive.url)}" target="_blank" rel="noopener">Buka folder</a>` : '<span class="stb T">BELUM ADA</span> dibuat saat foto pertama / jalankan setupDrive'}</dd></div>
      <div><dt>Jam server (WIB)</dt><dd class="mono">${hh(info.serverNow)}</dd></div><div><dt>Selisih jam perangkat</dt><dd>${Math.abs(selisih) < 3 ? '<span class="stb H">SINKRON</span> ' : '<span class="stb T">BEDA</span> '}${selisih > 0 ? '+' : ''}${selisih} detik</dd></div>
      <div><dt>Versi backend</dt><dd class="mono">${esc(info.versi)}</dd></div><div><dt>Waktu respons terakhir</dt><dd>${API.lastMs} ms</dd></div></dl>` : '<p class="muted" style="font-size:13px">Klik “Uji Koneksi” untuk memeriksa database, folder Drive, dan sinkron jam.</p>';
    return `<div class="sk-grid"><div class="sk-col"><div class="card sk-c"><h3 class="sk-h">Jam Presensi Pegawai</h3><form id="sk-kf" novalidate><div class="dm-g"><div class="dm-f"><label for="k-buka">Absen Datang Dibuka</label><input id="k-buka" type="time" value="${esc(k.PEG_BUKA)}"></div>
      <div class="dm-f"><label for="k-tutup">Jam Pulang</label><input id="k-tutup" type="time" value="${esc(k.PEG_TUTUP)}"></div><div class="dm-f"><label for="k-tol">Toleransi Tepat Waktu (menit)</label><input id="k-tol" type="number" min="0" max="180" value="${esc(k.PEG_TOLERANSI)}" inputmode="numeric"></div>
      <div class="dm-f"><label for="k-aku">Akurasi GPS Maksimum (meter)</label><input id="k-aku" type="number" min="20" max="500" value="${esc(k.GPS_AKURASI_MAKS)}" inputmode="numeric"></div></div>
      <p class="muted" style="font-size:12.5px;margin:12px 0">Berlaku seketika untuk absen berikutnya (pegawai dan batas akurasi GPS satpam). Toleransi satpam tetap 30 menit sesuai aturan shift.</p><p class="err" id="sk-kerr" role="alert"></p>
      <button class="a-btn" type="submit" id="k-save">Simpan Konfigurasi</button></form></div>
      <div class="card sk-c"><h3 class="sk-h">Parameter Keamanan Presensi</h3><ul class="sk-ok">${aman.map(x => `<li>${x}</li>`).join('')}</ul>
      <p class="muted" style="font-size:12px;margin:10px 0 0">Deteksi “Fake GPS / mock location” tidak dapat dilakukan aplikasi web. Pencegahannya berlapis: selfie langsung, akurasi GPS, radius di server, dan peninjauan foto oleh pengelola.</p></div></div>
      <div class="sk-col"><div class="card sk-c"><div class="sk-top"><h3 class="sk-h" style="margin:0">Koneksi &amp; Penyimpanan</h3><button class="ghost" data-sk="uji" id="sk-uji">Uji Koneksi</button></div><div id="sk-info" style="margin-top:12px">${i}</div></div></div></div>`;
  }
  async function simpanKonfig(ev) {
    ev.preventDefault(); if (busy) return; const err = $('#sk-kerr'); err.textContent = '';
    const d = { PEG_BUKA: $('#k-buka').value, PEG_TUTUP: $('#k-tutup').value, PEG_TOLERANSI: $('#k-tol').value, GPS_AKURASI_MAKS: $('#k-aku').value };
    busy = true; const b = $('#k-save'); b.disabled = true; b.textContent = 'Menyimpan…'; const r = await API.call('konfigSimpan', d, SES); busy = false;
    if (!r.success) { if (r.code === 'AUTH') return logout(r.message); b.disabled = false; b.textContent = 'Simpan Konfigurasi'; return err.textContent = r.message; }
    if (!terap(r)) await load(true); draw(); toast('Konfigurasi disimpan. Berlaku untuk absen berikutnya.', 'ok');
  }
  async function uji() {
    const b = $('#sk-uji'); if (b) { b.disabled = true; b.textContent = 'Menguji…'; } const t0 = Date.now(), r = await API.call('sistemInfo', {}, { paksa: true }), t1 = Date.now();
    if (!r.success) { if (b) { b.disabled = false; b.textContent = 'Uji Koneksi'; } return toast(r.message || 'Gagal menguji koneksi.', 'err'); }
    info = r.data; selisih = Math.round((info.serverNow - (t0 + t1) / 2) / 1000); draw();
  }

  /* ---------- kerangka halaman ---------- */
  function draw() {
    const el = root(); if (!el) return;
    const head = '<h2 class="sj-title">Pengaturan Sekolah</h2><p class="muted" style="margin:-6px 0 14px">Identitas &amp; kop surat, titik geofence presensi, dan konfigurasi sistem.</p>';
    if (!S) { el.innerHTML = head + '<div class="card skel" style="height:90px;margin-bottom:12px"></div><div class="card skel" style="height:300px"></div>'; return; }
    const tb = [['id', '1. Identitas & Kop Surat'], ['ling', '2. Lingkungan & Geofence'], ['sis', '3. Sistem & Keamanan']].map(x => `<button role="tab" data-sk="tab" data-t="${x[0]}" class="${tab === x[0] ? 'on' : ''}" aria-selected="${tab === x[0]}">${x[1]}</button>`).join('');
    el.innerHTML = head + `<div class="sj-tabs sk-tabs" role="tablist">${tb}</div><div class="sj-body">${tab === 'id' ? tabId() : tab === 'ling' ? tabLing() : tabSis()}</div>`;
    if (tab === 'id') { dirty(); muatLogo(); } const f = $('#sk-kf'); if (f) f.addEventListener('submit', simpanKonfig);
  }
  function dirty() { const d = $('#sk-dirty'); if (d && S) d.textContent = kotor() ? '● Ada perubahan yang belum disimpan' : ''; }
  function init() {
    const el = root(); if (!el) return;
    el.addEventListener('click', e => { const b = e.target.closest('[data-sk]'); if (!b) return; const a = b.dataset.sk;
      if (a === 'tab') { tab = b.dataset.t; return draw(); } if (a === 'simpan') return simpanId(); if (a === 'batal') { F = Object.assign({}, S.sekolah); return draw(); }
      if (a === 'logo') return $('#sk-file').click(); if (a === 'pilih') { sel = b.dataset.n; return draw(); } if (a === 'ling-tambah') return bukaLing(null);
      if (a === 'ling-edit') return bukaLing(S.lingkungan.find(l => l.nama === b.dataset.n)); if (a === 'ling-hapus') return hapusLing(b.dataset.n); if (a === 'uji') return uji(); });
    el.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.k; if (!k || !F) return; F[k] = e.target.value; const p = $('#sk-prev'); if (p) p.innerHTML = kopHTML(); dirty(); });
    el.addEventListener('change', e => { const t = e.target; if (t.id === 'sk-file') { const f = t.files[0]; t.value = ''; unggahLogo(f); } else if (t.dataset && t.dataset.k && F) { F[t.dataset.k] = t.value; const p = $('#sk-prev'); if (p) p.innerHTML = kopHTML(); dirty(); } });
  }
  function open() { draw(); if (!S || Date.now() - S.t > 30000) load(); else muatLogo(); }
  function prefetch() { if (!S || Date.now() - S.t > 60000) load(true); }          // dipanggil saat kursor/jari menyentuh menu
  function reset() { S = null; F = null; tab = 'id'; logo = null; sel = null; info = null; busy = false; closeM(); try { sessionStorage.removeItem('ps_logo'); } catch (e) {} }
  function setTab(t) { if (['id', 'ling', 'sis'].indexOf(t) >= 0) tab = t; }
  return { init, open, prefetch, reset, setTab };
})();
