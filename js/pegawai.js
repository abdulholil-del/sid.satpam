/* Modul Presensi Pegawai: beranda (absen), izin/sakit/dinas luar, riwayat; pengelola: rekap, persetujuan, hari libur */
const PG = (() => {
  let S = null, off = 0, key = null, last = 0, R = {}, A = {}, rb = null, ab = null;
  let onTab = null, IZ = null, izBuilt = false, izF = { jenis:'S', foto:null }, PA = null, LB = {}, ly = null, atab = 'rekap';
  const nowMs = () => Date.now() + off, today = () => new Date(nowMs()).toLocaleDateString('sv-SE', WIB), thisM = () => today().slice(0, 7);
  const hh = ts => new Date(ts).toLocaleTimeString('id-ID', { ...WIB, hour:'2-digit', minute:'2-digit', hour12:false }).replace('.', ':');
  const dl = d => new Date(d + 'T12:00:00Z').toLocaleDateString('id-ID', { timeZone:'UTC', weekday:'short', day:'numeric', month:'short' });
  const dlf = d => new Date(d + 'T12:00:00Z').toLocaleDateString('id-ID', { timeZone:'UTC', weekday:'long', day:'numeric', month:'long', year:'numeric' });
  const rng = (a, b) => b && b !== a ? dl(a) + ' – ' + dl(b) : dl(a);
  const JN = { I:'Izin', S:'Sakit', DL:'Dinas Luar' };
  const NMS = { H:'HADIR', T:'TERLAMBAT', PC:'PULANG CEPAT', I:'IZIN', S:'SAKIT', DL:'DINAS LUAR', A:'ALPA', M:'MENUNGGU' };
  const stb = s => s ? s.split('+').map(x => `<span class="stb ${x}">${NMS[x]}</span>`).join('') : '<span class="stb N">BELUM</span>';
  const pst = s => `<span class="stb ${{ Menunggu:'T', Disetujui:'H', Ditolak:'A' }[s]}">${s.toUpperCase()}</span>`;
  const TL = { H:'Hadir', T:'Terlambat', PC:'Pulang Cepat', I:'Izin', S:'Sakit', DL:'Dinas Luar', A:'Alpa' };
  const cnt = days => { const c = { H:0, T:0, PC:0, I:0, S:0, DL:0, A:0 }; days.forEach(d => d.status && d.status.split('+').forEach(x => c[x] != null && c[x]++)); return c; };
  const tiles = c => Object.keys(TL).map(k => `<div class="pg-t ${k}"><b>${c[k]}</b><small>${TL[k]}</small></div>`).join('');
  const nav = (b, extra) => `<div class="mnav"><button data-pg="prev" aria-label="Bulan sebelumnya">‹</button><b>${JD.label(b)}</b><button data-pg="next" aria-label="Bulan berikutnya">›</button><button class="ghost" data-pg="now">Bulan ini</button>${extra || ''}</div>`;
  const skel = '<div class="card skel" style="height:140px;margin-bottom:12px"></div><div class="card skel" style="height:200px"></div>';
  const ph = { S:'Contoh: demam tinggi, dianjurkan istirahat oleh dokter', I:'Contoh: menghadiri acara keluarga', DL:'Contoh: rapat KKKS di Dinas Pendidikan (Surat Tugas No. …)' };

  function reset() { S = null; key = null; R = {}; A = {}; rb = null; ab = null; last = 0; IZ = null; izBuilt = false; izF = { jenis:'S', foto:null }; PA = null; LB = {}; ly = null; atab = 'rekap'; }
  function berandaHTML(u) { return `<div class="greet"><div class="av">${esc(initials(u.nama))}</div><div><h2 id="pg-gr"></h2><p class="muted" id="pg-tg"></p></div></div>
    <div id="pg-hero"></div><h3 class="sec">Ringkasan Bulan Ini</h3><div class="pg-sum" id="pg-sum"></div>
    <p class="muted" style="font-size:12px" id="pg-note">Jam kerja Senin–Jumat (kecuali libur nasional).</p>`; }

  /* ---------- Beranda ---------- */
  async function refresh() {
    last = Date.now(); const t0 = Date.now(), r = await API.call('pegawaiStatus');
    if (r.success) { S = r.data; off = S.serverNow - (t0 + Date.now()) / 2; key = null; tick(); }
    else if (r.code === 'AUTH') logout(r.message); else if (!S && $('#pg-hero')) $('#pg-hero').innerHTML = `<div class="card"><p class="err">${esc(r.message)}</p></div>`;
  }
  function open() { if (Date.now() - last > 30000) refresh(); if (!R[thisM()]) loadRiw(thisM(), true); }
  function keyOf(n) {
    if (!S.hariKerja) return 'libur'; const r = S.rec;
    if (!r && S.pengajuan) return 'izin';
    if (!r) return n < S.bukaAt ? 'tunggu' : (n <= S.tepatAt ? 'datang' : (n <= S.tutupAt ? 'terlambat' : 'alpa'));
    return r.pulang ? 'selesai' : (n >= S.tutupAt ? 'pulang' : 'awal');
  }
  function hero(n, k) {
    const h = $('#pg-hero'); if (!h) return; key = k;
    if (!S) { h.innerHTML = '<div class="hero-card skel"></div>'; return; }
    const r = S.rec, p = S.pengajuan || {};
    const T = {
      libur:[S.libur ? 'Libur: ' + esc(S.libur) : 'Bukan hari kerja', S.libur ? 'Hari libur — tidak perlu absen.' : 'Presensi pegawai berlaku Senin–Jumat.', null, null],
      izin:[JN[p.jenis] + (p.status === 'Disetujui' ? ' — Disetujui' : ' — Menunggu persetujuan'), p.status === 'Disetujui' ? 'Presensi hari ini tidak diperlukan.' : 'Absen terkunci sampai pengajuan diproses pengelola.', null, null],
      tunggu:['Absen datang belum dibuka', 'Dibuka pukul ' + hh(S.bukaAt) + ' WIB', 'Dibuka dalam', ['datang', false, 'ABSEN DATANG TERKUNCI']],
      datang:['Absen Datang Terbuka', 'Tepat waktu sampai ' + hh(S.tepatAt) + ' WIB', 'Batas tepat waktu', ['datang', true, 'ABSEN DATANG SEKARANG']],
      terlambat:['Absen Datang Terbuka', 'Absen sekarang tercatat Terlambat (T)', 'Presensi ditutup', ['datang', true, 'ABSEN DATANG SEKARANG']],
      alpa:['Presensi hari ini ditutup', 'Tidak ada absen datang — tercatat Alpa (A).', null, null],
      awal:['Sedang bekerja', 'Masuk ' + (r ? hh(r.masuk) : '') + ' WIB • pulang ' + hh(S.tutupAt) + ' WIB', 'Jam pulang', ['pulang', true, 'ABSEN PULANG (SEBELUM ' + hh(S.tutupAt) + ' = PC)']],
      pulang:['Waktunya pulang', 'Masuk ' + (r ? hh(r.masuk) : '') + ' WIB', 'Absen pulang tersedia', ['pulang', true, 'ABSEN PULANG SEKARANG']],
      selesai:['Presensi hari ini selesai', 'Masuk ' + (r ? hh(r.masuk) : '') + ' • Pulang ' + (r && r.pulang ? hh(r.pulang) : '') + ' WIB', null, null]
    }[k];
    const cd = T[2] ? `<div class="cdw"><small>${T[2]}</small><span class="mono" id="pg-cd"></span></div>` : '';
    const badge = r ? stb(r.status) : (k === 'izin' ? stb(p.status === 'Disetujui' ? p.jenis : 'M') : '');
    h.innerHTML = `<div class="hero-card ${k === 'libur' || k === 'alpa' ? 'g0' : (k === 'izin' ? 'gi' : 'gp')}"><span class="chip">Pegawai • Senin–Jumat ${hh(S.bukaAt)}–${hh(S.tutupAt)} WIB</span><small>Jam Resmi Server</small><div class="mono big" id="pg-clk"></div>
      <div class="win"><div><b>${T[0]}</b><small>${T[1]}</small></div>${cd}</div>${badge ? `<div class="pg-st">${badge}</div>` : ''}</div>` +
      (T[3] ? `<button class="btn-act${T[3][1] ? ' on' : ''}" id="pg-btn" ${T[3][1] ? '' : 'disabled'}>${T[3][2]}</button>` : '') +
      (k === 'libur' || k === 'izin' || k === 'alpa' ? `<button class="ghost wide" data-go="izin" style="margin-top:10px">${k === 'izin' ? 'Lihat Pengajuan Saya' : 'Ajukan Izin / Sakit / Dinas Luar'}</button>` : '');
    const nt = $('#pg-note'); if (nt) nt.textContent = 'Jam kerja Senin–Jumat (kecuali libur nasional) • datang dibuka ' + hh(S.bukaAt) + ' WIB (tepat waktu s.d. ' + hh(S.tepatAt) + ') • pulang ' + hh(S.tutupAt) + ' WIB';
    const b = $('#pg-btn'); if (b && T[3] && T[3][1]) b.onclick = () => absen(T[3][0], k);
  }
  function tick() {
    if (!built || role !== 'pegawai' || !$('#pg-hero')) return;
    const n = nowMs(); if (S && S.tanggal !== today()) { if (Date.now() - last > 5000) refresh(); }
    const k = S ? keyOf(n) : 'muat'; if (k !== key) hero(n, k);
    const c = $('#pg-clk'); if (c) c.innerHTML = new Date(n).toLocaleTimeString('id-ID', { ...WIB, hour12:false }).replace(/\./g, ':') + ' <span class="wib">WIB</span>';
    const cd = $('#pg-cd'); if (cd && S) { const t = { tunggu:S.bukaAt, datang:S.tepatAt, terlambat:S.tutupAt, awal:S.tutupAt }[k]; cd.textContent = t ? hms(t - n) : '✓'; }
    const hr = Number(new Date(n).toLocaleTimeString('en-GB', { ...WIB, hour:'2-digit', hour12:false }).slice(0, 2)), u = (Store.get() || {}).user || {};
    const g = $('#pg-gr'); if (g) g.textContent = 'Selamat ' + (hr < 11 ? 'Pagi' : hr < 15 ? 'Siang' : hr < 18 ? 'Sore' : 'Malam') + ', ' + (u.nama || '');
    const t = $('#pg-tg'); if (t) t.textContent = new Date(n).toLocaleDateString('id-ID', { ...WIB, weekday:'long', day:'numeric', month:'long', year:'numeric' });
  }
  setInterval(() => { if (!document.hidden) tick(); }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && built && role === 'pegawai') open(); });
  function absen(jenis, k) {
    if (!S) return;
    if (k === 'awal' && !confirm('Pulang sebelum pukul ' + hh(S.tutupAt) + ' akan tercatat Pulang Cepat (PC). Lanjutkan?')) return;
    Kamera.buka({ judul: jenis === 'datang' ? 'Absen Datang' : 'Absen Pulang', geo: S.geo, now: nowMs, kirim: d => API.call('pegawaiAbsen', { jenis, ...d }) })
      .then(ok => { if (ok) { toast(jenis === 'datang' ? 'Absen datang berhasil.' : 'Absen pulang berhasil.', 'ok'); refresh(); delete R[thisM()]; loadRiw(thisM(), true); } });
  }

  /* ---------- Riwayat (pegawai) ---------- */
  async function loadRiw(b, quiet) {
    const r = await API.call('pegawaiRiwayat', { bulan: b });
    if (r.success) R[b] = { t: Date.now(), days: r.data.days }; else if (r.code === 'AUTH') return logout(r.message);
    if (b === thisM() && R[b] && $('#pg-sum')) $('#pg-sum').innerHTML = tiles(cnt(R[b].days));
    if (!quiet && b === rb) drawRiw(r.success ? null : r.message);
  }
  function drawRiw(err) {
    const el = $('#pg-riw'); if (!el) return; const d = R[rb];
    if (!d) { el.innerHTML = `<h2 class="sj-title">Riwayat Presensi</h2>` + nav(rb) + (err ? `<div class="card"><p class="err">${esc(err)}</p></div>` : skel); return; }
    el.innerHTML = `<h2 class="sj-title">Riwayat Presensi</h2>` + nav(rb) + `<div class="pg-sum">${tiles(cnt(d.days))}</div>` + (d.days.length ?
      [...d.days].reverse().map(x => x.libur
        ? `<div class="card pg-row libur"><div><small>${dl(x.tanggal)}</small><span>${esc(x.libur)}</span></div><div class="stbs"><span class="stb L">LIBUR</span></div></div>`
        : `<div class="card pg-row"><div><small>${dl(x.tanggal)}</small><span class="mono">${x.masuk ? hh(x.masuk) : '--:--'} → ${x.pulang ? hh(x.pulang) : '--:--'}</span></div><div class="stbs">${stb(x.status)}</div></div>`).join('')
      : '<div class="card sj-empty"><b>Belum ada hari kerja</b><span>Belum ada data presensi pada bulan ini.</span></div>');
  }
  function openRiw() { if (!rb) rb = thisM(); drawRiw(); if (!R[rb] || Date.now() - R[rb].t > 30000) loadRiw(rb); const p = JD.shiftB(rb, -1); if (!R[p]) loadRiw(p, true); }

  /* ---------- Izin / Sakit / Dinas Luar (pegawai) ---------- */
  function kompres(file) {
    return new Promise((res, rej) => {
      const im = new Image(), u = URL.createObjectURL(file);
      im.onload = () => { URL.revokeObjectURL(u); let out = '';
        for (const [M, q] of [[1280, .7], [1280, .5], [960, .5], [720, .45]]) { const k = Math.min(1, M / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); out = c.toDataURL('image/jpeg', q); if (out.length < 850000) break; }
        res(out); };
      im.onerror = () => rej(new Error('File gambar tidak dapat dibaca.')); im.src = u;
    });
  }
  function buildIzin() {
    const el = $('#pg-izin'); if (!el) return; izBuilt = true;
    el.innerHTML = `<h2 class="sj-title">Izin, Sakit & Dinas Luar</h2><div class="card">
      <div class="seg3" role="radiogroup" aria-label="Jenis pengajuan">${['S','I','DL'].map(j => `<button type="button" role="radio" data-izj="${j}">${JN[j]}</button>`).join('')}</div>
      <label for="iz-m">Tanggal mulai</label><input type="date" id="iz-m" min="${today()}">
      <label for="iz-s">Tanggal selesai</label><input type="date" id="iz-s" min="${today()}">
      <label for="iz-k">Keterangan</label><textarea id="iz-k" rows="3" maxlength="500"></textarea>
      <label>Bukti <span class="muted" style="font-weight:400">(opsional — surat dokter / surat tugas)</span></label>
      <label class="upl" for="iz-f"><span id="iz-fn">Ambil foto / pilih gambar</span></label><input type="file" id="iz-f" accept="image/*" hidden>
      <img id="iz-prev" class="iz-prev" alt="Pratinjau bukti" hidden>
      <p class="err" id="iz-e" role="alert"></p><button class="btn-primary" id="iz-send" type="button">KIRIM PENGAJUAN</button>
      <p class="muted" style="font-size:12px;margin:12px 0 0">Selama pengajuan berstatus Menunggu atau Disetujui, absen pada tanggal tersebut terkunci. Hanya hari kerja (Sen–Jum, bukan libur) yang dihitung.</p></div>
      <h3 class="sec">Riwayat Pengajuan</h3><div id="iz-list">${skel}</div>`;
    sync();
  }
  function sync() { document.querySelectorAll('[data-izj]').forEach(b => { const on = b.dataset.izj === izF.jenis; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); const k = $('#iz-k'); if (k) k.placeholder = ph[izF.jenis]; }
  async function loadIzin() {
    const r = await API.call('pegawaiPengajuan');
    if (r.success) IZ = r.data.rows; else if (r.code === 'AUTH') return logout(r.message); else if (!IZ) { const l = $('#iz-list'); if (l) l.innerHTML = `<div class="card"><p class="err">${esc(r.message)}</p></div>`; return; }
    drawIzList();
  }
  function drawIzList() {
    const l = $('#iz-list'); if (!l || !IZ) return;
    l.innerHTML = IZ.length ? IZ.map(x => `<div class="card iz-it"><div class="iz-h"><span class="stb ${x.jenis}">${NMS[x.jenis]}</span>${pst(x.status)}</div><b>${rng(x.mulai, x.selesai)}</b><p>${esc(x.keterangan)}</p>
      ${x.catatan ? `<p class="iz-note">Catatan pengelola: ${esc(x.catatan)}</p>` : ''}<div class="iz-a">${x.bukti ? `<button class="ghost sm" data-iz="bukti" data-id="${esc(x.id)}">Lihat bukti</button>` : ''}${x.status === 'Menunggu' ? `<button class="ghost sm" data-iz="batal" data-id="${esc(x.id)}">Batalkan</button>` : ''}</div></div>`).join('')
      : '<div class="card sj-empty"><b>Belum ada pengajuan</b><span>Pengajuan Anda akan tampil di sini.</span></div>';
  }
  function openIzin() { if (!izBuilt) buildIzin(); loadIzin(); }
  async function kirimIzin() {
    const m = $('#iz-m').value, s = $('#iz-s').value || m, k = $('#iz-k').value.trim(), er = $('#iz-e'), b = $('#iz-send'); er.textContent = '';
    if (!m) return er.textContent = 'Tanggal mulai wajib diisi.';
    if (s < m) return er.textContent = 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
    if (k.length < 5) return er.textContent = 'Keterangan minimal 5 karakter.';
    b.disabled = true; b.textContent = 'Mengirim…';
    const r = await API.call('ajukanPeg', { jenis: izF.jenis, mulai: m, selesai: s, keterangan: k, foto: izF.foto });
    b.disabled = false; b.textContent = 'KIRIM PENGAJUAN';
    if (!r.success) { if (r.code === 'AUTH') return logout(r.message); return er.textContent = r.message; }
    izF.foto = null; $('#iz-k').value = ''; $('#iz-m').value = ''; $('#iz-s').value = ''; $('#iz-prev').hidden = true; $('#iz-fn').textContent = 'Ambil foto / pilih gambar';
    toast('Pengajuan terkirim, menunggu persetujuan.', 'ok'); loadIzin(); refresh();
  }
  function wireIzin(el) {
    if (!el) return;
    el.addEventListener('click', async e => {
      const j = e.target.closest('[data-izj]'); if (j) { izF.jenis = j.dataset.izj; return sync(); }
      if (e.target.closest('#iz-send')) return kirimIzin();
      const a = e.target.closest('[data-iz]'); if (!a) return;
      if (a.dataset.iz === 'bukti') { a.disabled = true; const r = await API.call('buktiUrl', { id: a.dataset.id }); a.disabled = false; return r.success ? Kamera.lihat(r.data.url, 'Bukti pengajuan') : toast(r.message, 'err'); }
      if (a.dataset.iz === 'batal' && confirm('Batalkan pengajuan ini?')) { const r = await API.call('batalPeg', { id: a.dataset.id }); if (r.success) { toast('Pengajuan dibatalkan.', 'ok'); loadIzin(); refresh(); } else toast(r.message, 'err'); }
    });
    el.addEventListener('change', async e => {
      if (e.target.id === 'iz-m') { const s = $('#iz-s'); s.min = e.target.value || today(); if (!s.value || s.value < e.target.value) s.value = e.target.value; }
      if (e.target.id === 'iz-f') { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
        try { izF.foto = await kompres(f); $('#iz-prev').src = izF.foto; $('#iz-prev').hidden = false; $('#iz-fn').textContent = 'Ganti foto'; $('#iz-e').textContent = ''; } catch (x) { $('#iz-e').textContent = x.message; } }
    });
  }

  /* ---------- Pengelola ---------- */
  async function loadAdm(b, quiet) {
    const r = await API.call('pegawaiRekap', { bulan: b });
    if (r.success) A[b] = Object.assign({ t: Date.now() }, r.data); else if (r.code === 'AUTH') return logout(r.message);
    if (!quiet && b === ab && atab === 'rekap') drawAdm(r.success ? null : r.message);
  }
  async function loadPeng(quiet) {
    const r = await API.call('pengajuanPegAdmin');
    if (r.success) PA = r.data.rows; else if (r.code === 'AUTH') return logout(r.message);
    if (!quiet || atab === 'peng') drawAdm(r.success ? null : r.message); else tabBadge(); if (r.success && typeof ADM !== 'undefined') ADM.badge(pend());
  }
  async function loadLibur(y, quiet) {
    const r = await API.call('liburList', { tahun: y });
    if (r.success) LB[y] = r.data.rows; else if (r.code === 'AUTH') return logout(r.message);
    if (!quiet && y === ly && atab === 'libur') drawAdm(r.success ? null : r.message);
  }
  const pend = () => (PA || []).filter(x => x.status === 'Menunggu').length;
  function tabBadge() { const b = $('#pg-adm [data-t="peng"] .bdg'); if (b) { b.textContent = pend(); b.hidden = !pend(); } if (typeof ADM !== 'undefined') ADM.badge(pend()); }
  function drawAdm(err) {
    const el = $('#pg-adm'); if (!el) return;
    const tabs = `<div class="sj-tabs" role="tablist">${[['rekap','Rekap'],['peng','Pengajuan'],['libur','Hari Libur']].map(t => `<button role="tab" data-pg="tab" data-t="${t[0]}" class="${atab === t[0] ? 'on' : ''}" aria-selected="${atab === t[0]}">${t[1]}${t[0] === 'peng' ? ` <span class="bdg" ${pend() ? '' : 'hidden'}>${pend()}</span>` : ''}</button>`).join('')}</div>`;
    el.innerHTML = `<h2 class="sj-title">Presensi Pegawai</h2>` + tabs + `<div class="sj-body">${atab === 'rekap' ? rekapHTML(err) : atab === 'peng' ? pengHTML(err) : liburHTML(err)}</div>`;
  }
  function rekapHTML(err) {
    const d = A[ab], head = nav(ab, '<button class="ghost" data-pg="xl">Unduh Excel</button>');
    if (!d) return head + (err ? `<div class="card"><p class="err">${esc(err)}</p></div>` : skel);
    const rows = d.pegawai.map(p => `<tr><td class="nm"><b>${esc(p.nama)}</b><small>${esc(p.id)}</small></td><td>${esc(p.unit || '')}</td><td>${d.hariKerja}</td><td>${p.hadir}</td><td>${p.H}</td><td>${p.T}</td><td>${p.PC}</td><td>${p.I}</td><td>${p.S}</td><td>${p.DL}</td><td>${p.A}</td></tr>`).join('');
    const fb = (p, j, ok) => ok ? `<button class="ghost sm" data-pg="foto" data-id="${esc(p.id)}" data-t="${p.tanggal}" data-j="${j}">Selfie ${j}</button>` : '';
    const hi = d.liburHariIni ? `<div class="card libur-note"><span class="stb L">LIBUR</span> Hari ini: ${esc(d.liburHariIni)} — presensi tidak berlaku.</div>`
      : (d.hariIni.length ? `<h3 class="sj-h">Hari Ini</h3><div class="card">` + d.hariIni.map(p => `<div class="pg-row2"><div><b>${esc(p.nama)}</b><span class="mono">${p.masuk ? hh(p.masuk) : '--:--'} → ${p.pulang ? hh(p.pulang) : '--:--'}</span></div><div class="stbs">${stb(p.status)}${fb(p, 'masuk', p.masuk)}${fb(p, 'pulang', p.pulang)}</div></div>`).join('') + '</div>' : '');
    return head + `<p class="muted" style="margin-top:-4px">${d.hariKerja} hari kerja sampai hari ini (tanpa Sabtu, Minggu, dan libur). T+PC dihitung pada T dan PC. Kolom I/S/DL hanya dari pengajuan yang disetujui.</p>` +
      `<div class="card gridwrap"><table class="grid dt"><thead><tr><th class="nm">PEGAWAI</th><th>Unit</th><th>Hari Kerja</th><th>Hadir</th><th>H</th><th>T</th><th>PC</th><th>I</th><th>S</th><th>DL</th><th>A</th></tr></thead><tbody>${rows || '<tr><td class="nm">Belum ada akun pegawai.</td></tr>'}</tbody></table></div>` + hi;
  }
  function pengHTML(err) {
    if (!PA) return err ? `<div class="card"><p class="err">${esc(err)}</p></div>` : skel;
    const item = (x, aksi) => `<div class="card iz-it"><div class="iz-h"><span class="stb ${x.jenis}">${NMS[x.jenis]}</span>${pst(x.status)}</div><b>${esc(x.nama)} <small class="muted">${esc(x.idPegawai)}${x.unit ? ' • ' + esc(x.unit) : ''}</small></b>
      <p><b>${rng(x.mulai, x.selesai)}</b></p><p>${esc(x.keterangan)}</p>${x.catatan ? `<p class="iz-note">Catatan: ${esc(x.catatan)}</p>` : ''}
      <div class="iz-a">${x.bukti ? `<button class="ghost sm" data-pg="bukti" data-id="${esc(x.id)}">Lihat bukti</button>` : ''}${aksi ? `<button class="ghost sm no" data-pg="proses" data-k="Ditolak" data-id="${esc(x.id)}">Tolak</button><button class="btn-ok sm" data-pg="proses" data-k="Disetujui" data-id="${esc(x.id)}">Setujui</button>` : ''}</div></div>`;
    const w = PA.filter(x => x.status === 'Menunggu'), h = PA.filter(x => x.status !== 'Menunggu');
    return `<h3 class="sj-h" style="margin-top:4px">Menunggu Keputusan (${w.length})</h3>` + (w.map(x => item(x, true)).join('') || '<div class="card sj-empty"><b>Tidak ada pengajuan menunggu</b><span>Semua sudah diproses.</span></div>') +
      (h.length ? `<h3 class="sj-h">Riwayat Diproses</h3>` + h.slice(0, 30).map(x => item(x, false)).join('') : '');
  }
  function liburHTML(err) {
    const rows = LB[ly];
    const top = `<div class="mnav"><button data-pg="lprev" aria-label="Tahun sebelumnya">‹</button><b>${ly}</b><button data-pg="lnext" aria-label="Tahun berikutnya">›</button></div>`;
    const form = `<div class="card lib-f"><b>Tambah / ubah hari libur</b><div class="lib-r"><input type="date" id="lb-t" aria-label="Tanggal"><select id="lb-j" aria-label="Jenis"><option value="sekolah">Libur sekolah</option><option value="nasional">Libur nasional</option><option value="cuti_bersama">Cuti bersama</option></select></div>
      <input type="text" id="lb-k" maxlength="100" placeholder="Keterangan, mis. Libur semester ganjil" aria-label="Keterangan"><p class="err" id="lb-e" role="alert"></p><button class="btn-primary" data-pg="lsimpan" type="button" style="height:48px">SIMPAN HARI LIBUR</button></div>`;
    if (!rows) return top + form + (err ? `<div class="card"><p class="err">${esc(err)}</p></div>` : skel);
    const JL = { nasional:'Nasional', cuti_bersama:'Cuti Bersama', sekolah:'Sekolah' };
    const list = rows.length ? `<div class="card">${rows.map(r => { const wk = [0, 6].includes(new Date(r.tanggal + 'T12:00:00Z').getUTCDay());
      return `<div class="pg-row2${wk ? ' wk' : ''}"><div><b>${dl(r.tanggal)}${wk ? ' <small class="muted">(akhir pekan)</small>' : ''}</b><span>${esc(r.keterangan)}</span></div><div class="stbs"><span class="stb L">${JL[r.jenis] || r.jenis}</span><button class="ghost sm" data-pg="lhapus" data-t="${r.tanggal}" aria-label="Hapus libur ${r.tanggal}">Hapus</button></div></div>`; }).join('')}</div>`
      : `<div class="card sj-empty"><b>Belum ada hari libur tahun ${ly}</b><span>Tambahkan sesuai SKB 3 Menteri atau kalender sekolah.</span></div>`;
    return top + form + `<p class="muted" style="font-size:12px">Libur berlaku untuk <b>pegawai</b> (Sen–Jum). Satpam berjadwal shift tidak terpengaruh. Daftar libur nasional 2026–2027 sudah terisi dari SKB 3 Menteri; tanggal Idulfitri/Iduladha dapat berubah mengikuti keputusan Menteri Agama.</p>` + list;
  }
  function openAdm() { if (!ab) ab = thisM(); if (!ly) ly = Number(thisM().slice(0, 4)); drawAdm(); if (!A[ab] || Date.now() - A[ab].t > 30000) loadAdm(ab); if (!PA) loadPeng(true); if (!LB[ly]) loadLibur(ly, true); }
  async function xl() {
    const d = A[ab]; if (!d) return; let X; try { X = await JD.lib(); } catch (e) { return toast(e.message, 'err'); }
    const s1 = [['REKAP PRESENSI PEGAWAI', ab], ['ID', 'Nama', 'Unit', 'Hari Kerja', 'Hadir', 'H', 'T', 'PC', 'I', 'S', 'DL', 'A'], ...d.pegawai.map(p => [p.id, p.nama, p.unit || '', d.hariKerja, p.hadir, p.H, p.T, p.PC, p.I, p.S, p.DL, p.A])];
    const s2 = [['Tanggal', 'ID', 'Nama', 'Masuk', 'Pulang', 'Status'], ...d.detail.map(x => [x.tanggal, x.id, x.nama, x.masuk ? hh(x.masuk) : '', x.pulang ? hh(x.pulang) : '', x.status ? (x.status === 'M' ? 'Menunggu' : x.status) : 'Belum'])];
    const w1 = X.utils.aoa_to_sheet(s1), w2 = X.utils.aoa_to_sheet(s2); w1['!cols'] = [{ wch:10 }, { wch:24 }, { wch:18 }, ...[0,0,0,0,0,0,0,0,0].map(() => ({ wch:9 }))]; w2['!cols'] = [{ wch:12 }, { wch:10 }, { wch:24 }, { wch:8 }, { wch:8 }, { wch:10 }];
    const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, w1, 'Rekap'); X.utils.book_append_sheet(wb, w2, 'Harian'); X.writeFile(wb, 'Rekap-Presensi-Pegawai-' + ab + '.xlsx');
  }

  function wireAdm(el) {
    if (!el) return;
    el.addEventListener('click', async e => {
      const a = e.target.closest('[data-pg]'); if (!a) return; const x = a.dataset.pg;
      if (x === 'tab') { atab = a.dataset.t; if (onTab) onTab(); drawAdm(); if (atab === 'peng') loadPeng(true); if (atab === 'libur' && !LB[ly]) loadLibur(ly); return; }
      if (x === 'prev' || x === 'next' || x === 'now') { ab = x === 'now' ? thisM() : JD.shiftB(ab, x === 'next' ? 1 : -1); drawAdm(); if (!A[ab] || Date.now() - A[ab].t > 30000) loadAdm(ab); return; }
      if (x === 'xl') return xl();
      if (x === 'foto' || x === 'bukti') { a.disabled = true; const r = x === 'foto' ? await API.call('fotoUrl', { id: a.dataset.id, tanggal: a.dataset.t, jenis: a.dataset.j }) : await API.call('buktiUrl', { id: a.dataset.id }); a.disabled = false;
        if (r.success) Kamera.lihat(r.data.url, x === 'foto' ? 'Selfie ' + a.dataset.j + ' • ' + a.dataset.id : 'Bukti pengajuan'); else if (r.code === 'AUTH') logout(r.message); else toast(r.message, 'err'); return; }
      if (x === 'proses') { let c = ''; if (a.dataset.k === 'Ditolak') { c = prompt('Alasan penolakan (opsional):', ''); if (c === null) return; }
        a.disabled = true; const r = await API.call('prosesPengajuanPeg', { id: a.dataset.id, keputusan: a.dataset.k, catatan: c }); a.disabled = false;
        if (r.success) { toast('Pengajuan ' + r.data.status.toLowerCase() + '.', 'ok'); A = {}; await loadPeng(); loadAdm(ab, true); } else if (r.code === 'AUTH') logout(r.message); else toast(r.message, 'err'); return; }
      if (x === 'lprev' || x === 'lnext') { ly += x === 'lnext' ? 1 : -1; drawAdm(); if (!LB[ly]) loadLibur(ly); return; }
      if (x === 'lsimpan') { const t = $('#lb-t').value, k = $('#lb-k').value.trim(), er = $('#lb-e'); er.textContent = '';
        if (!t) return er.textContent = 'Pilih tanggal.'; if (k.length < 3) return er.textContent = 'Keterangan minimal 3 karakter.';
        a.disabled = true; const r = await API.call('simpanLibur', { tanggal: t, keterangan: k, jenis: $('#lb-j').value }); a.disabled = false;
        if (!r.success) return r.code === 'AUTH' ? logout(r.message) : er.textContent = r.message;
        toast('Hari libur disimpan.', 'ok'); A = {}; ly = Number(t.slice(0, 4)); await loadLibur(ly); loadAdm(ab, true); return; }
      if (x === 'lhapus' && confirm('Hapus hari libur ' + a.dataset.t + '?')) { const r = await API.call('hapusLibur', { tanggal: a.dataset.t }); if (r.success) { toast('Hari libur dihapus.', 'ok'); A = {}; await loadLibur(ly); loadAdm(ab, true); } else toast(r.message, 'err'); }
    });
  }
  function wireRiw(el) {
    if (!el) return;
    el.addEventListener('click', e => { const a = e.target.closest('[data-pg]'); if (!a) return; const x = a.dataset.pg; if (x === 'prev' || x === 'next' || x === 'now') { rb = x === 'now' ? thisM() : JD.shiftB(rb, x === 'next' ? 1 : -1); openRiw(); } });
  }
  function init() {
    reset(); wireRiw($('#pg-riw')); wireAdm($('#pg-adm')); wireIzin($('#pg-izin'));
    if (role === 'pegawai') { refresh(); loadRiw(thisM(), true); } else if (role === 'pengelola') { loadAdm(thisM(), true); loadPeng(true); }
  }
  function setTab(t) { if (['rekap', 'peng', 'libur'].indexOf(t) < 0) return; atab = t; if (onTab) onTab(); if (t === 'peng') loadPeng(true); if (t === 'libur' && !LB[ly]) loadLibur(ly); }
  return { init, reset, berandaHTML, open, openRiw, openIzin, openAdm, setTab, getTab: () => atab, setOnTab: f => { onTab = f; } };
})();
