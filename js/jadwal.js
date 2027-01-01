/* Modul Jadwal (Langkah 3) — satpam: jadwal sendiri; pengelola: grid satpam × tanggal (klik = ganti shift, tersimpan otomatis) */
const JD = (() => {
  const K = ['1','2','3','L'], NM = {'1':'Pagi','2':'Sore','3':'Malam','L':'Libur'}, JAM = {'1':'08:00 - 16:00','2':'16:00 - 00:00','3':'00:00 - 08:00','L':'Istirahat'};
  const BL = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'], HR = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
  let bln = null, C = {}, P = {}, T = null, flt = 'Semua', tab = 'list';
  const pad = n => String(n).padStart(2, '0');
  const now = () => Date.now() + (typeof ST !== 'undefined' && ST ? ST.off : 0);
  const today = () => new Date(now()).toLocaleDateString('sv-SE', WIB);
  const shiftB = (b, n) => { const [y, m] = b.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1); };
  const nDays = b => { const [y, m] = b.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
  const dow = t => new Date(t + 'T12:00:00Z').getUTCDay();
  const label = b => BL[Number(b.slice(5)) - 1] + ' ' + b.slice(0, 4);
  const dLabel = t => new Date(t + 'T12:00:00Z').toLocaleDateString('id-ID', { timeZone:'UTC', weekday:'long', day:'numeric', month:'short', year:'numeric' });
  const root = () => $('#jd-root');
  const nav = extra => `<div class="mnav"><button data-act="prev" aria-label="Bulan sebelumnya">‹</button><b>${label(bln)}</b><button data-act="next" aria-label="Bulan berikutnya">›</button><button class="ghost" data-act="now">Bulan ini</button>${extra || ''}</div>`;

  async function load(b, quiet) {
    const adm = role === 'pengelola', had = C[b];
    const r = await API.call(adm ? 'jadwalAdmin' : 'jadwalSaya', { bulan: b });
    if (r.success) {
      const d = r.data, o = { t: Date.now(), m: {} };
      if (adm) { o.sp = d.satpam; d.satpam.forEach(s => o.m[s.id] = {}); d.rows.forEach(x => (o.m[x.id_satpam] = o.m[x.id_satpam] || {})[x.tanggal] = x.kode_shift); }
      else { d.rows.forEach(x => o.m[x.tanggal] = x.kode_shift); o.st = d.st || {}; }
      if (!Object.keys(P).length) C[b] = o;               // jangan timpa jika ada perubahan yang belum tersimpan
    } else if (r.code === 'AUTH') return logout(r.message);
    else if (!had && !quiet && b === bln && root()) root().innerHTML = `<div class="card"><p class="err">${esc(r.message)}</p></div>`;
    if (!quiet && b === bln) draw();
    return !!r.success;                                   // dipakai Auto-Rotasi: jangan memakai salinan lama bila pemuatan gagal
  }
  function open() {
    if (!bln) bln = today().slice(0, 7);
    const c = C[bln];
    if (c) draw(); else if (root()) root().innerHTML = nav() + '<div class="card skel" style="height:150px;margin-bottom:12px"></div><div class="card skel" style="height:90px;margin-bottom:12px"></div><div class="card skel" style="height:200px"></div>';
    if (!c || Date.now() - c.t > 30000) load(bln);
    if (role === 'pengelola') lib().catch(() => {});      // muat pustaka Excel di latar belakang → klik Import/Unduh instan
    [shiftB(bln, -1), shiftB(bln, 1)].forEach(b => { if (!C[b]) load(b, true); });   // prefetch bulan sebelah → navigasi bulan instan
  }
  function draw() { if (!root() || !C[bln]) return; root().innerHTML = role === 'pengelola' ? drawAdm() : drawMe(); }

  /* ---- Satpam ---- */
  const svg = p => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const IC = {
    '1': svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    '2': svg('<path d="M17 18a5 5 0 0 0-10 0"/><path d="M12 9V2M4.2 10.2l1.4 1.4M1 18h2M21 18h2M18.4 11.6l1.4-1.4M23 22H1M16 5l-4 4-4-4"/>'),
    '3': svg('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'),
    'L': svg('<path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9"/>')
  };
  const SN = {'1':'Shift 1 — Pagi','2':'Shift 2 — Sore','3':'Shift 3 — Malam','L':'Lepas Piket (Libur)'};
  const W = {'1':['06:00','08:00 – 08:30','16:00 – 18:00'],'2':['14:00','16:00 – 16:30','00:00 – 00:30 (hari berikutnya)'],'3':['22:00 (malam sebelumnya)','00:00 – 00:30','08:00 – 09:00']};
  const dShort = d => new Date(d + 'T12:00:00Z').toLocaleDateString('id-ID', { timeZone:'UTC', day:'numeric', month:'short' });
  const dWd = d => new Date(d + 'T12:00:00Z').toLocaleDateString('id-ID', { timeZone:'UTC', weekday:'long' });
  const dayDiff = (a, b) => Math.round((new Date(a + 'T12:00:00Z') - new Date(b + 'T12:00:00Z')) / 864e5);
  const badge = (d, t, k, st) => st ? statusBadge(st) : d === t ? '<span class="bd now">HARI INI</span>' : (k === 'L' ? '' : (d > t ? '<span class="bd soft">Terjadwal</span>' : '<span class="bd past">Selesai</span>'));
  const jamTxt = k => JAM[k] + (k === 'L' ? '' : ' WIB');

  function drawMe() {
    const m = C[bln].m, t = today(), cnt = { '1':0, '2':0, '3':0, L:0 };
    Object.values(m).forEach(k => cnt[k] != null && cnt[k]++);
    const aktif = cnt['1'] + cnt['2'] + cnt['3'], total = aktif + cnt.L, all = Object.keys(m).sort();
    const nx = all.find(d => d >= t && m[d] !== 'L');
    const nextTxt = nx ? (nx === t ? 'Hari ini' : (dayDiff(nx, t) === 1 ? 'Besok' : 'Dalam ' + dayDiff(nx, t) + ' hari')) + ' • ' + dWd(nx) + ', ' + dShort(nx) + ' • ' + SN[m[nx]]
                       : (all.length ? 'Tidak ada shift mendatang di bulan ini' : 'Belum ada jadwal');
    const hero = `<div class="sj-hero"><small>TOTAL PIKET AKTIF • ${label(bln).toUpperCase()}</small><div class="sj-big">${aktif}<span> hari</span></div>
      <div class="sj-next"><i>${IC[nx ? m[nx] : 'L']}</i><div><small>Shift berikutnya</small><b>${esc(nextTxt)}</b></div></div></div>`;
    const comp = '<div class="sj-comp">' + K.map(k => `<div class="sj-c s${k}"><i>${IC[k]}</i><b>${cnt[k]}</b><small>${NM[k].toUpperCase()}</small><em style="width:${total ? Math.round(cnt[k] / total * 100) : 0}%"></em></div>`).join('') + '</div>';
    const tabs = `<div class="sj-tabs" role="tablist"><button role="tab" data-tab="list" class="${tab === 'list' ? 'on' : ''}" aria-selected="${tab === 'list'}">Daftar</button><button role="tab" data-tab="cal" class="${tab === 'cal' ? 'on' : ''}" aria-selected="${tab === 'cal'}">Kalender</button></div>`;
    const cta = `<div class="sj-cta"><div><b>Perlu Penyesuaian Jadwal?</b><span>Ajukan izin atau sakit sebelum shift dimulai.</span></div><button class="btn-primary" data-go="pengajuan">Ajukan Izin / Sakit</button></div>`;
    return `<h2 class="sj-title">Jadwal &amp; Kehadiran</h2>` + nav() + hero + comp + tabs + `<div class="sj-body">` + (tab === 'cal' ? calView(m, t) : listView(m, t, all)) + '</div>' + cta;
  }
  function listView(m, t, all) {
    let strip = '';
    if (t.slice(0, 7) === bln) {
      strip = '<div class="sj-sec"><b>Pekan Ini</b><button class="sj-link" data-tab="cal">Buka Kalender Penuh ›</button></div><div class="sj-strip">' +
        [-3,-2,-1,0,1,2,3].map(i => { const d = new Date(new Date(t + 'T12:00:00Z').getTime() + i * 864e5).toISOString().slice(0, 10), k = m[d];
          return `<button class="sd${d === t ? ' now' : ''}" data-d="${d}" aria-label="${dLabel(d)}"><small>${HR[dow(d)].toUpperCase()}</small><b>${Number(d.slice(8))}</b><i class="dot ${k ? 'sg s' + k : 'sx'}"></i></button>`; }).join('') + '</div>';
    }
    const cn = f => f === 'Semua' ? all.length : all.filter(d => m[d] === f).length;
    const chips = '<div class="chips">' + ['Semua','1','2','3','L'].map(f => `<button class="fchip${flt === f ? ' on' : ''}" data-f="${f}">${f === 'Semua' ? 'Semua' : (f === 'L' ? 'Libur' : 'Shift ' + f + ' ' + NM[f])} <span>${cn(f)}</span></button>`).join('') + '</div>';
    const ok = d => flt === 'Semua' || m[d] === flt;
    const item = d => { const k = m[d]; return `<button class="sj-it s${k}${d < t ? ' old' : ''}" data-d="${d}"><i class="ic">${IC[k]}</i><div><small>${dWd(d)}, ${dShort(d)}</small><b>${SN[k]}</b><span>${jamTxt(k)}</span></div>${badge(d, t, k, ((C[bln] || {}).st || {})[d])}<u>›</u></button>`; };
    const today_ = d => { const k = m[d]; return `<button class="sj-today s${k}" data-d="${d}"><small>HARI INI • ${dWd(d).toUpperCase()}, ${dShort(d).toUpperCase()}</small>
      <div class="r"><i class="ic">${IC[k]}</i><div><b>${SN[k]}</b><span>${jamTxt(k)}</span></div></div>` +
      (k === 'L' ? '<p>Hari libur piket. Selamat beristirahat.</p>' : `<div class="tl"><div><small>Absen datang dibuka</small><b>${W[k][0].split(' ')[0]}</b></div><div><small>Tepat waktu</small><b>${W[k][1]}</b></div><div><small>Absen pulang</small><b>${W[k][2].split(' (')[0]}</b></div></div>`) + '</button>'; };
    const td = all.filter(d => d === t && ok(d)), up = all.filter(d => d > t && ok(d)), ps = all.filter(d => d < t && ok(d)).reverse();
    let out = strip + chips + td.map(today_).join('');
    if (up.length) out += '<h3 class="sj-h">Mendatang</h3>' + up.map(item).join('');
    if (ps.length) out += '<h3 class="sj-h">Sebelumnya</h3>' + ps.map(item).join('');
    if (!td.length && !up.length && !ps.length) out += `<div class="card sj-empty"><i class="ic">${IC.L}</i><b>${all.length ? 'Tidak ada jadwal untuk filter ini' : 'Belum ada jadwal bulan ini'}</b><span>${all.length ? 'Pilih filter lain.' : 'Hubungi pengelola sekolah untuk penyusunan jadwal.'}</span></div>`;
    return out;
  }
  function calView(m, t) {
    const N = nDays(bln), off = (dow(bln + '-01') + 6) % 7, cells = Array(off).fill('<span></span>');
    for (let d = 1; d <= N; d++) { const dt = bln + '-' + pad(d), k = m[dt];
      cells.push(k ? `<button class="cd s${k}${dt === t ? ' now' : ''}" data-d="${dt}" aria-label="${dLabel(dt)}: ${NM[k]}"><b>${d}</b><i>${k}</i></button>` : `<span class="cd empty${dt === t ? ' now' : ''}"><b>${d}</b></span>`); }
    return '<div class="card sj-cal"><div class="cw">' + ['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(x => `<small>${x}</small>`).join('') + '</div><div class="cg">' + cells.join('') + '</div></div>' +
      '<div class="legend">' + K.map(k => `<span class="lg"><i class="dot sg s${k}"></i>${k === 'L' ? 'Libur' : 'Shift ' + k + ' ' + NM[k]}</span>`).join('') + '<small>Ketuk tanggal untuk melihat detail shift.</small></div>';
  }

  /* ---- Detail shift (bottom sheet) ---- */
  function sheetEl() {
    let e = $('#sheet');
    if (!e) {
      e = document.createElement('div'); e.id = 'sheet'; e.className = 'sheet'; e.hidden = true;
      e.innerHTML = '<div class="scrim" data-close></div><div class="panel" role="dialog" aria-modal="true" aria-labelledby="sh-t"></div>';
      document.body.appendChild(e);
      e.addEventListener('click', ev => { if (ev.target.closest('[data-close]')) closeSheet(); const g = ev.target.closest('[data-goto]'); if (g) { closeSheet(); go(g.dataset.goto); } if (ev.target.closest('[data-apply]')) applyImport(); });
      document.addEventListener('keydown', ev => { if (ev.key === 'Escape') closeSheet(); });
    }
    return e;
  }
  function openSheet(d) {
    const m = (C[bln] || {}).m || {}, k = m[d], t = today(), e = sheetEl(), p = e.querySelector('.panel');
    e.classList.remove('w');
    if (!k) p.innerHTML = `<div class="grab"></div><div class="sh-body"><h3 id="sh-t">${dLabel(d)}</h3><p class="muted">Belum ada jadwal pada tanggal ini.</p><button class="btn-primary" data-close>Tutup</button></div>`;
    else {
      const rows = k === 'L' ? '<p class="muted" style="margin:0 0 8px">Hari libur piket. Tidak ada kewajiban absen.</p>' :
        `<dl class="sh-rows"><div><dt>Jam kerja</dt><dd class="mono">${JAM[k]} WIB</dd></div><div><dt>Absen datang dibuka</dt><dd class="mono">${W[k][0]}</dd></div><div><dt>Tepat waktu</dt><dd class="mono">${W[k][1]} WIB</dd></div><div><dt>Absen pulang</dt><dd class="mono">${W[k][2]}</dd></div></dl><p class="muted" style="margin:0 0 6px;font-size:12px">Absen datang setelah batas tepat waktu tercatat Terlambat (T). Waktu memakai jam server WIB.</p>`;
      const act = k === 'L' || d < t ? '' : (d === t ? '<button class="btn-primary" data-goto="beranda">Ke Beranda untuk Absen</button>' : '<button class="btn-primary" data-goto="pengajuan">Ajukan Izin / Sakit</button>');
      p.innerHTML = `<div class="sh-head s${k}"><i class="ic">${IC[k]}</i><div><small>${dLabel(d)}</small><h3 id="sh-t">${SN[k]}</h3></div>${badge(d, t, k, ((C[bln] || {}).st || {})[d])}</div><div class="sh-body">${rows}${act}<button class="ghost wide" data-close>Tutup</button></div>`;
    }
    e.hidden = false; document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => { e.classList.add('open'); const c = p.querySelector('[data-close]'); c && c.focus(); });
  }
  function closeSheet() { const e = $('#sheet'); if (!e || e.hidden) return; e.classList.remove('open'); document.body.style.overflow = ''; setTimeout(() => { e.hidden = true; }, 220); }

  /* ---- Pengelola ---- */
  function drawAdm() {
    const o = C[bln], t = today(), N = nDays(bln), D = Array.from({ length: N }, (_, i) => bln + '-' + pad(i + 1));
    const head = '<th class="nm">PERSONIL SATPAM</th>' + D.map(d => `<th class="${d === t ? 'now' : ''}"><small>${HR[dow(d)]}</small><b>${Number(d.slice(8))}</b></th>`).join('');
    const rows = o.sp.map(s => `<tr><td class="nm"><b>${esc(s.nama)}</b><small>${esc(s.lingkungan || '')}</small></td>` +
      D.map(d => { const k = o.m[s.id] && o.m[s.id][d]; return `<td class="${d === t ? 'now' : ''}"><button class="cell k${k || 'x'}" data-i="${esc(s.id)}" data-d="${d}" aria-label="${esc(s.nama)} tanggal ${Number(d.slice(8))}: ${k ? NM[k] : 'kosong'}">${k || '·'}</button></td>`; }).join('') + '</tr>').join('');
    return nav('<button class="ghost" data-act="auto" title="Shift 1 = 1 satpam, Shift 2 = 2, Shift 3 = 2 per hari; melanjutkan rotasi bulan sebelumnya">Auto-Rotasi 3 Shift</button><button class="ghost" data-act="xl-out">Unduh Excel</button><button class="ghost" data-act="xl-in">Import Excel</button><input type="file" id="jd-file" accept=".xlsx,.xls,.csv" hidden><span class="mono stat" id="jd-stat"></span>') +
      `<div class="legend">${K.map(k => `<span class="lg"><i class="dot k${k}"></i>${k === 'L' ? 'Libur' : 'Shift ' + k + ' ' + NM[k] + ' ' + JAM[k]}</span>`).join('')}<small>Klik sel untuk mengganti shift — tersimpan otomatis. Auto-Rotasi: Shift 1 = 1 satpam, Shift 2 = 2, Shift 3 = 2 per hari, melanjutkan bulan sebelumnya.</small></div>` +
      `<div class="card gridwrap"><table class="grid"><thead><tr>${head}</tr></thead><tbody>${rows || '<tr><td class="nm">Belum ada satpam aktif.</td></tr>'}</tbody></table></div>`;
  }
  const stat = s => { const e = $('#jd-stat'); if (e) e.textContent = s; };
  function paint(btn, k) { btn.className = 'cell k' + k; btn.textContent = k; }
  function cell(btn) {
    const id = btn.dataset.i, d = btn.dataset.d, o = C[bln], row = (o.m[id] = o.m[id] || {}), prev = row[d], nx = prev ? K[(K.indexOf(prev) + 1) % 4] : '1';
    row[d] = nx; paint(btn, nx);                         // optimistik: tampil seketika
    const key = id + '|' + d; P[key] = P[key] || { tanggal: d, id_satpam: id, prev: prev }; P[key].kode_shift = nx; sched();
  }
  function sched() { stat('Menyimpan…'); clearTimeout(T); T = setTimeout(flush, 700); }
  async function flush() {
    const arr = Object.values(P); if (!arr.length) return; P = {};
    const r = await API.call('simpanJadwal', { changes: arr.map(x => ({ tanggal: x.tanggal, id_satpam: x.id_satpam, kode_shift: x.kode_shift })) });
    if (r.success) return stat('Tersimpan ✓');
    if (r.code === 'AUTH') return logout(r.message);
    arr.forEach(x => { const o = C[x.tanggal.slice(0, 7)]; if (!o) return; if (x.prev) o.m[x.id_satpam][x.tanggal] = x.prev; else delete o.m[x.id_satpam][x.tanggal]; });
    draw(); stat(''); toast('Gagal menyimpan: ' + r.message, 'err');
  }
  /* ---- Auto-Rotasi: MELANJUTKAN pola bulan sebelumnya ---- */
  /* ---- Auto-Rotasi: kebutuhan per hari Shift 1 = 1 satpam, Shift 2 = 2, Shift 3 = 2, sisanya Libur; bulan baru MELANJUTKAN bulan sebelumnya ---- */
  const KEB = { '1': 1, '2': 2, '3': 2 }, URUT = ['3', '2', '1'];          // urutan rotasi: Malam → Sore → Pagi → Libur (sama dengan pola jadwal acuan)
  function siklus(n) {                                     // siklus sepanjang jumlah satpam aktif; tiap satpam bergeser 1 posisi per hari → kebutuhan harian SELALU terpenuhi
    let c = []; URUT.forEach(k => { for (let i = 0; i < KEB[k]; i++) c.push(k); }); while (c.length < n) c.push('L'); return c.slice(0, n);
  }
  function posisiDari(c, r, cyc) { const ix = []; cyc.forEach((x, i) => { if (x === c) ix.push(i); }); return ix.length ? ix[Math.min(r, ix.length) - 1] : null; }
  function susunRotasi(sp, po, b) {                        // → { mulai:{id:posisi hari-1}, cyc, lanjut, disesuaikan }
    const n = sp.length, cyc = siklus(n), awal = b + '-01', want = [];
    sp.forEach(s => {
      const row = (po && po.m && po.m[s.id]) || {}, ds = Object.keys(row).filter(t => K.indexOf(row[t]) >= 0).sort();
      if (!ds.length) return want.push(null);
      const last = ds[ds.length - 1], c = row[last]; let r = 1;                // panjang deret kode sama yang berakhir di hari terakhir → tahu posisi di dalam siklus
      while (ds.indexOf(addDay(last, -r)) >= 0 && row[addDay(last, -r)] === c && r < 9) r++;
      const p = posisiDari(c, r, cyc); want.push(p === null ? null : (p + dayDiff(awal, last)) % n);       // hari kosong di ujung bulan lalu ikut dihitung
    });
    const ambil = new Array(n).fill(-1), mulai = {}; let disesuaikan = 0; const bentrok = [], baru = [];
    want.forEach((p, i) => { if (p === null) baru.push(i); else if (ambil[p] < 0) ambil[p] = i; else bentrok.push(i); });
    bentrok.forEach(i => { for (let k = 1; k < n; k++) { const f = (want[i] + k) % n; if (ambil[f] < 0) { ambil[f] = i; disesuaikan++; break; } } });   // dua satpam di posisi sama → yang kedua digeser ke posisi kosong terdekat
    baru.forEach(i => { const f = ambil.indexOf(-1); ambil[f] = i; });        // satpam tanpa jadwal bulan lalu mengisi posisi yang tersisa
    ambil.forEach((i, p) => { if (i >= 0) mulai[sp[i].id] = p; });
    return { mulai: mulai, cyc: cyc, lanjut: want.filter(x => x !== null).length, disesuaikan: disesuaikan };
  }
  const addDay = (t, n) => new Date(new Date(t + 'T12:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10);
  let autoBusy = false;
  async function auto() {
    if (autoBusy) return; const b = bln, o0 = C[b]; if (!o0 || !o0.sp.length) return; autoBusy = true;
    try {
      clearTimeout(T); await flush();                      // simpan dulu klik yang masih tertunda
      const pb = shiftB(b, -1), muat = await load(pb, true), po = C[pb], o = C[b];      // jadwal bulan lalu diambil segar dari server
      if (!muat || !po || !o || bln !== b) { if (!muat || !po) toast('Gagal memuat jadwal ' + label(pb) + '. Periksa koneksi lalu coba lagi.', 'err'); return; }
      const n = o.sp.length, R = susunRotasi(o.sp, po, b), butuh = KEB['1'] + KEB['2'] + KEB['3'];
      const info = R.lanjut ? 'Rotasi DILANJUTKAN dari jadwal ' + label(pb) + ' (' + R.lanjut + ' dari ' + n + ' satpam' + (R.disesuaikan ? '; ' + R.disesuaikan + ' disesuaikan agar kebutuhan terpenuhi' : '') + ').' + (R.lanjut < n ? '\nSatpam tanpa jadwal bulan lalu mengisi posisi yang tersisa.' : '') : label(pb) + ' belum ada jadwal — rotasi dimulai dari awal.';
      const warn = n < butuh ? '\nPERHATIAN: satpam aktif hanya ' + n + ', kebutuhan ' + butuh + ' per hari tidak dapat dipenuhi sepenuhnya.' : '';
      if (!confirm('Isi otomatis rotasi 3 shift untuk ' + label(b) + '?\nKebutuhan per hari: Shift 1 = ' + KEB['1'] + ' satpam, Shift 2 = ' + KEB['2'] + ', Shift 3 = ' + KEB['3'] + ', sisanya Libur.\n' + info + warn + '\nJadwal bulan ini akan ditimpa.')) return;
      o.sp.forEach(s => { for (let d = 1; d <= nDays(b); d++) { const t = b + '-' + pad(d), prev = (o.m[s.id] = o.m[s.id] || {})[t], nx = R.cyc[(R.mulai[s.id] + d - 1) % n]; if (prev !== nx) { o.m[s.id][t] = nx; P[s.id + '|' + t] = { tanggal: t, id_satpam: s.id, prev: prev, kode_shift: nx }; } } });
      draw(); sched(); toast((R.lanjut ? 'Rotasi dilanjutkan dari ' + label(pb) : 'Rotasi dimulai dari awal') + ' • Shift 1 = ' + KEB['1'] + ', Shift 2 = ' + KEB['2'] + ', Shift 3 = ' + KEB['3'] + ' per hari. Menyimpan…', 'ok');
    } finally { autoBusy = false; }
  }
  /* ---- Import / Export Excel (pengelola) ---- */
  let XL = null, PI = null;                               // PI = hasil pratinjau import yang menunggu persetujuan
  function lib() {
    return XL ? Promise.resolve(XL) : new Promise((res, rej) => {
      if (window.XLSX) { XL = window.XLSX; return res(XL); }
      const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      s.onload = () => { XL = window.XLSX; res(XL); }; s.onerror = () => rej(new Error('Gagal memuat pustaka Excel. Periksa koneksi internet.'));
      document.head.appendChild(s);
    });
  }
  const normK = v => { const s = String(v == null ? '' : v).trim().toLowerCase(); if (!s) return null;
    return ({ '1':'1', p:'1', pagi:'1', '2':'2', sore:'2', siang:'2', '3':'3', m:'3', malam:'3', l:'L', libur:'L', off:'L', lepas:'L' })[s] || '?'; };

  async function exportXlsx() {
    const o = C[bln]; if (!o) return toast('Data jadwal belum siap, coba sebentar lagi.', 'err');
    let X; try { X = await lib(); } catch (e) { return toast(e.message, 'err'); }
    const N = nDays(bln), days = Array.from({ length: N }, (_, i) => i + 1), dt = d => bln + '-' + pad(d);
    const aoa = [['BULAN', bln, 'Kode: 1=Pagi (08:00-16:00)  2=Sore (16:00-00:00)  3=Malam (00:00-08:00)  L=Libur  |  Sel kosong = tidak diubah'],
      ['ID', 'Nama', ...days.map(d => d + ' ' + HR[dow(dt(d))])]];
    o.sp.forEach(s => aoa.push([s.id, s.nama, ...days.map(d => (o.m[s.id] || {})[dt(d)] || '')]));
    const ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = [{ wch:10 }, { wch:22 }, ...days.map(() => ({ wch:7 }))];
    const help = X.utils.aoa_to_sheet([['PETUNJUK PENGISIAN JADWAL SHIFT'], [''], ['1. Isi sel pada sheet "Jadwal" dengan kode: 1 (Pagi), 2 (Sore), 3 (Malam), atau L (Libur).'],
      ['2. Kode juga boleh ditulis: pagi, sore, siang, malam, libur.'], ['3. Sel kosong = tidak diubah (jadwal lama tetap).'],
      ['4. Jangan mengubah kolom ID, baris judul, dan sel BULAN (B1). Nama hanya sebagai penanda.'], ['5. Simpan file (.xlsx), lalu klik "Import Excel" di menu Jadwal Shift.'],
      ['6. Untuk bulan baru: pindah ke bulan tujuan di aplikasi, klik "Unduh Excel" — Anda mendapat template kosong bulan itu.']]);
    help['!cols'] = [{ wch:100 }];
    const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Jadwal'); X.utils.book_append_sheet(wb, help, 'Petunjuk');
    X.writeFile(wb, 'Jadwal-Shift-' + bln + '.xlsx'); toast('File Excel diunduh.', 'ok');
  }

  async function ensure(b) { if (!C[b]) await load(b, true); return C[b]; }
  function parseSheet(X, wb) {
    const ws = wb.Sheets['Jadwal'] || wb.Sheets[wb.SheetNames[0]];
    const A = X.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true });
    let month = null, hi = -1;
    A.forEach((r, i) => { const a = String(r[0]).trim().toUpperCase();
      if (a === 'BULAN' && /^\d{4}-(0[1-9]|1[0-2])$/.test(String(r[1]).trim())) month = String(r[1]).trim();
      if (hi < 0 && a === 'ID') hi = i; });
    if (hi < 0) throw new Error('Baris judul "ID | Nama | 1 | 2 …" tidak ditemukan. Pakai file hasil "Unduh Excel".');
    return { A, hi, month };
  }
  async function importFile(file) {
    if (!file) return;
    clearTimeout(T); await flush();                       // simpan dulu klik yang masih tertunda
    try {
      const X = await lib(), wb = X.read(await file.arrayBuffer(), { type: 'array' }), { A, hi, month: fm } = parseSheet(X, wb);
      const month = fm || bln, notes = fm ? [] : ['Sel BULAN tidak terbaca — memakai bulan yang sedang dibuka (' + label(bln) + ').'];
      const o = await ensure(month); if (!o) throw new Error('Gagal memuat jadwal ' + label(month) + '.');
      const N = nDays(month), cols = [];
      A[hi].forEach((h, ci) => { if (ci < 2) return; const d = parseInt(String(h), 10); if (d >= 1 && d <= 31) cols.push([ci, d]); });
      if (!cols.length) throw new Error('Kolom tanggal (1, 2, 3 …) tidak ditemukan pada baris judul.');
      const byId = {}, byNm = {}; o.sp.forEach(s => { byId[s.id.toUpperCase()] = s; byNm[String(s.nama).trim().toLowerCase()] = s; });
      const changes = [], errors = [], st = { rows:0, cells:0, baru:0, diubah:0, sama:0 };
      for (let i = hi + 1; i < A.length; i++) {
        const r = A[i], id = String(r[0]).trim().toUpperCase(), nm = String(r[1]).trim().toLowerCase();
        if (!id && !nm) continue;
        const s = byId[id] || (!id && byNm[nm]);
        if (!s) { errors.push('Baris ' + (i + 1) + ': ' + (id || r[1]) + ' tidak ada di Data Satpam aktif'); continue; }
        st.rows++;
        cols.forEach(([ci, d]) => {
          const k = normK(r[ci]); if (k === null) return;
          if (d > N) return errors.push('Baris ' + (i + 1) + ': tanggal ' + d + ' tidak ada di ' + label(month));
          if (k === '?') return errors.push('Baris ' + (i + 1) + ' (' + s.id + '), tanggal ' + d + ': kode "' + r[ci] + '" tidak valid');
          st.cells++; const t = month + '-' + pad(d), prev = (o.m[s.id] || {})[t];
          if (prev === k) st.sama++; else { prev ? st.diubah++ : st.baru++; changes.push({ tanggal:t, id_satpam:s.id, kode_shift:k, prev:prev }); }
        });
      }
      PI = { month, changes };
      const rowsHtml = [['File', esc(file.name)], ['Bulan', label(month)], ['Satpam terbaca', st.rows], ['Sel terisi', st.cells], ['Jadwal baru', st.baru], ['Jadwal diubah', st.diubah], ['Tidak berubah', st.sama]]
        .map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('');
      const errHtml = (errors.concat(notes)).slice(0, 8).map(e => `<li>${esc(e)}</li>`).join('') + (errors.length > 8 ? `<li>…dan ${errors.length - 8} masalah lain</li>` : '');
      modal(`<div class="sh-body"><h3 id="sh-t">Pratinjau Import Jadwal</h3><dl class="sh-rows">${rowsHtml}</dl>` +
        (errHtml ? `<p class="err" style="min-height:0;margin:8px 0 4px">Perlu diperhatikan (${errors.length + notes.length}):</p><ul class="imp-err">${errHtml}</ul><p class="muted" style="font-size:12px;margin:6px 0 0">Sel bermasalah dilewati. Perbaiki di Excel lalu import ulang bila perlu.</p>` : '') +
        `<button class="btn-primary" data-apply ${changes.length ? '' : 'disabled'}>${changes.length ? 'Terapkan ' + changes.length + ' Perubahan' : 'Tidak ada perubahan'}</button><button class="ghost wide" data-close>Batal</button></div>`);
    } catch (e) { PI = null; toast(e.message || 'Gagal membaca file.', 'err'); }
  }
  async function applyImport() {
    if (!PI || !PI.changes.length) return; const { month, changes } = PI; PI = null;
    const btn = document.querySelector('#sheet [data-apply]'); if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan…'; }
    let done = 0;
    for (let i = 0; i < changes.length; i += 500) {
      const part = changes.slice(i, i + 500), r = await API.call('simpanJadwal', { changes: part.map(x => ({ tanggal:x.tanggal, id_satpam:x.id_satpam, kode_shift:x.kode_shift })) });
      if (!r.success) { if (r.code === 'AUTH') return logout(r.message); toast('Tersimpan ' + done + ' dari ' + changes.length + '. Gagal: ' + r.message, 'err'); break; }
      part.forEach(x => { (C[month].m[x.id_satpam] = C[month].m[x.id_satpam] || {})[x.tanggal] = x.kode_shift; }); done += part.length;
    }
    closeSheet(); bln = month; draw();
    if (done === changes.length) toast(done + ' jadwal berhasil diimpor.', 'ok');
  }
  function modal(html) {
    const e = sheetEl(), p = e.querySelector('.panel'); e.classList.add('w'); p.innerHTML = html; e.hidden = false; document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => e.classList.add('open'));
  }

  function init() {
    C = {}; P = {}; flt = 'Semua'; tab = 'list'; bln = today().slice(0, 7);
    root().addEventListener('click', e => {
      const c = e.target.closest('.cell'), f = e.target.closest('[data-f]'), a = e.target.closest('[data-act]');
      if (c) return cell(c);
      const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; return draw(); }
      const dd = e.target.closest('[data-d]'); if (dd && role !== 'pengelola') return openSheet(dd.dataset.d);
      if (f) { flt = f.dataset.f; return draw(); }
      if (!a) return; const x = a.dataset.act;
      if (x === 'prev' || x === 'next') { bln = shiftB(bln, x === 'next' ? 1 : -1); return open(); }
      if (x === 'now') { bln = today().slice(0, 7); return open(); }
      if (x === 'auto') auto().catch(e => toast('Gagal menyusun rotasi: ' + e.message, 'err'));
      if (x === 'xl-out') exportXlsx();
      if (x === 'xl-in') { const f = $('#jd-file'); if (f) f.click(); }
    });
    root().addEventListener('change', e => { if (e.target.id === 'jd-file') { const f = e.target.files[0]; e.target.value = ''; importFile(f); } });
    load(bln, true);                                      // prefetch saat masuk aplikasi → tab Jadwal langsung terisi
  }
  return { init, open, importFile, exportXlsx, lib, shiftB, label, bust() { Object.keys(C).forEach(k => { C[k].t = 0; }); } };
})();
