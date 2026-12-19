/* Template Admin (Pengelola): sidebar bergrup, topbar, dashboard — gaya "SIM" sekolah */
const ADM = (() => {
  const P = {
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    cal:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>', clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 14h6M9 17h4"/>', shield:'<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/>',
    users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 20a6 6 0 0 0-3-5.2"/>', check:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 12l3 3 5-6"/>',
    flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', pin:'<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    cog:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>', key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>', refresh:'<path d="M20 11a8 8 0 0 0-14.5-3M4 5v4h4M4 13a8 8 0 0 0 14.5 3M20 19v-4h-4"/>', out:'<path d="M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M16 17l5-5-5-5M21 12H9"/>'
  };
  const ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
  // [kunci, label, ikon, tersedia] — kunci "halaman:tab" untuk menu yang membuka tab tertentu
  const G = [
    ['DASHBOARD', [['dashboard', 'Dashboard Utama', 'grid', 1]]],
    ['PRESENSI SATPAM', [['jadwal', 'Jadwal Shift', 'cal', 1], ['absensi', 'Absensi Harian', 'clock', 1], ['pengajuan', 'Pengajuan Izin / Sakit', 'file', 0], ['laporan', 'Laporan Patroli', 'shield', 1]]],
    ['PRESENSI PEGAWAI', [['pegawai:rekap', 'Rekap Presensi Pegawai', 'users', 1], ['pegawai:peng', 'Izin / Sakit / DL Pegawai', 'check', 1], ['pegawai:libur', 'Hari Libur Nasional', 'flag', 1]]],
    ['LAPORAN & REKAP', [['rekap', 'Rekap & Export PDF', 'chart', 0]]],
    ['DATA MASTER', [['datapegawai', 'Data Pegawai', 'users', 1], ['satpam', 'Data Satpam & Pos', 'pin', 0]]],
    ['PENGATURAN', [['sekolah', 'Pengaturan Sekolah', 'cog', 1], ['profil', 'Akun & Password', 'key', 1]]]
  ];
  const LABEL = { dashboard:'Dashboard Utama', jadwal:'Jadwal Shift', absensi:'Absensi Harian', pengajuan:'Pengajuan Izin / Sakit', laporan:'Laporan Patroli', pegawai:'Presensi Pegawai', rekap:'Rekap & Export PDF', datapegawai:'Data Pegawai', satpam:'Data Satpam & Pos', sekolah:'Pengaturan Sekolah', profil:'Akun & Password' };
  const TTL = { dashboard:['Dashboard', 'Panel Kontrol Utama · Pengelola Sekolah'], jadwal:['Jadwal Shift', 'Penyusunan jadwal 3 shift satpam'], absensi:['Absensi Harian', 'Pemantauan absensi satpam'], pengajuan:['Pengajuan Izin / Sakit', 'Persetujuan pengajuan satpam'],
    laporan:['Laporan Patroli', 'Tinjau laporan tugas satpam'], rekap:['Rekap & Export PDF', 'Rekapitulasi resmi berkop sekolah'], datapegawai:['Data Pegawai', 'Data master pegawai, akun presensi, dan kelengkapan data'], satpam:['Data Satpam & Pos', 'Kelola akun satpam dan pos jaga'], sekolah:['Pengaturan Sekolah', 'Identitas sekolah dan geofence'], profil:['Akun Saya', 'Ganti password dan keluar'],
    'pegawai:rekap':['Presensi Pegawai', 'Rekap kehadiran Senin–Jumat'], 'pegawai:peng':['Izin / Sakit / DL Pegawai', 'Persetujuan pengajuan pegawai'], 'pegawai:libur':['Hari Libur Nasional', 'Libur nasional, cuti bersama, dan libur sekolah'] };
  const flat = () => Object.keys(LABEL).map(k => [k, LABEL[k]]);
  let cur = 'dashboard', D = null, pend = 0, wired = false;
  try { D = JSON.parse(localStorage.getItem('ps_adm')); } catch (e) { D = null; }

  function sideHTML(u) {
    return `<div class="sb-brand"><img class="sb-logo" src="assets/logo.png" alt=""><div><b>SIM PRESENSI</b><span class="sc">SMKN 3 TANGERANG</span><small>Sistem Presensi Satpam &amp; Pegawai</small></div></div>
    <nav class="sb-scroll" aria-label="Menu utama">` + G.map(g => `<div class="sb-g">${g[0]}</div>` + g[1].map(i => `<button class="sb-i${i[3] ? ' ok' : ''}" data-key="${i[0]}" data-go="${i[0].split(':')[0]}"${i[0].indexOf(':') > 0 ? ` data-tab="${i[0].split(':')[1]}"` : ''}>${ic(i[2])}<span>${i[1]}</span>${i[0] === 'pegawai:peng' ? '<b class="sb-b" id="sb-b" hidden></b>' : ''}<i class="sb-dot"></i></button>`).join('')).join('') + `</nav>
    <div class="sb-foot"><div class="sb-user"><span class="av sm">${esc(initials(u.nama))}</span><div><b>${esc(u.nama)}</b><small>Pengelola Sekolah</small></div></div><button class="sb-out" id="sb-out">${ic('out')}<span>Keluar</span></button></div>`;
  }
  function topHTML(u) {
    return `<button class="a-burger" id="a-burger" aria-label="Buka menu">${ic('menu')}</button><div class="a-tt"><b id="a-title">Dashboard</b><small id="a-sub"></small></div>
    <button class="a-user" data-go="profil" aria-label="Akun saya"><span class="av sm">${esc(initials(u.nama))}</span><span class="a-un"><b>${esc(u.nama)}</b><small>Pengelola Sekolah</small></span></button>`;
  }
  /* ---------- Dashboard ---------- */
  const hijri = d => new Intl.DateTimeFormat('id-u-ca-islamic-umalqura-nu-latn', { day:'numeric', month:'long', year:'numeric', timeZone:'Asia/Jakarta' }).format(d);
  function semester(d) { const y = Number(d.toLocaleDateString('en-CA', WIB).slice(0, 4)), m = Number(d.toLocaleDateString('en-CA', WIB).slice(5, 7)); return m >= 7 ? 'Semester Ganjil TA ' + y + '/' + (y + 1) : 'Semester Genap TA ' + (y - 1) + '/' + y; }
  function dashHTML(u) {
    const d = new Date(), tgl = d.toLocaleDateString('id-ID', { ...WIB, weekday:'long', day:'numeric', month:'long', year:'numeric' });
    return `<section class="a-hero"><div class="a-chips"><span class="a-chip">${ic('cal')}${tgl}<i class="a-sep"></i>${hijri(d)}</span><span class="a-chip g"><i class="a-live"></i>${semester(d)}</span></div>
      <h1>Selamat datang, ${esc(u.nama)}</h1><p>Ringkasan administrasi presensi satpam dan pegawai SMKN 3 Tangerang hari ini.</p>
      <div class="a-hrow"><button class="a-btn" id="a-reload">${ic('refresh')}Muat Ulang Data</button><small id="a-upd"></small></div></section>
    <div class="a-cards" id="a-cards"></div>
    <div class="a-sec"><h3>Monitoring Presensi Realtime &amp; Geofence GPS</h3><span class="a-tag g">Satpam bertugas</span></div>
    <div class="card a-mon" id="a-mon"></div>
    <div class="a-sec"><h3>Pintasan</h3></div>
    <div class="a-quick">${[['jadwal', '', 'cal', 'Atur Jadwal Shift', 'Grid satpam × tanggal, import Excel'], ['pegawai', 'rekap', 'users', 'Rekap Presensi Pegawai', 'Kehadiran Senin–Jumat, unduh Excel'], ['pegawai', 'peng', 'check', 'Setujui Pengajuan', 'Izin, sakit, dan dinas luar'], ['pegawai', 'libur', 'flag', 'Kelola Hari Libur', 'Libur nasional & cuti bersama'], ['datapegawai', '', 'users', 'Data Pegawai', 'Tambah, ubah, impor Excel']]
      .map(q => `<button class="a-q" data-go="${q[0]}"${q[1] ? ` data-tab="${q[1]}"` : ''}><i class="a-ico">${ic(q[2])}</i><span><b>${q[3]}</b><small>${q[4]}</small></span></button>`).join('')}</div>`;
  }
  function cardsHTML() {
    const k = D, ld = !k, v = x => ld ? '…' : x;
    const hadir = ld ? '…' : (k.hariKerja ? k.hadir : '—'), subH = ld ? 'Memuat data…' : (k.hariKerja ? 'dari ' + k.pegawai + ' pegawai • ' + k.terlambat + ' terlambat' : (k.libur ? 'Libur: ' + esc(k.libur) : 'Bukan hari kerja (Sabtu/Minggu)'));
    const card = (go, tab, lab, ico, num, sub, tag) => `<button class="a-card" data-go="${go}" data-tab="${tab}"><div class="a-top"><span>${lab}</span><i class="a-ico">${ic(ico)}</i></div><div class="a-num">${num}</div><div class="a-sb">${tag || ''}<small>${sub}</small></div></button>`;
    return card('datapegawai', '', 'Total Pegawai', 'users', v(k && k.pegawai), ld ? 'Memuat data…' : (k.pegawaiPns != null ? k.pegawaiPns + ' PNS, ' + k.pegawaiPppk + ' PPPK, ' + k.pegawaiLain + ' lainnya' : k.satpam + ' satpam aktif')) +
      card('pegawai', 'rekap', 'Presensi Pegawai Hari Ini', 'pin', hadir, subH) +
      card('pegawai', 'peng', 'Antrean Persetujuan', 'check', v(k && k.menunggu), 'Izin / sakit / DL pegawai', ld ? '' : (k.menunggu ? '<span class="a-tag w">Perlu ditinjau</span>' : '<span class="a-tag g">Tidak ada antrean</span>')) +
      card('absensi', '', 'Satpam Bertugas Sekarang', 'shield', ld ? '…' : (k.bertugas || []).length, ld ? 'Memuat data…' : 'dari ' + (k.terjadwal || 0) + ' terjadwal hari ini') +
      card('laporan', '', 'Laporan Penting', 'file', v(k && k.laporanPenting || 0), 'belum ditinjau', ld ? '' : (k.laporanPenting ? '<span class="a-tag w">Perlu ditinjau</span>' : '<span class="a-tag g">Semua ditinjau</span>'));
  }
  function paint() {
    const c = $('#a-cards'); if (c) c.innerHTML = cardsHTML();
    const u = $('#a-upd'); if (u && D) u.textContent = 'Diperbarui ' + new Date(D.t).toLocaleTimeString('id-ID', { ...WIB, hour:'2-digit', minute:'2-digit', hour12:false }).replace('.', ':') + ' WIB';
    if (D) badge(D.menunggu);
    const m = $('#a-mon'); if (m) m.innerHTML = !D ? '<small>Memuat data…</small>' : ((D.bertugas || []).length ? D.bertugas.map(x => `<div class="pg-row2"><div><b>${esc(x.nama)}</b><span class="mono">Shift ${esc(x.kode)} • masuk ${hhmm(x.masuk)} WIB</span></div><div class="stbs">${statusBadge(x.status)}</div></div>`).join('') : '<small>Tidak ada satpam yang sedang bertugas saat ini.</small>');
  }
  async function load(force) {
    if (!force && D && Date.now() - D.t < 30000) return paint();
    const r = await API.call('ringkasAdmin');
    if (r.success) { D = Object.assign({ t: Date.now() }, r.data); try { localStorage.setItem('ps_adm', JSON.stringify(D)); } catch (e) {} paint(); }
    else if (r.code === 'AUTH') logout(r.message); else if (!D) { const c = $('#a-cards'); if (c) c.innerHTML = `<div class="card"><p class="err">${esc(r.message)}</p></div>`; }
  }
  function badge(n) { pend = n || 0; const b = $('#sb-b'); if (b) { b.textContent = pend; b.hidden = !pend; } }

  /* ---------- Shell: judul topbar, penanda menu aktif, drawer ---------- */
  function mark(page) {
    if (page) cur = page; const tab = cur === 'pegawai' ? PG.getTab() : null, key = tab ? 'pegawai:' + tab : cur;
    document.querySelectorAll('#side .sb-i').forEach(b => b.classList.toggle('active', b.dataset.key === key));
    const t = TTL[key] || [LABEL[cur] || '', ''], a = $('#a-title'), s = $('#a-sub'); if (a) a.textContent = t[0]; if (s) s.textContent = t[1];
    document.body.classList.remove('sb-open');
  }
  function onGo(page) { mark(page); if (page === 'dashboard') load(); }
  let sdTerpasang = false;
  function init() {
    const sd = $('#side'); if (sd && !sdTerpasang) { sdTerpasang = true; ['mouseover', 'touchstart', 'focusin'].forEach(ev => sd.addEventListener(ev, e => { const b = e.target.closest && e.target.closest('[data-key]'); if (b && b.dataset.key === 'sekolah') SK.prefetch(); }, { passive: true })); }   // muat saat niat (kursor/sentuh)
    $('#a-burger').onclick = () => document.body.classList.toggle('sb-open'); $('#sb-scrim').onclick = () => document.body.classList.remove('sb-open');
    $('#sb-out').onclick = () => logout(); const r = $('#a-reload'); if (r) r.onclick = () => load(true);
    PG.setOnTab(() => mark()); paint(); load();
    if (!wired) { wired = true; document.addEventListener('click', e => { const b = e.target.closest('[data-tab][data-go="pegawai"]'); if (b) { PG.setTab(b.dataset.tab); } }, true); }   // buka tab yang dituju sebelum halaman ditampilkan
  }
  function reset() { cur = 'dashboard'; }
  return { sideHTML, topHTML, dashHTML, flat, init, onGo, mark, badge, reset, reload: () => load(true) };
})();
