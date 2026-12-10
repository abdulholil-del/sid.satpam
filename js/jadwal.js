/* Modul Jadwal (Langkah 3) — satpam: jadwal sendiri; pengelola: grid satpam × tanggal (klik = ganti shift, tersimpan otomatis) */
const JD = (() => {
  const K = ['1','2','3','L'], NM = {'1':'Pagi','2':'Sore','3':'Malam','L':'Libur'}, JAM = {'1':'08:00 - 16:00','2':'16:00 - 00:00','3':'00:00 - 08:00','L':'Istirahat'};
  const BL = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'], HR = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
  let bln = null, C = {}, P = {}, T = null, flt = 'Semua';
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
      else d.rows.forEach(x => o.m[x.tanggal] = x.kode_shift);
      if (!Object.keys(P).length) C[b] = o;               // jangan timpa jika ada perubahan yang belum tersimpan
    } else if (r.code === 'AUTH') return logout(r.message);
    else if (!had && !quiet && b === bln && root()) root().innerHTML = `<div class="card"><p class="err">${esc(r.message)}</p></div>`;
    if (!quiet && b === bln) draw();
  }
  function open() {
    if (!bln) bln = today().slice(0, 7);
    const c = C[bln];
    if (c) draw(); else if (root()) root().innerHTML = nav() + '<div class="card skel" style="height:220px"></div>';
    if (!c || Date.now() - c.t > 30000) load(bln);
    [shiftB(bln, -1), shiftB(bln, 1)].forEach(b => { if (!C[b]) load(b, true); });   // prefetch bulan sebelah → navigasi bulan instan
  }
  function draw() { if (!root() || !C[bln]) return; root().innerHTML = role === 'pengelola' ? drawAdm() : drawMe(); }

  /* ---- Satpam ---- */
  function drawMe() {
    const m = C[bln].m, t = today(), cnt = { '1':0, '2':0, '3':0, L:0 };
    Object.values(m).forEach(k => cnt[k] != null && cnt[k]++);
    let strip = '';
    if (t.slice(0, 7) === bln) {
      strip = '<div class="card strip">' + [-3,-2,-1,0,1,2,3].map(i => { const d = new Date(new Date(t + 'T12:00:00Z').getTime() + i * 864e5).toISOString().slice(0, 10);
        return `<div class="sd${d === t ? ' now' : ''}"><small>${HR[dow(d)].toUpperCase()}</small><b>${Number(d.slice(8))}</b><i class="dot k${m[d] || 'x'}"></i></div>`; }).join('') + '</div>';
    }
    const chips = ['Semua','1','2','3','L'].map(f => `<button class="fchip${flt === f ? ' on' : ''}" data-f="${f}">${f === 'Semua' ? 'Semua' : (f === 'L' ? 'Libur' : 'Shift ' + f + ' ' + NM[f])}</button>`).join('');
    const items = Object.keys(m).sort().filter(d => flt === 'Semua' || m[d] === flt).map(d => { const k = m[d];
      return `<div class="card jd k${k}${d === t ? ' today' : ''}"><div><small class="mono">${dLabel(d)}</small><b>${k === 'L' ? 'Lepas Piket (Libur)' : 'Shift ' + k + ' (' + NM[k] + ')'}</b><span>${JAM[k]}${k === 'L' ? '' : ' WIB'}</span></div>${d === t ? '<span class="bd">HARI INI</span>' : (k !== 'L' && d > t ? '<span class="bd soft">Terjadwal</span>' : '')}</div>`; }).join('');
    return nav() + `<div class="comp-row">${K.map(k => `<div class="comp k${k}"><b>${cnt[k]}</b><small>${NM[k].toUpperCase()}</small></div>`).join('')}</div>` + strip +
      `<div class="chips">${chips}</div>` + (items || '<div class="card"><p class="muted" style="margin:0">Belum ada jadwal pada bulan ini. Hubungi pengelola sekolah.</p></div>');
  }

  /* ---- Pengelola ---- */
  function drawAdm() {
    const o = C[bln], t = today(), N = nDays(bln), D = Array.from({ length: N }, (_, i) => bln + '-' + pad(i + 1));
    const head = '<th class="nm">PERSONIL SATPAM</th>' + D.map(d => `<th class="${d === t ? 'now' : ''}"><small>${HR[dow(d)]}</small><b>${Number(d.slice(8))}</b></th>`).join('');
    const rows = o.sp.map(s => `<tr><td class="nm"><b>${esc(s.nama)}</b><small>${esc(s.lingkungan || '')}</small></td>` +
      D.map(d => { const k = o.m[s.id] && o.m[s.id][d]; return `<td class="${d === t ? 'now' : ''}"><button class="cell k${k || 'x'}" data-i="${esc(s.id)}" data-d="${d}" aria-label="${esc(s.nama)} tanggal ${Number(d.slice(8))}: ${k ? NM[k] : 'kosong'}">${k || '·'}</button></td>`; }).join('') + '</tr>').join('');
    return nav('<button class="ghost" data-act="auto">Auto-Rotasi 3 Shift</button><span class="mono stat" id="jd-stat"></span>') +
      `<div class="legend">${K.map(k => `<span class="lg"><i class="dot k${k}"></i>${k === 'L' ? 'Libur' : 'Shift ' + k + ' ' + NM[k] + ' ' + JAM[k]}</span>`).join('')}<small>Klik sel untuk mengganti shift — tersimpan otomatis.</small></div>` +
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
  function auto() {
    const o = C[bln]; if (!o || !o.sp.length || !confirm('Isi otomatis rotasi 3 shift untuk ' + label(bln) + '?\nJadwal bulan ini akan ditimpa.')) return;
    o.sp.forEach((s, i) => { for (let d = 1; d <= nDays(bln); d++) { const t = bln + '-' + pad(d), prev = (o.m[s.id] = o.m[s.id] || {})[t], nx = K[(i + d - 1) % 4]; if (prev !== nx) { o.m[s.id][t] = nx; P[s.id + '|' + t] = { tanggal: t, id_satpam: s.id, prev: prev, kode_shift: nx }; } } });
    draw(); sched();
  }
  function init() {
    C = {}; P = {}; flt = 'Semua'; bln = today().slice(0, 7);
    root().addEventListener('click', e => {
      const c = e.target.closest('.cell'), f = e.target.closest('[data-f]'), a = e.target.closest('[data-act]');
      if (c) return cell(c);
      if (f) { flt = f.dataset.f; return draw(); }
      if (!a) return; const x = a.dataset.act;
      if (x === 'prev' || x === 'next') { bln = shiftB(bln, x === 'next' ? 1 : -1); return open(); }
      if (x === 'now') { bln = today().slice(0, 7); return open(); }
      if (x === 'auto') auto();
    });
    load(bln, true);                                      // prefetch saat masuk aplikasi → tab Jadwal langsung terisi
  }
  return { init, open };
})();
