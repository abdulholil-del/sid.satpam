/* Langkah 4 (pengelola): Absensi Harian satpam + tinjauan Laporan Patroli */
const ASAT = (() => {
  let AB = {}, ad = null, LR = null, lh = 7, lf = 'Semua';
  const today = () => new Date().toLocaleDateString('sv-SE', WIB);
  const addD = (d, n) => new Date(new Date(d + 'T12:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10);
  const dlab = d => new Date(d + 'T12:00:00Z').toLocaleDateString('id-ID', { timeZone:'UTC', weekday:'long', day:'numeric', month:'long', year:'numeric' });
  const SN = { '1':'Shift 1 — Pagi • 08:00–16:00', '2':'Shift 2 — Sore • 16:00–00:00', '3':'Shift 3 — Malam • 00:00–08:00' };
  const skel = '<div class="card skel" style="height:90px;margin-bottom:12px"></div><div class="card skel" style="height:220px"></div>';
  const wl = ts => new Date(ts).toLocaleString('id-ID', { ...WIB, day:'numeric', month:'short', hour:'2-digit', minute:'2-digit', hour12:false }).replace(/\./g, ':');

  /* ---------- Absensi harian ---------- */
  async function loadAbs(d, quiet) {
    const r = await API.call('absensiHarian', { tanggal: d });
    if (r.success) AB[d] = Object.assign({ t: Date.now() }, r.data); else if (r.code === 'AUTH') return logout(r.message);
    if (!quiet && d === ad) drawAbs(r.success ? null : r.message);
  }
  function drawAbs(err) {
    const el = $('#as-root'); if (!el) return; const d = AB[ad];
    const head = `<h2 class="sj-title">Absensi Harian Satpam</h2><div class="mnav"><button data-as="prev" aria-label="Hari sebelumnya">‹</button><b>${dlab(ad)}</b><button data-as="next" aria-label="Hari berikutnya">›</button><button class="ghost" data-as="now">Hari ini</button></div>`;
    if (!d) { el.innerHTML = head + (err ? `<div class="card"><p class="err">${esc(err)}</p></div>` : skel); return; }
    const c = d.ringkas, tl = [['H', c.H, 'Hadir'], ['T', c.T, 'Terlambat'], ['PC', c.PC, 'Pulang Cepat'], ['A', c.A, 'Alpa'], ['N', c.belum, 'Belum']].map(x => `<div class="pg-t ${x[0]}"><b>${x[1]}</b><small>${x[2]}</small></div>`).join('');
    const fb = (p, j, ok) => ok ? `<button class="ghost sm" data-as="foto" data-id="${esc(p.id)}" data-t="${d.tanggal}" data-j="${j}">Selfie ${j}</button>` : '';
    const grp = ['1', '2', '3'].map(k => { const rs = d.rows.filter(x => x.kode === k); if (!rs.length) return '';
      return `<h3 class="sj-h">${SN[k]} (${rs.length})</h3><div class="card">` + rs.map(p => `<div class="pg-row2"><div><b>${esc(p.nama)}</b><span class="mono">${p.masuk ? hhmm(p.masuk) : '--:--'} → ${p.pulang ? hhmm(p.pulang) : '--:--'}${p.jarak != null ? ' • ' + p.jarak + ' m' : ''}</span><small class="muted" style="margin:0">${esc(p.unit || '')}</small></div><div class="stbs">${statusBadge(p.status)}${fb(p, 'masuk', p.masuk)}${fb(p, 'pulang', p.pulang)}</div></div>`).join('') + '</div>'; }).join('');
    el.innerHTML = head + `<div class="as-sum">${tl}</div>` + (grp || '<div class="card sj-empty"><b>Tidak ada shift terjadwal</b><span>Tidak ada satpam yang dijadwalkan pada tanggal ini.</span></div>') +
      '<p class="muted" style="font-size:12px;margin-top:12px">Alpa = shift berakhir tanpa absen datang. Lupa absen pulang tercatat Pulang Cepat (PC) setelah jendela pulang ditutup. Status Izin/Sakit satpam ditambahkan di Langkah 5.</p>';
  }
  function openAbs() { if (!ad) ad = today(); drawAbs(); if (!AB[ad] || Date.now() - AB[ad].t > 20000) loadAbs(ad); }

  /* ---------- Laporan patroli ---------- */
  async function loadLap(quiet) {
    const r = await API.call('laporanAdmin', { hari: lh });
    if (r.success) LR = { t: Date.now(), hari: lh, rows: r.data.rows }; else if (r.code === 'AUTH') return logout(r.message);
    if (!quiet) drawLap(r.success ? null : r.message);
  }
  function drawLap(err) {
    const el = $('#lr-root'); if (!el) return;
    const per = [[1, 'Hari ini'], [7, '7 hari'], [30, '30 hari']].map(x => `<button class="fchip${lh === x[0] ? ' on' : ''}" data-lr="hari" data-v="${x[0]}">${x[1]}</button>`).join('');
    const rows = LR ? LR.rows : [], belum = rows.filter(x => !x.ditinjau).length, pen = rows.filter(x => x.tingkat === 'Penting').length;
    const fl = [['Semua', rows.length], ['Penting', pen], ['Belum ditinjau', belum]].map(x => `<button class="fchip${lf === x[0] ? ' on' : ''}" data-lr="filter" data-v="${x[0]}">${x[0]} <span>${x[1]}</span></button>`).join('');
    const head = `<h2 class="sj-title">Laporan Patroli</h2><div class="chips">${per}</div><div class="chips">${fl}</div>`;
    if (!LR) { el.innerHTML = head + (err ? `<div class="card"><p class="err">${esc(err)}</p></div>` : skel); return; }
    const list = rows.filter(x => lf === 'Semua' || (lf === 'Penting' ? x.tingkat === 'Penting' : !x.ditinjau));
    const fb = x => Array.from({ length: x.nFoto }, (_, i) => i).map(i => `<button class="ghost sm" data-lr="foto" data-id="${x.id}" data-i="${i}">Foto ${i + 1}</button>`).join('');
    el.innerHTML = head + (list.length ? list.map(x => `<div class="card lp-it lr-it${x.tingkat === 'Penting' ? ' pen' : ''}"><div class="lp-h"><b>${esc(x.jenis)}</b><span class="stbs"><span class="stb ${x.tingkat === 'Penting' ? 'A' : 'N'}">${x.tingkat === 'Penting' ? 'PENTING' : 'BIASA'}</span>${x.ditinjau ? '<span class="stb H">DITINJAU</span>' : ''}</span></div>
      <small class="mono">${wl(x.jam)} WIB • Shift ${esc(x.kode)} • ${esc(x.nama)}</small><p><b>${esc(x.lokasi)}</b> — ${esc(x.uraian)}</p>${x.nFoto ? `<div class="lr-fo">${fb(x)}</div>` : ''}
      <textarea data-id="${x.id}" rows="2" maxlength="300" placeholder="Catatan / tindak lanjut pengelola (opsional)">${esc(x.catatan || '')}</textarea><button class="ghost sm" style="margin-top:8px" data-lr="catat" data-id="${x.id}">Simpan Catatan &amp; Tandai Ditinjau</button></div>`).join('')
      : '<div class="card sj-empty"><b>Tidak ada laporan</b><span>Belum ada laporan pada periode atau filter ini.</span></div>');
  }
  function openLap() { drawLap(); if (!LR || LR.hari !== lh || Date.now() - LR.t > 20000) loadLap(); }

  function init() {
    const a = $('#as-root'), l = $('#lr-root');
    if (a) a.addEventListener('click', async e => {
      const b = e.target.closest('[data-as]'); if (!b) return; const x = b.dataset.as;
      if (x === 'prev' || x === 'next' || x === 'now') { ad = x === 'now' ? today() : addD(ad, x === 'next' ? 1 : -1); return openAbs(); }
      if (x === 'foto') { b.disabled = true; const r = await API.call('fotoSatpam', { id: b.dataset.id, tanggal: b.dataset.t, jenis: b.dataset.j }); b.disabled = false;
        if (r.success) Kamera.lihat(r.data.url, 'Selfie ' + b.dataset.j + ' • ' + b.dataset.id); else if (r.code === 'AUTH') logout(r.message); else toast(r.message, 'err'); }
    });
    if (l) l.addEventListener('click', async e => {
      const b = e.target.closest('[data-lr]'); if (!b) return; const x = b.dataset.lr;
      if (x === 'hari') { lh = Number(b.dataset.v); LR = null; return openLap(); }
      if (x === 'filter') { lf = b.dataset.v; return drawLap(); }
      if (x === 'foto') { b.disabled = true; const r = await API.call('laporanFoto', { id: b.dataset.id, idx: Number(b.dataset.i) }); b.disabled = false;
        if (r.success) Kamera.lihat(r.data.url, 'Foto laporan ' + (Number(b.dataset.i) + 1)); else if (r.code === 'AUTH') logout(r.message); else toast(r.message, 'err'); }
      if (x === 'catat') { const ta = l.querySelector('textarea[data-id="' + b.dataset.id + '"]'); b.disabled = true;
        const r = await API.call('laporanCatatan', { id: b.dataset.id, catatan: ta ? ta.value : '' }); b.disabled = false;
        if (r.success) { const row = LR.rows.find(y => y.id === b.dataset.id); if (row) { row.catatan = ta ? ta.value.trim() : ''; row.ditinjau = true; } toast('Catatan tersimpan, laporan ditandai ditinjau.', 'ok'); drawLap(); }
        else if (r.code === 'AUTH') logout(r.message); else toast(r.message, 'err'); }
    });
    if (typeof role !== 'undefined' && role === 'pengelola') { loadAbs(today(), true); loadLap(true); }       // muat di latar belakang → halaman langsung terisi
  }
  function reset() { AB = {}; ad = null; LR = null; lh = 7; lf = 'Semua'; }
  return { init, openAbs, openLap, reset };
})();
