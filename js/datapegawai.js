/* Data Master Pegawai (pengelola): daftar, tambah/ubah, aktif/nonaktif, reset password, kelengkapan, impor & ekspor Excel */
const DM = (() => {
  const ST = ['PNS', 'CPNS', 'PPPK', 'GTT', 'PTT', 'Honorer', 'Lainnya'], AG = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'];
  const PD = ['SD', 'SMP', 'SMA/SMK', 'D1', 'D2', 'D3', 'D4', 'S1', 'S2', 'S3'];
  const GOL = ['I/a','I/b','I/c','I/d','II/a','II/b','II/c','II/d','III/a','III/b','III/c','III/d','IV/a','IV/b','IV/c','IV/d','IV/e','V','VII','IX','X'];
  const KOL = [['id','ID Akun'],['nama','Nama Lengkap'],['nip','NIP'],['nik','NIK'],['jenis_kelamin','Jenis Kelamin (L/P)'],['tempat_lahir','Tempat Lahir'],['tanggal_lahir','Tanggal Lahir'],['agama','Agama'],['status_kepegawaian','Status Kepegawaian'],
    ['jabatan','Jabatan'],['golongan','Golongan'],['pendidikan','Pendidikan Terakhir'],['tmt','TMT (Tanggal Mulai Tugas)'],['unit','Unit Kerja'],['no_hp','No HP'],['email','Email'],['alamat','Alamat'],['catatan','Catatan'],['aktif','Status Akun']];
  const nz = h => String(h == null ? '' : h).toLowerCase().replace(/[^a-z0-9]/g, '');
  const HM = {}; KOL.forEach(k => { HM[nz(k[1])] = k[0]; HM[nz(k[0])] = k[0]; });
  Object.assign(HM, { idakun:'id', nama:'nama', namapegawai:'nama', jeniskelamin:'jenis_kelamin', jk:'jenis_kelamin', pendidikan:'pendidikan', tmt:'tmt', unitkerja:'unit', unit:'unit', nohp:'no_hp', hp:'no_hp', telepon:'no_hp', statusakun:'aktif', status:'status_kepegawaian' });
  const PERS = [10, 25, 50, 100];
  const perAwal = () => { try { const v = Number(localStorage.getItem('ps_dm_per')); return PERS.indexOf(v) >= 0 ? v : 10; } catch (e) { return 10; } };
  let D = null, F = { q:'', st:'', unit:'', akun:'aktif', hal:1, per:perAwal() }, PV = null, M = null, busy = false;
  const root = () => $('#dm-root');
  const bacaBuf = f => f.arrayBuffer ? f.arrayBuffer() : new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('Gagal membaca file.')); r.readAsArrayBuffer(f); });

  /* ---------- modal ---------- */
  function modal(html) {
    closeM(); const e = document.createElement('div'); e.className = 'sheet open w'; e.innerHTML = '<div class="scrim" data-x></div><div class="panel" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(e); document.body.style.overflow = 'hidden'; e.addEventListener('click', ev => { if (ev.target.closest('[data-x]')) closeM(); }); M = e; return e;
  }
  function closeM() { if (M) { M.remove(); M = null; document.body.style.overflow = ''; } }

  /* ---------- data ---------- */
  async function load(quiet) {
    const r = await API.call('pegawaiMasterList');
    if (r.success) D = { t: Date.now(), items: r.data.items, ringkas: r.data.ringkas }; else if (r.code === 'AUTH') return logout(r.message);
    else if (!D && !quiet && root()) { root().innerHTML = `<div class="card"><p class="err">${esc(r.message)}</p></div>`; return; }
    if (!quiet || root()) draw();
  }
  const sync = () => { if (typeof ADM !== 'undefined') ADM.reload(); };
  const SESUDAH = { sesudah: [['pegawaiMasterList', {}], ['ringkasAdmin', {}]] };   // tulis + daftar terbaru + angka dashboard dalam 1 panggilan (dashboard memakai hasilnya, tanpa panggilan baru)
  function terap(r) { const x = r && r.sesudah && r.sesudah[0]; if (!x || !x.success) return false; D = { t: Date.now(), items: x.data.items, ringkas: x.data.ringkas }; draw(); return true; }

  /* ---------- tampilan daftar ---------- */
  const stBadge = s => s ? `<span class="sk ${esc(s)}">${esc(s)}</span>` : '<span class="sk N">Belum diisi</span>';
  const bar = L => `<div class="dm-lk" title="${L.kurang.length ? 'Belum diisi: ' + esc(L.kurang.join(', ')) : 'Data lengkap'}"><div class="dm-bar"><i class="${L.pct >= 90 ? 'g' : L.pct >= 60 ? 'w' : 'r'}" style="width:${L.pct}%"></i></div><small>${L.pct}%</small></div>`;
  function filtered() {
    const q = F.q.trim().toLowerCase();
    return D.items.filter(x => (F.akun === 'semua' || (F.akun === 'aktif') === x.aktif) && (!F.st || (F.st === '-' ? !x.status_kepegawaian : x.status_kepegawaian === F.st)) && (!F.unit || x.unit === F.unit)
      && (!q || [x.nama, x.id, x.nip, x.nik, x.jabatan, x.unit, x.no_hp].join(' ').toLowerCase().indexOf(q) >= 0));
  }
  function view() {                                      // hasil filter → potong per halaman (halaman otomatis dijaga agar tidak melewati batas)
    const all = filtered(), total = all.length, pages = Math.max(1, Math.ceil(total / F.per));
    if (F.hal > pages) F.hal = pages; if (F.hal < 1) F.hal = 1;
    const a = (F.hal - 1) * F.per; return { total: total, pages: pages, a: a, list: all.slice(a, a + F.per) };
  }
  const infoTxt = v => v.total ? 'Menampilkan ' + (v.a + 1) + '–' + (v.a + v.list.length) + ' dari ' + v.total + ' pegawai' + (v.total !== D.items.length ? ' (terfilter dari ' + D.items.length + ')' : '') : '0 pegawai';
  function rowsHTML(v) {
    const l = v.list;
    if (!l.length) return '<tr><td colspan="7"><div class="sj-empty" style="padding:24px"><b>Tidak ada pegawai</b><span>Ubah kata kunci atau filter.</span></div></td></tr>';
    return l.map(x => `<tr class="${x.aktif ? '' : 'off'}"><td class="nm"><div class="dm-p"><span class="av sm">${esc(initials(x.nama))}</span><div><b>${esc(x.nama)}</b><small class="mono">${esc(x.id)}${x.nip ? ' • ' + esc(x.nip) : ''}</small></div></div></td>
      <td><b class="dm-j">${esc(x.jabatan || '—')}</b><small>${esc(x.unit || '')}</small></td><td>${stBadge(x.status_kepegawaian)}${x.golongan ? `<small>Gol. ${esc(x.golongan)}</small>` : ''}</td>
      <td><span class="mono">${esc(x.no_hp || '—')}</span><small>${esc(x.email || '')}</small></td>
      <td><span class="stb ${x.aktif ? 'H' : 'N'}">${x.aktif ? 'AKTIF' : 'NONAKTIF'}</span>${x.wajib ? '<small>Wajib ganti password</small>' : ''}</td><td>${bar(x.lengkap)}</td>
      <td class="dm-ac"><button class="ghost sm" data-dm="edit" data-id="${esc(x.id)}">Edit</button><button class="ghost sm" data-dm="reset" data-id="${esc(x.id)}">Reset PW</button><button class="ghost sm" data-dm="aktif" data-id="${esc(x.id)}">${x.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button></td></tr>`).join('');
  }
  function pagerHTML(v) {
    const cur = F.hal, n = v.pages, nums = []; let btns = '', prev = 0;
    for (let i = 1; i <= n; i++) if (i === 1 || i === n || Math.abs(i - cur) <= 1) nums.push(i);        // 1 … (halaman aktif ±1) … terakhir
    nums.forEach(i => { if (prev && i - prev > 1) btns += '<span class="dm-el" aria-hidden="true">…</span>'; btns += `<button class="dm-pn${i === cur ? ' on' : ''}" data-dm="hal" data-h="${i}"${i === cur ? ' aria-current="page"' : ''} aria-label="Halaman ${i}">${i}</button>`; prev = i; });
    const nb = (h, t, dis, lab) => `<button class="dm-pn" data-dm="hal" data-h="${h}"${dis ? ' disabled' : ''} aria-label="${lab}">${t}</button>`;
    return `<div class="dm-per"><label for="dm-per">Tampilkan</label><select id="dm-per" aria-label="Jumlah baris per halaman">${PERS.map(p => `<option value="${p}"${F.per === p ? ' selected' : ''}>${p}</option>`).join('')}</select><span>per halaman</span></div>
      <div class="dm-nav" role="navigation" aria-label="Halaman daftar pegawai">${nb('first', '«', cur <= 1, 'Halaman pertama')}${nb('prev', '‹', cur <= 1, 'Halaman sebelumnya')}<span class="dm-nums">${btns}</span><span class="dm-pi">Hal. ${cur} / ${n}</span>${nb('next', '›', cur >= n, 'Halaman berikutnya')}${nb('last', '»', cur >= n, 'Halaman terakhir')}</div>`;
  }
  function segarkan() {                                  // perbarui baris, keterangan, dan pager tanpa menggambar ulang kolom pencarian
    if (!D) return; const v = view(), b = $('#dm-body'), c = $('#dm-count'), p = $('#dm-pager');
    if (b) b.innerHTML = rowsHTML(v); if (c) c.textContent = infoTxt(v); if (p) p.innerHTML = pagerHTML(v);
  }
  function pindah(h) {
    const n = view().pages; F.hal = h === 'first' ? 1 : h === 'last' ? n : h === 'prev' ? F.hal - 1 : h === 'next' ? F.hal + 1 : Number(h) || 1; segarkan();
    const t = $('#dm-tbl'); if (t) { t.scrollTop = 0; if (t.scrollIntoView) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }
  function draw() {
    const el = root(); if (!el) return;
    const head = `<div class="dm-head"><div><h2 class="sj-title" style="margin-bottom:2px">Data Pegawai</h2><p class="muted" style="margin:0">Data master pegawai, akun presensi, dan kelengkapan data.</p></div>
      <div class="dm-actb"><button class="a-btn dm-pri" data-dm="tambah">+ Tambah Pegawai</button><button class="ghost" data-dm="impor">Import Excel</button><button class="ghost" data-dm="ekspor">Unduh Excel</button><button class="ghost" data-dm="templat">Template</button><input type="file" id="dm-file" accept=".xlsx,.xls,.csv" hidden></div></div>`;
    if (!D) { el.innerHTML = head + '<div class="card skel" style="height:90px;margin-bottom:12px"></div><div class="card skel" style="height:260px"></div>'; return; }
    const r = D.ringkas, v = view(), units = [...new Set(D.items.map(x => x.unit).filter(Boolean))].sort();
    const tile = (l, v, c) => `<div class="dm-tile ${c || ''}"><small>${l}</small><b>${v}</b></div>`;
    const opt = (v, l, cur) => `<option value="${esc(v)}"${cur === v ? ' selected' : ''}>${esc(l)}</option>`;
    el.innerHTML = head + `<div class="dm-tiles">${tile('Pegawai Aktif', r.aktif)}${tile('PNS / CPNS', r.pns)}${tile('PPPK', r.pppk)}${tile('Honorer & Lainnya', r.lainnya)}${tile('Nonaktif', r.nonaktif)}${tile('Kelengkapan Data', r.rata + '%', r.rata >= 90 ? 'g' : r.rata >= 60 ? 'w' : 'r')}</div>
      <div class="card dm-bar2"><input id="dm-q" type="search" placeholder="Cari nama, NIP, NIK, jabatan, unit…" value="${esc(F.q)}" aria-label="Cari pegawai">
      <select id="dm-st" aria-label="Status kepegawaian">${opt('', 'Semua status', F.st)}${ST.map(s => opt(s, s, F.st)).join('')}${opt('-', 'Belum diisi', F.st)}</select>
      <select id="dm-un" aria-label="Unit kerja">${opt('', 'Semua unit', F.unit)}${units.map(u => opt(u, u, F.unit)).join('')}</select>
      <select id="dm-ak" aria-label="Status akun">${opt('aktif', 'Akun aktif', F.akun)}${opt('nonaktif', 'Akun nonaktif', F.akun)}${opt('semua', 'Semua akun', F.akun)}</select><span class="dm-cnt" id="dm-count">${infoTxt(v)}</span></div>
      <div class="card gridwrap dm-card" id="dm-tbl"><table class="grid dt dm-t"><thead><tr><th class="nm">PEGAWAI</th><th>JABATAN &amp; UNIT</th><th>STATUS</th><th>KONTAK</th><th>AKUN</th><th>KELENGKAPAN</th><th>AKSI</th></tr></thead><tbody id="dm-body">${rowsHTML(v)}</tbody></table></div>
      <div class="card dm-pager" id="dm-pager">${pagerHTML(v)}</div>
      <p class="muted" style="font-size:12px;margin-top:10px">Kelengkapan dihitung dari: nama, unit, NIK, jenis kelamin, tempat &amp; tanggal lahir, status kepegawaian, jabatan, no. HP, alamat (+ NIP untuk PNS/CPNS/PPPK). Arahkan kursor ke batang untuk melihat yang belum diisi.</p>`;
  }

  /* ---------- formulir tambah / ubah ---------- */
  function formHTML(p) {
    const e = !!p, v = k => esc(p && p[k] != null ? p[k] : '');
    const inp = (k, lab, o) => { o = o || {}; return `<div class="dm-f${o.full ? ' full' : ''}"><label for="f-${k}">${lab}${o.req ? ' <b>*</b>' : ''}</label><input id="f-${k}" name="${k}" type="${o.type || 'text'}" value="${o.val != null ? o.val : v(k)}"${o.ph ? ` placeholder="${o.ph}"` : ''}${o.max ? ` maxlength="${o.max}"` : ''}${o.list ? ` list="${o.list}"` : ''}${o.ro ? ' readonly' : ''}${o.im ? ` inputmode="${o.im}"` : ''} autocomplete="off"></div>`; };
    const sel = (k, lab, opts) => `<div class="dm-f"><label for="f-${k}">${lab}</label><select id="f-${k}" name="${k}"><option value="">— pilih —</option>${opts.map(x => { const a = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(a[0])}"${p && p[k] === a[0] ? ' selected' : ''}>${esc(a[1])}</option>`; }).join('')}</select></div>`;
    return `<div class="sh-head" style="background:linear-gradient(135deg,#0B3A8F,#1E40AF)"><div><small>${e ? esc(p.id) : 'Pegawai baru'}</small><h3 id="sh-t">${e ? 'Ubah Data Pegawai' : 'Tambah Pegawai'}</h3></div></div>
      <form id="dm-f" class="dm-form" novalidate><h4>Akun Presensi</h4><div class="dm-g">
        ${inp('id', 'ID Akun (untuk login)', { ro: e, ph: 'Kosongkan = otomatis (PGW-xx)', max: 20 })}
        <div class="dm-f"><label for="f-aktif">Status Akun</label><select id="f-aktif" name="aktif"><option value="Aktif"${!p || p.aktif ? ' selected' : ''}>Aktif</option><option value="Nonaktif"${p && !p.aktif ? ' selected' : ''}>Nonaktif (tidak bisa login)</option></select></div>
        ${e ? '' : inp('password', 'Password Awal', { ph: 'Kosongkan = satpam123', type: 'text', val: '' })}</div>
      <h4>Identitas</h4><div class="dm-g">${inp('nama', 'Nama Lengkap (beserta gelar)', { req: 1, max: 100, full: 1 })}${inp('nik', 'NIK (16 digit)', { max: 16, im: 'numeric' })}${sel('jenis_kelamin', 'Jenis Kelamin', [['L', 'Laki-laki'], ['P', 'Perempuan']])}
        ${inp('tempat_lahir', 'Tempat Lahir', { max: 60 })}${inp('tanggal_lahir', 'Tanggal Lahir', { type: 'date' })}${sel('agama', 'Agama', AG)}</div>
      <h4>Kepegawaian</h4><div class="dm-g">${sel('status_kepegawaian', 'Status Kepegawaian', ST)}${inp('nip', 'NIP / NI PPPK (18 digit)', { max: 18, im: 'numeric' })}${inp('jabatan', 'Jabatan', { max: 80, ph: 'mis. Kepala Tata Usaha' })}
        ${inp('golongan', 'Golongan / Pangkat', { list: 'dm-gol', max: 20 })}<datalist id="dm-gol">${GOL.map(g => `<option value="${g}">`).join('')}</datalist>${sel('pendidikan', 'Pendidikan Terakhir', PD)}${inp('tmt', 'TMT (Tanggal Mulai Tugas)', { type: 'date' })}${inp('unit', 'Unit Kerja', { req: 1, max: 60, ph: 'mis. Tata Usaha', full: 1 })}</div>
      <h4>Kontak</h4><div class="dm-g">${inp('no_hp', 'No. HP', { im: 'tel', ph: '081234567890', max: 20 })}${inp('email', 'Email', { type: 'email', max: 100 })}
        <div class="dm-f full"><label for="f-alamat">Alamat</label><textarea id="f-alamat" name="alamat" rows="2" maxlength="255">${v('alamat')}</textarea></div>
        <div class="dm-f full"><label for="f-catatan">Catatan</label><textarea id="f-catatan" name="catatan" rows="2" maxlength="300">${v('catatan')}</textarea></div></div>
      <p class="err" id="dm-err" role="alert"></p>
      <div class="dm-foot"><button type="button" class="ghost" data-x>Batal</button><button type="submit" class="btn-primary" id="dm-save">${e ? 'SIMPAN PERUBAHAN' : 'TAMBAH PEGAWAI'}</button></div></form>`;
  }
  function bukaForm(p) {
    const m = modal(formHTML(p)), f = m.querySelector('#dm-f'), err = m.querySelector('#dm-err');
    f.addEventListener('submit', async ev => {
      ev.preventDefault(); if (busy) return; err.textContent = ''; const d = {};
      [...f.elements].forEach(x => { if (x.name) d[x.name] = x.value; }); d.aktif = d.aktif !== 'Nonaktif'; if (p) d.id = p.id; else { if (!d.id) delete d.id; if (!d.password) delete d.password; }
      if (String(d.nama || '').trim().length < 3) return err.textContent = 'Nama lengkap wajib diisi (min. 3 karakter).';
      busy = true; const b = m.querySelector('#dm-save'); b.disabled = true; b.textContent = 'Menyimpan…';
      const r = await API.call('pegawaiMasterSimpan', d, SESUDAH); busy = false;
      if (!r.success) { if (r.code === 'AUTH') return logout(r.message); b.disabled = false; b.textContent = p ? 'SIMPAN PERUBAHAN' : 'TAMBAH PEGAWAI'; return err.textContent = r.message || 'Gagal menyimpan.'; }
      closeM(); toast(p ? 'Data pegawai diperbarui.' : 'Pegawai ditambahkan.', 'ok'); if (!terap(r)) await load(); sync();
      if (r.data.baru) kredensial([{ id: r.data.id, password: r.data.password }]);
    });
  }
  function kredensial(list) {
    modal(`<div class="sh-body"><h3 id="sh-t">Akun Pegawai Dibuat</h3><p class="muted">Berikan ID dan password awal ini kepada pegawai. <b>Password hanya tampil sekali</b> dan wajib diganti saat login pertama.</p>
      <table class="grid dt" style="width:100%"><thead><tr><th>ID LOGIN</th><th>PASSWORD AWAL</th></tr></thead><tbody>${list.map(x => `<tr><td class="mono">${esc(x.id)}</td><td class="mono">${esc(x.password)}</td></tr>`).join('')}</tbody></table>
      <button class="btn-primary" data-x style="margin-top:14px">Selesai</button><button class="ghost wide" id="dm-salin">Salin ke Papan Klip</button></div>`);
    const s = $('#dm-salin'); if (s) s.onclick = () => { try { navigator.clipboard.writeText(list.map(x => x.id + '\t' + x.password).join('\n')); toast('Disalin.', 'ok'); } catch (e) { toast('Gagal menyalin.', 'err'); } };
  }

  /* ---------- aksi baris ---------- */
  async function aksi(a, id) {
    const x = D && D.items.find(y => y.id === id);
    if (a === 'edit' && x) return bukaForm(x);
    if (a === 'reset') {
      const pw = prompt('Password sementara untuk ' + id + ' (minimal 6 karakter):', 'satpam123'); if (pw === null) return;
      if (pw.length < 6) return toast('Password minimal 6 karakter.', 'err');
      const r = await API.call('resetPassword', { id, password: pw }); if (r.success) { toast('Password direset. Pegawai wajib menggantinya saat login.', 'ok'); load(true); } else if (r.code === 'AUTH') logout(r.message); else toast(r.message, 'err');
    }
    if (a === 'aktif' && x) {
      if (!confirm((x.aktif ? 'Nonaktifkan akun ' : 'Aktifkan kembali akun ') + x.nama + '?' + (x.aktif ? '\nPegawai tidak bisa login, riwayat absen tetap tersimpan.' : ''))) return;
      const r = await API.call('pegawaiMasterAktif', { id, aktif: !x.aktif }, SESUDAH); if (r.success) { toast(x.aktif ? 'Akun dinonaktifkan.' : 'Akun diaktifkan.', 'ok'); if (!terap(r)) await load(); sync(); } else if (r.code === 'AUTH') logout(r.message); else toast(r.message, 'err');
    }
  }

  /* ---------- Excel ---------- */
  const cap = (k, v) => k === 'aktif' ? (v ? 'Aktif' : 'Nonaktif') : (v == null ? '' : String(v));
  function simpanXlsx(X, nama, sheets) { const wb = X.utils.book_new(); sheets.forEach(s => { const w = X.utils.aoa_to_sheet(s[1]); if (s[2]) w['!cols'] = s[2]; X.utils.book_append_sheet(wb, w, s[0]); }); X.writeFile(wb, nama); }
  const lebar = KOL.map(k => ({ wch: Math.max(12, Math.min(30, k[1].length + 4)) }));
  async function ekspor(kosong) {
    if (!kosong && !D) return toast('Data belum siap, coba sebentar lagi.', 'err'); let X; try { X = await JD.lib(); } catch (e) { return toast(e.message, 'err'); }
    const head = KOL.map(k => k[1]);
    const rows = kosong ? [['PGW-06', 'Budi Santoso, S.Kom', '', '3174010101900099', 'L', 'Tangerang', '1990-01-01', 'Islam', 'Honorer', 'Operator Sekolah', '', 'S1', '2020-07-01', 'Tata Usaha', '081234567890', 'budi@sekolah.id', 'Jl. Contoh No. 1', '', 'Aktif']] : D.items.map(x => KOL.map(k => cap(k[0], x[k[0]])));
    const petunjuk = [['PETUNJUK PENGISIAN DATA PEGAWAI'], [''], ['1. Satu baris = satu pegawai. Jangan mengubah/menghapus baris judul pada sheet "Pegawai".'], ['2. Kolom wajib: Nama Lengkap. ID Akun kosong = akun BARU dengan ID otomatis (PGW-xx) dan password awal satpam123.'],
      ['3. ID Akun terisi dan sudah ada = data pegawai tersebut DIPERBARUI. Sel kosong = data lama dipertahankan.'], ['4. NIK 16 digit, NIP 18 digit: format sel WAJIB Teks (Text) agar angka tidak berubah. Status PNS/CPNS/PPPK wajib NIP.'],
      ['5. Jenis Kelamin: L atau P. Status Kepegawaian: ' + ST.join(', ') + '. Agama: ' + AG.join(', ') + '.'], ['6. Tanggal: TTTT-BB-HH (mis. 1990-01-31). No HP: 08xxxxxxxxxx. Status Akun: Aktif atau Nonaktif.'], ['7. Maksimal 200 baris per impor. Anda akan melihat pratinjau dan daftar kesalahan sebelum data disimpan.']];
    simpanXlsx(X, kosong ? 'Template-Data-Pegawai.xlsx' : 'Data-Pegawai-' + new Date().toLocaleDateString('sv-SE', WIB) + '.xlsx', [['Pegawai', [head].concat(rows), lebar], ['Petunjuk', petunjuk, [{ wch: 110 }]]]); toast('File Excel diunduh.', 'ok');
  }
  function tgl(X, v) {
    if (v instanceof Date) return v.getFullYear() + '-' + String(v.getMonth() + 1).padStart(2, '0') + '-' + String(v.getDate()).padStart(2, '0');
    if (typeof v === 'number' && v > 1000) { const d = X.SSF.parse_date_code(v); return d ? d.y + '-' + String(d.m).padStart(2, '0') + '-' + String(d.d).padStart(2, '0') : ''; }
    const s = String(v).trim(), m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(s); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : s;
  }
  function cel(X, k, v, o) {
    if (v === '' || v == null) return '';
    if (k === 'nik' || k === 'nip') { if (typeof v === 'number') { if (Math.abs(v) >= 1e15) { o._err = (o._err ? o._err + '; ' : '') + k.toUpperCase() + ' berupa angka (digit terakhir bisa berubah). Ubah format sel menjadi Teks lalu isi ulang.'; return ''; } return String(v); } return String(v).trim(); }
    if (k === 'tanggal_lahir' || k === 'tmt') return tgl(X, v);
    return String(v).trim();
  }
  async function impor(file) {
    if (!file) return; let X; try { X = await JD.lib(); } catch (e) { return toast(e.message, 'err'); }
    try {
      const wb = X.read(new Uint8Array(await bacaBuf(file)), { type: 'array' }), ws = wb.Sheets['Pegawai'] || wb.Sheets[wb.SheetNames[0]];
      const A = X.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true }), hi = A.findIndex(r => r.some(c => HM[nz(c)] === 'nama'));
      if (hi < 0) throw new Error('Baris judul tidak ditemukan (harus ada kolom "Nama Lengkap"). Pakai file hasil Unduh Excel atau Template.');
      const cols = {}; A[hi].forEach((c, i) => { const k = HM[nz(c)]; if (k && cols[k] === undefined) cols[k] = i; });
      const rows = []; for (let i = hi + 1; i < A.length; i++) { const r = A[i]; if (r.every(c => String(c).trim() === '')) continue; const o = { _baris: i + 1 }; Object.keys(cols).forEach(k => { o[k] = cel(X, k, r[cols[k]], o); }); rows.push(o); }
      if (!rows.length) throw new Error('Tidak ada baris data pada file.'); if (rows.length > 200) throw new Error('Maksimal 200 baris per impor (file berisi ' + rows.length + ').');
      const r = await API.call('pegawaiMasterImport', { rows: rows, dry: true }); if (!r.success) { if (r.code === 'AUTH') return logout(r.message); throw new Error(r.message); }
      PV = { rows: rows, nama: file.name, res: r.data }; pratinjau();
    } catch (e) { PV = null; toast(e.message || 'Gagal membaca file.', 'err'); }
  }
  function pratinjau() {
    const r = PV.res, ok = r.baru + r.ubah, g = r.gagal;
    modal(`<div class="sh-body"><h3 id="sh-t">Pratinjau Import Data Pegawai</h3><dl class="sh-rows"><div><dt>File</dt><dd>${esc(PV.nama)}</dd></div><div><dt>Baris terbaca</dt><dd>${PV.rows.length}</dd></div><div><dt>Pegawai baru</dt><dd>${r.baru}</dd></div><div><dt>Diperbarui</dt><dd>${r.ubah}</dd></div><div><dt>Bermasalah (dilewati)</dt><dd>${g.length}</dd></div></dl>
      ${g.length ? `<p class="err" style="min-height:0;margin:8px 0 4px">Perlu diperbaiki (${g.length}):</p><ul class="imp-err">${g.slice(0, 12).map(x => `<li>Baris ${x.baris}${x.id ? ' (' + esc(x.id) + ')' : ''}: ${esc(x.pesan)}</li>`).join('')}${g.length > 12 ? `<li>…dan ${g.length - 12} lainnya</li>` : ''}</ul>` : ''}
      <p class="muted" style="font-size:12px;margin:8px 0 0">Sel kosong mempertahankan data lama. Pegawai baru mendapat password awal <b>satpam123</b> (wajib diganti).</p>
      <button class="btn-primary" id="dm-apply" ${ok ? '' : 'disabled'}>${ok ? 'Terapkan ' + ok + ' Data' : 'Tidak ada data yang bisa diterapkan'}</button><button class="ghost wide" data-x>Batal</button></div>`);
    const b = $('#dm-apply'); if (b && ok) b.onclick = async () => {
      b.disabled = true; b.textContent = 'Menyimpan…'; const r2 = await API.call('pegawaiMasterImport', { rows: PV.rows, dry: false }, SESUDAH);
      if (!r2.success) { if (r2.code === 'AUTH') return logout(r2.message); b.disabled = false; b.textContent = 'Terapkan ' + ok + ' Data'; return toast(r2.message, 'err'); }
      closeM(); toast(r2.data.baru + ' pegawai baru, ' + r2.data.ubah + ' diperbarui.', 'ok'); PV = null; if (!terap(r2)) await load(); sync(); if (r2.data.dibuat.length) kredensial(r2.data.dibuat);
    };
  }

  /* ---------- siklus hidup ---------- */
  function init() {
    const el = root(); if (!el) return;
    el.addEventListener('click', e => { const b = e.target.closest('[data-dm]'); if (!b) return; const a = b.dataset.dm;
      if (a === 'hal') return pindah(b.dataset.h); if (a === 'tambah') return bukaForm(null); if (a === 'impor') { const f = $('#dm-file'); return f && f.click(); } if (a === 'ekspor') return ekspor(false); if (a === 'templat') return ekspor(true); aksi(a, b.dataset.id); });
    el.addEventListener('input', e => { if (e.target.id === 'dm-q') { F.q = e.target.value; F.hal = 1; segarkan(); } });
    el.addEventListener('change', e => { const t = e.target;
      if (t.id === 'dm-st') F.st = t.value; else if (t.id === 'dm-un') F.unit = t.value; else if (t.id === 'dm-ak') F.akun = t.value; else if (t.id === 'dm-per') { F.per = PERS.indexOf(Number(t.value)) >= 0 ? Number(t.value) : 10; try { localStorage.setItem('ps_dm_per', String(F.per)); } catch (x) {} } else if (t.id === 'dm-file') { const f = t.files[0]; t.value = ''; return impor(f); } else return;
      F.hal = 1; segarkan(); });
    if (typeof role !== 'undefined' && role === 'pengelola') load(true);                 // muat di latar belakang → halaman langsung terisi
  }
  function open() { draw(); if (!D || Date.now() - D.t > 30000) load(); }
  function reset() { D = null; F = { q:'', st:'', unit:'', akun:'aktif', hal:1, per:perAwal() }; PV = null; closeM(); busy = false; }
  return { init, open, reset };
})();
