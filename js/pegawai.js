/* Modul Presensi Pegawai: beranda (absen), riwayat; pengelola: rekap + selfie */
const PG = (() => {
  let S = null, off = 0, key = null, last = 0, R = {}, A = {}, rb = null, ab = null;
  const nowMs = () => Date.now() + off, today = () => new Date(nowMs()).toLocaleDateString('sv-SE', WIB), thisM = () => today().slice(0, 7);
  const hh = ts => new Date(ts).toLocaleTimeString('id-ID', { ...WIB, hour:'2-digit', minute:'2-digit', hour12:false }).replace('.', ':');
  const dl = d => new Date(d + 'T12:00:00Z').toLocaleDateString('id-ID', { timeZone:'UTC', weekday:'short', day:'numeric', month:'short' });
  const NMS = { H:'HADIR', T:'TERLAMBAT', PC:'PULANG CEPAT', A:'ALPA' };
  const stb = s => s ? s.split('+').map(x => `<span class="stb ${x}">${NMS[x]}</span>`).join('') : '<span class="stb N">BELUM</span>';
  const cnt = days => { const c = { H:0, T:0, PC:0, A:0 }; days.forEach(d => d.status && d.status.split('+').forEach(x => c[x] != null && c[x]++)); return c; };
  const tiles = c => ['H','T','PC','A'].map(k => `<div class="pg-t ${k}"><b>${c[k]}</b><small>${{H:'Hadir',T:'Terlambat',PC:'Pulang Cepat',A:'Alpa'}[k]}</small></div>`).join('');
  const nav = (b, extra) => `<div class="mnav"><button data-pg="prev" aria-label="Bulan sebelumnya">‹</button><b>${JD.label(b)}</b><button data-pg="next" aria-label="Bulan berikutnya">›</button><button class="ghost" data-pg="now">Bulan ini</button>${extra || ''}</div>`;
  const skel = '<div class="card skel" style="height:140px;margin-bottom:12px"></div><div class="card skel" style="height:200px"></div>';

  function reset() { S = null; key = null; R = {}; A = {}; rb = null; ab = null; last = 0; }
  function berandaHTML(u) { return `<div class="greet"><div class="av">${esc(initials(u.nama))}</div><div><h2 id="pg-gr"></h2><p class="muted" id="pg-tg"></p></div></div>
    <div id="pg-hero"></div><h3 class="sec">Ringkasan Bulan Ini</h3><div class="pg-sum" id="pg-sum"></div>
    <p class="muted" style="font-size:12px">Jam kerja Senin–Jumat • datang dibuka 07:00 WIB (tepat waktu s.d. 07:30) • pulang 16:00 WIB</p>`; }

  /* ---------- Beranda ---------- */
  async function refresh() {
    last = Date.now(); const t0 = Date.now(), r = await API.call('pegawaiStatus');
    if (r.success) { S = r.data; off = S.serverNow - (t0 + Date.now()) / 2; key = null; tick(); }
    else if (r.code === 'AUTH') logout(r.message); else if (!S && $('#pg-hero')) $('#pg-hero').innerHTML = `<div class="card"><p class="err">${esc(r.message)}</p></div>`;
  }
  function open() { if (Date.now() - last > 30000) refresh(); if (!R[thisM()]) loadRiw(thisM(), true); }
  function keyOf(n) {
    if (!S.hariKerja) return 'libur'; const r = S.rec;
    if (!r) return n < S.bukaAt ? 'tunggu' : (n <= S.tepatAt ? 'datang' : (n <= S.tutupAt ? 'terlambat' : 'alpa'));
    return r.pulang ? 'selesai' : (n >= S.tutupAt ? 'pulang' : 'awal');
  }
  function hero(n, k) {
    const h = $('#pg-hero'); if (!h) return; key = k;
    if (!S) { h.innerHTML = '<div class="hero-card skel"></div>'; return; }
    const r = S.rec;
    const T = {
      libur:['Bukan hari kerja','Presensi pegawai berlaku Senin–Jumat.',null,null],
      tunggu:['Absen datang belum dibuka','Dibuka pukul ' + hh(S.bukaAt) + ' WIB','Dibuka dalam',['datang',false,'ABSEN DATANG TERKUNCI']],
      datang:['Absen Datang Terbuka','Tepat waktu sampai ' + hh(S.tepatAt) + ' WIB','Batas tepat waktu',['datang',true,'ABSEN DATANG SEKARANG']],
      terlambat:['Absen Datang Terbuka','Absen sekarang tercatat Terlambat (T)','Presensi ditutup',['datang',true,'ABSEN DATANG SEKARANG']],
      alpa:['Presensi hari ini ditutup','Tidak ada absen datang — tercatat Alpa (A).',null,null],
      awal:['Sedang bekerja','Masuk ' + (r ? hh(r.masuk) : '') + ' WIB • pulang ' + hh(S.tutupAt) + ' WIB','Jam pulang',['pulang',true,'ABSEN PULANG (SEBELUM 16:00 = PC)']],
      pulang:['Waktunya pulang','Masuk ' + (r ? hh(r.masuk) : '') + ' WIB','Absen pulang tersedia',['pulang',true,'ABSEN PULANG SEKARANG']],
      selesai:['Presensi hari ini selesai','Masuk ' + (r ? hh(r.masuk) : '') + ' • Pulang ' + (r && r.pulang ? hh(r.pulang) : '') + ' WIB',null,null]
    }[k];
    const cd = T[2] ? `<div class="cdw"><small>${T[2]}</small><span class="mono" id="pg-cd"></span></div>` : '';
    h.innerHTML = `<div class="hero-card ${k === 'libur' || k === 'alpa' ? 'g0' : 'gp'}"><span class="chip">Pegawai • Senin–Jumat 07:00–16:00 WIB</span><small>Jam Resmi Server</small><div class="mono big" id="pg-clk"></div>
      <div class="win"><div><b>${T[0]}</b><small>${T[1]}</small></div>${cd}</div>${r ? `<div class="pg-st">${stb(r.status)}</div>` : ''}</div>` +
      (T[3] ? `<button class="btn-act${T[3][1] ? ' on' : ''}" id="pg-btn" ${T[3][1] ? '' : 'disabled'}>${T[3][2]}</button>` : '');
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
    if (k === 'awal' && !confirm('Pulang sebelum pukul 16:00 akan tercatat Pulang Cepat (PC). Lanjutkan?')) return;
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
      [...d.days].reverse().map(x => `<div class="card pg-row"><div><small>${dl(x.tanggal)}</small><span class="mono">${x.masuk ? hh(x.masuk) : '--:--'} → ${x.pulang ? hh(x.pulang) : '--:--'}</span></div><div class="stbs">${stb(x.status)}</div></div>`).join('')
      : '<div class="card sj-empty"><b>Belum ada hari kerja</b><span>Belum ada data presensi pada bulan ini.</span></div>');
  }
  function openRiw() { if (!rb) rb = thisM(); drawRiw(); if (!R[rb] || Date.now() - R[rb].t > 30000) loadRiw(rb); [JD.shiftB(rb, -1)].forEach(b => { if (!R[b]) loadRiw(b, true); }); }

  /* ---------- Pengelola: rekap pegawai ---------- */
  async function loadAdm(b, quiet) {
    const r = await API.call('pegawaiRekap', { bulan: b });
    if (r.success) A[b] = Object.assign({ t: Date.now() }, r.data); else if (r.code === 'AUTH') return logout(r.message);
    if (!quiet && b === ab) drawAdm(r.success ? null : r.message);
  }
  function drawAdm(err) {
    const el = $('#pg-adm'); if (!el) return; const d = A[ab];
    const head = `<h2 class="sj-title">Presensi Pegawai</h2>` + nav(ab, '<button class="ghost" data-pg="xl">Unduh Excel</button>');
    if (!d) { el.innerHTML = head + (err ? `<div class="card"><p class="err">${esc(err)}</p></div>` : skel); return; }
    const rows = d.pegawai.map(p => `<tr><td class="nm"><b>${esc(p.nama)}</b><small>${esc(p.id)}</small></td><td>${esc(p.unit || '')}</td><td>${d.hariKerja}</td><td>${p.hadir}</td><td>${p.H}</td><td>${p.T}</td><td>${p.PC}</td><td>${p.A}</td></tr>`).join('');
    const fb = (p, j, ok) => ok ? `<button class="ghost sm" data-pg="foto" data-id="${esc(p.id)}" data-t="${p.tanggal}" data-j="${j}">Selfie ${j}</button>` : '';
    const hi = d.hariIni.length ? `<h3 class="sj-h">Hari Ini</h3><div class="card">` + d.hariIni.map(p => `<div class="pg-row2"><div><b>${esc(p.nama)}</b><span class="mono">${p.masuk ? hh(p.masuk) : '--:--'} → ${p.pulang ? hh(p.pulang) : '--:--'}</span></div><div class="stbs">${stb(p.status)}${fb(p, 'masuk', p.masuk)}${fb(p, 'pulang', p.pulang)}</div></div>`).join('') + '</div>' : '';
    el.innerHTML = head + `<p class="muted" style="margin-top:-4px">${d.hariKerja} hari kerja (Sen–Jum) sampai hari ini. T+PC dihitung pada T dan PC.</p>` +
      `<div class="card gridwrap"><table class="grid dt"><thead><tr><th class="nm">PEGAWAI</th><th>Unit</th><th>Hari Kerja</th><th>Hadir</th><th>H</th><th>T</th><th>PC</th><th>A</th></tr></thead><tbody>${rows || '<tr><td class="nm">Belum ada akun pegawai.</td></tr>'}</tbody></table></div>` + hi;
  }
  function openAdm() { if (!ab) ab = thisM(); drawAdm(); if (!A[ab] || Date.now() - A[ab].t > 30000) loadAdm(ab); }
  async function xl() {
    const d = A[ab]; if (!d) return; let X; try { X = await JD.lib(); } catch (e) { return toast(e.message, 'err'); }
    const s1 = [['REKAP PRESENSI PEGAWAI', ab], ['ID', 'Nama', 'Unit', 'Hari Kerja', 'Hadir', 'H', 'T', 'PC', 'A'], ...d.pegawai.map(p => [p.id, p.nama, p.unit || '', d.hariKerja, p.hadir, p.H, p.T, p.PC, p.A])];
    const s2 = [['Tanggal', 'ID', 'Nama', 'Masuk', 'Pulang', 'Status'], ...d.detail.map(x => [x.tanggal, x.id, x.nama, x.masuk ? hh(x.masuk) : '', x.pulang ? hh(x.pulang) : '', x.status || 'Belum'])];
    const w1 = X.utils.aoa_to_sheet(s1), w2 = X.utils.aoa_to_sheet(s2); w1['!cols'] = [{ wch:10 }, { wch:24 }, { wch:18 }, ...[0,0,0,0,0,0].map(() => ({ wch:10 }))]; w2['!cols'] = [{ wch:12 }, { wch:10 }, { wch:24 }, { wch:8 }, { wch:8 }, { wch:10 }];
    const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, w1, 'Rekap'); X.utils.book_append_sheet(wb, w2, 'Harian'); X.writeFile(wb, 'Rekap-Presensi-Pegawai-' + ab + '.xlsx');
  }

  function wire(el, adm) {
    if (!el) return;
    el.addEventListener('click', async e => {
      const a = e.target.closest('[data-pg]'); if (!a) return; const x = a.dataset.pg;
      if (x === 'prev' || x === 'next' || x === 'now') { const cur = adm ? ab : rb, nb = x === 'now' ? thisM() : JD.shiftB(cur, x === 'next' ? 1 : -1); if (adm) { ab = nb; openAdm(); } else { rb = nb; openRiw(); } return; }
      if (x === 'xl') return xl();
      if (x === 'foto') { a.disabled = true; const r = await API.call('fotoUrl', { id: a.dataset.id, tanggal: a.dataset.t, jenis: a.dataset.j }); a.disabled = false;
        if (r.success) Kamera.lihat(r.data.url, 'Selfie ' + a.dataset.j + ' • ' + a.dataset.id); else if (r.code === 'AUTH') logout(r.message); else toast(r.message, 'err'); }
    });
  }
  function init() {
    reset(); wire($('#pg-riw'), false); wire($('#pg-adm'), true);
    if (role === 'pegawai') { refresh(); loadRiw(thisM(), true); } else if (role === 'pengelola') loadAdm(thisM(), true);
  }
  return { init, reset, berandaHTML, open, openRiw, openAdm };
})();
