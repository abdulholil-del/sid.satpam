/* Data Master Satpam & Pos (pengelola): daftar satpam, penempatan pos jaga, sertifikasi Gada/KTA, impor-ekspor Excel */
const DS = (() => {
  const JAB = ['Danru', 'Wadanru', 'Anggota'], AG = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'], KERJA = ['PNS', 'Honorer', 'Outsourcing', 'PTT', 'Lainnya'], GADA = ['Gada Pratama', 'Gada Madya', 'Gada Utama', 'Belum Ada'];
  const KOL = [['id','ID Akun'],['nama','Nama Lengkap'],['nik','NIK'],['jenis_kelamin','Jenis Kelamin (L/P)'],['tempat_lahir','Tempat Lahir'],['tanggal_lahir','Tanggal Lahir'],['agama','Agama'],['status_kerja','Status Kerja'],['jabatan','Jabatan (Danru/Wadanru/Anggota)'],['regu','Regu'],['pos','Pos Jaga'],
    ['sertifikat_gada','Sertifikat Gada'],['no_kta','No. KTA'],['masa_berlaku_kta','Masa Berlaku KTA'],['tmt','TMT (Tanggal Mulai Tugas)'],['no_hp','No HP'],['email','Email'],['alamat','Alamat'],['kontak_darurat_nama','Nama Kontak Darurat'],['kontak_darurat_hp','HP Kontak Darurat'],['catatan','Catatan'],['aktif','Status Akun']];
  const nz = h => String(h == null ? '' : h).toLowerCase().replace(/[^a-z0-9]/g, '');
  const HM = {}; KOL.forEach(k => { HM[nz(k[1])] = k[0]; HM[nz(k[0])] = k[0]; });
  Object.assign(HM, { idakun:'id', namapegawai:'nama', namasatpam:'nama', jeniskelamin:'jenis_kelamin', jk:'jenis_kelamin', jabatan:'jabatan', poskaga:'pos', penempatan:'pos', kta:'no_kta', nokta:'no_kta', masaberlakukta:'masa_berlaku_kta', tmt:'tmt', nohp:'no_hp', hp:'no_hp', statusakun:'aktif', statuskerja:'status_kerja' });
  const PERS = [10, 25, 50, 100], perAwal = () => { try { const v = Number(localStorage.getItem('ps_ds_per')); return PERS.indexOf(v) >= 0 ? v : 10; } catch (e) { return 10; } };
  let D = null, F = { q:'', jab:'', pos:'', akun:'aktif', hal:1, per:perAwal() }, tab = 'daftar', PV = null, M = null, busy = false;
  const root = () => $('#ds-root'), SESUDAH = { sesudah: [['satpamMasterList', {}], ['ringkasAdmin', {}]] };
  const bacaBuf = f => f.arrayBuffer ? f.arrayBuffer() : new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('Gagal membaca file.')); r.readAsArrayBuffer(f); });
  const sync = () => { if (typeof ADM !== 'undefined') ADM.reload(); };
  function modal(html) { closeM(); const e = document.createElement('div'); e.className = 'sheet open w'; e.innerHTML = '<div class="scrim" data-x></div><div class="panel" role="dialog" aria-modal="true">' + html + '</div>'; document.body.appendChild(e); document.body.style.overflow = 'hidden'; e.addEventListener('click', ev => { if (ev.target.closest('[data-x]')) closeM(); }); M = e; return e; }
  function closeM() { if (M) { M.remove(); M = null; document.body.style.overflow = ''; } }

  /* ---------- data ---------- */
  async function load(quiet) {
    const r = await API.call('satpamMasterList');
    if (r.success) D = { t: Date.now(), items: r.data.items, ringkas: r.data.ringkas, pos: r.data.pos || [] }; else if (r.code === 'AUTH') return logout(r.message);
    else if (!D && !quiet && root()) { root().innerHTML = `<div class="card"><p class="err">${esc(r.message)}</p></div>`; return; }
    if (D && root()) draw();
  }
  function terap(r) { const x = r && r.sesudah && r.sesudah[0]; if (!x || !x.success) return false; D = { t: Date.now(), items: x.data.items, ringkas: x.data.ringkas, pos: x.data.pos || [] }; draw(); return true; }

  /* ---------- daftar satpam ---------- */
  const jabChip = j => `<span class="sk ${esc(j)}">${esc(j)}</span>`;
  const ktaBadge = x => !x.masa_berlaku_kta ? '' : `<span class="kta ${x.kta}">${x.kta === 'kedaluwarsa' ? 'KTA KEDALUWARSA' : x.kta === 'segera' ? 'KTA SEGERA BERAKHIR' : 'KTA berlaku s.d. ' + esc(x.masa_berlaku_kta)}</span>`;
  const bar = L => `<div class="dm-lk" title="${L.kurang.length ? 'Belum diisi: ' + esc(L.kurang.join(', ')) : 'Data lengkap'}"><div class="dm-bar"><i class="${L.pct >= 90 ? 'g' : L.pct >= 60 ? 'w' : 'r'}" style="width:${L.pct}%"></i></div><small>${L.pct}%</small></div>`;
  function filtered() {
    const q = F.q.trim().toLowerCase();
    return D.items.filter(x => (F.akun === 'semua' || (F.akun === 'aktif') === x.aktif) && (!F.jab || x.jabatan === F.jab) && (!F.pos || (F.pos === '-' ? !x.pos : x.pos === F.pos))
      && (!q || [x.nama, x.id, x.nik, x.no_kta, x.pos, x.regu, x.no_hp].join(' ').toLowerCase().indexOf(q) >= 0));
  }
  function view() { const all = filtered(), total = all.length, pages = Math.max(1, Math.ceil(total / F.per)); if (F.hal > pages) F.hal = pages; if (F.hal < 1) F.hal = 1; const a = (F.hal - 1) * F.per; return { total: total, pages: pages, a: a, list: all.slice(a, a + F.per) }; }
  const infoTxt = v => v.total ? 'Menampilkan ' + (v.a + 1) + '–' + (v.a + v.list.length) + ' dari ' + v.total + ' satpam' + (v.total !== D.items.length ? ' (terfilter dari ' + D.items.length + ')' : '') : '0 satpam';
  function rowsHTML(v) {
    if (!v.list.length) return '<tr><td colspan="7"><div class="sj-empty" style="padding:24px"><b>Tidak ada satpam</b><span>Ubah kata kunci atau filter.</span></div></td></tr>';
    return v.list.map(x => `<tr class="${x.aktif ? '' : 'off'}"><td class="nm"><div class="dm-p"><span class="av sm">${esc(initials(x.nama))}</span><div><b>${esc(x.nama)}</b><small class="mono">${esc(x.id)}${x.nik ? ' • ' + esc(x.nik) : ''}</small></div></div></td>
      <td>${jabChip(x.jabatan)}<b class="dm-j" style="margin-top:4px">${esc(x.pos || 'Belum ditempatkan')}</b><small>${esc(x.regu || '')}</small></td>
      <td><b class="dm-j">${esc(x.sertifikat_gada || '—')}</b><small class="mono">${esc(x.no_kta || '')}</small>${ktaBadge(x)}</td>
      <td><span class="mono">${esc(x.no_hp || '—')}</span><small>${x.kontak_darurat_hp ? 'Darurat: ' + esc(x.kontak_darurat_hp) : ''}</small></td>
      <td><span class="stb ${x.aktif ? 'H' : 'N'}">${x.aktif ? 'AKTIF' : 'NONAKTIF'}</span>${x.wajib ? '<small>Wajib ganti password</small>' : ''}</td><td>${bar(x.lengkap)}</td>
      <td class="dm-ac"><button class="ghost sm" data-ds="edit" data-id="${esc(x.id)}">Edit</button><button class="ghost sm" data-ds="reset" data-id="${esc(x.id)}">Reset PW</button><button class="ghost sm" data-ds="aktif" data-id="${esc(x.id)}">${x.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button></td></tr>`).join('');
  }
  function pagerHTML(v) {
    const cur = F.hal, n = v.pages, nums = []; let btns = '', prev = 0;
    for (let i = 1; i <= n; i++) if (i === 1 || i === n || Math.abs(i - cur) <= 1) nums.push(i);
    nums.forEach(i => { if (prev && i - prev > 1) btns += '<span class="dm-el" aria-hidden="true">…</span>'; btns += `<button class="dm-pn${i === cur ? ' on' : ''}" data-ds="hal" data-h="${i}"${i === cur ? ' aria-current="page"' : ''} aria-label="Halaman ${i}">${i}</button>`; prev = i; });
    const nb = (h, t, dis, lab) => `<button class="dm-pn" data-ds="hal" data-h="${h}"${dis ? ' disabled' : ''} aria-label="${lab}">${t}</button>`;
    return `<div class="dm-per"><label for="ds-per">Tampilkan</label><select id="ds-per" aria-label="Baris per halaman">${PERS.map(p => `<option value="${p}"${F.per === p ? ' selected' : ''}>${p}</option>`).join('')}</select><span>per halaman</span></div>
      <div class="dm-nav" role="navigation" aria-label="Halaman daftar satpam">${nb('first', '«', cur <= 1, 'Halaman pertama')}${nb('prev', '‹', cur <= 1, 'Sebelumnya')}<span class="dm-nums">${btns}</span><span class="dm-pi">Hal. ${cur} / ${n}</span>${nb('next', '›', cur >= n, 'Berikutnya')}${nb('last', '»', cur >= n, 'Terakhir')}</div>`;
  }
  function segarkan() { if (!D) return; const v = view(), b = $('#ds-body'), c = $('#ds-count'), p = $('#ds-pager'); if (b) b.innerHTML = rowsHTML(v); if (c) c.textContent = infoTxt(v); if (p) p.innerHTML = pagerHTML(v); }
  function pindah(h) { const n = view().pages; F.hal = h === 'first' ? 1 : h === 'last' ? n : h === 'prev' ? F.hal - 1 : h === 'next' ? F.hal + 1 : Number(h) || 1; segarkan(); const t = $('#ds-tbl'); if (t) { t.scrollTop = 0; if (t.scrollIntoView) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }

  function daftarHTML() {
    const r = D.ringkas, v = view(), tile = (l, x, c) => `<div class="dm-tile ${c || ''}"><small>${l}</small><b>${x}</b></div>`, opt = (val, l, cur) => `<option value="${esc(val)}"${cur === val ? ' selected' : ''}>${esc(l)}</option>`;
    return `<div class="dm-tiles">${tile('Satpam Aktif', r.aktif)}${tile('Danru', r.danru)}${tile('Belum Ditempatkan', r.tanpaPos, r.tanpaPos ? 'w' : 'g')}${tile('KTA Segera Berakhir / Kedaluwarsa', r.ktaSegera, r.ktaSegera ? 'r' : 'g')}${tile('Nonaktif', r.nonaktif)}${tile('Kelengkapan Data', r.rata + '%', r.rata >= 90 ? 'g' : r.rata >= 60 ? 'w' : 'r')}</div>
      <div class="card dm-bar2"><input id="ds-q" type="search" placeholder="Cari nama, NIK, No. KTA, pos, regu…" value="${esc(F.q)}" aria-label="Cari satpam">
      <select id="ds-jab" aria-label="Jabatan">${opt('', 'Semua jabatan', F.jab)}${JAB.map(j => opt(j, j, F.jab)).join('')}</select>
      <select id="ds-pos" aria-label="Pos jaga">${opt('', 'Semua pos', F.pos)}${opt('-', 'Belum ditempatkan', F.pos)}${D.pos.map(p => opt(p.nama, p.nama, F.pos)).join('')}</select>
      <select id="ds-ak" aria-label="Status akun">${opt('aktif', 'Akun aktif', F.akun)}${opt('nonaktif', 'Akun nonaktif', F.akun)}${opt('semua', 'Semua akun', F.akun)}</select><span class="dm-cnt" id="ds-count">${infoTxt(v)}</span></div>
      <div class="card gridwrap dm-card" id="ds-tbl"><table class="grid dt dm-t"><thead><tr><th class="nm">SATPAM</th><th>JABATAN &amp; PENEMPATAN</th><th>SERTIFIKASI</th><th>KONTAK</th><th>AKUN</th><th>KELENGKAPAN</th><th>AKSI</th></tr></thead><tbody id="ds-body">${rowsHTML(v)}</tbody></table></div>
      <div class="card dm-pager" id="ds-pager">${pagerHTML(v)}</div>`;
  }
  function posHTML() {
    const tanpa = D.items.filter(x => x.aktif && !x.pos);
    const kartu = D.pos.map(p => `<div class="card sk-ar"><div class="sk-ah"><b>${esc(p.nama)}</b><span class="sk-chip ${p.jumlah ? '' : 'pegawai'}">${p.jumlah} satpam</span></div><small>${esc(p.keterangan || '—')} • radius ${p.radius_m} m</small>
      <div class="ds-mem">${p.anggota.length ? p.anggota.map(m => `<button class="ds-m ${esc(m.jabatan)}" data-ds="edit" data-id="${esc(m.id)}" title="Ubah data ${esc(m.nama)}">${esc(m.nama)} <i>${esc(m.jabatan)}</i></button>`).join('') : '<span class="muted" style="font-size:12.5px">Belum ada satpam ditempatkan.</span>'}</div>
      <div class="sk-ac"><button class="ghost sm" data-ds="gps">Atur Titik GPS</button><button class="ghost sm" data-ds="filterpos" data-n="${esc(p.nama)}">Lihat di Daftar</button></div></div>`).join('');
    return `<div class="card sk-c sk-note"><b>Pos jaga</b><span>Pos adalah titik GPS tempat satpam boleh absen. Menambah atau mengubah titik (nama, koordinat, radius) dilakukan di <b>Pengaturan Sekolah → Lingkungan &amp; Geofence</b>. Penempatan satpam ke pos diatur di tab Daftar Satpam (Edit).</span></div>
      ${tanpa.length ? `<div class="card sk-c ds-warn"><b>${tanpa.length} satpam aktif belum ditempatkan di pos</b><div class="ds-mem">${tanpa.map(m => `<button class="ds-m" data-ds="edit" data-id="${esc(m.id)}">${esc(m.nama)} <i>Tempatkan</i></button>`).join('')}</div></div>` : ''}
      <div class="dm-tiles" style="margin-top:14px"></div><div class="sk-grid ds-pos">${kartu || '<div class="card sj-empty"><b>Belum ada pos jaga</b><span>Tambahkan titik di Pengaturan Sekolah.</span></div>'}</div>`;
  }
  function draw() {
    const el = root(); if (!el) return;
    const head = `<div class="dm-head"><div><h2 class="sj-title" style="margin-bottom:2px">Data Satpam &amp; Pos</h2><p class="muted" style="margin:0">Data master satpam, penempatan pos jaga, dan sertifikasi.</p></div>
      <div class="dm-actb"><button class="a-btn dm-pri" data-ds="tambah">+ Tambah Satpam</button><button class="ghost" data-ds="impor">Import Excel</button><button class="ghost" data-ds="ekspor">Unduh Excel</button><button class="ghost" data-ds="templat">Template</button><input type="file" id="ds-file" accept=".xlsx,.xls,.csv" hidden></div></div>`;
    if (!D) { el.innerHTML = head + '<div class="card skel" style="height:90px;margin-bottom:12px"></div><div class="card skel" style="height:260px"></div>'; return; }
    const tb = `<div class="sj-tabs sk-tabs" role="tablist"><button role="tab" data-ds="tab" data-t="daftar" class="${tab === 'daftar' ? 'on' : ''}" aria-selected="${tab === 'daftar'}">Daftar Satpam (${D.items.length})</button><button role="tab" data-ds="tab" data-t="pos" class="${tab === 'pos' ? 'on' : ''}" aria-selected="${tab === 'pos'}">Pos Jaga (${D.pos.length})</button></div>`;
    el.innerHTML = head + tb + `<div class="sj-body">${tab === 'daftar' ? daftarHTML() : posHTML()}</div>`;
  }

  /* ---------- formulir ---------- */
  function formHTML(p) {
    const e = !!p, v = k => esc(p && p[k] != null ? p[k] : '');
    const inp = (k, lab, o) => { o = o || {}; return `<div class="dm-f${o.full ? ' full' : ''}"><label for="f-${k}">${lab}${o.req ? ' <b>*</b>' : ''}</label><input id="f-${k}" name="${k}" type="${o.type || 'text'}" value="${o.val != null ? o.val : v(k)}"${o.ph ? ` placeholder="${o.ph}"` : ''}${o.max ? ` maxlength="${o.max}"` : ''}${o.ro ? ' readonly' : ''}${o.im ? ` inputmode="${o.im}"` : ''} autocomplete="off"></div>`; };
    const sel = (k, lab, opts, cur) => `<div class="dm-f"><label for="f-${k}">${lab}</label><select id="f-${k}" name="${k}"><option value="">— pilih —</option>${opts.map(x => { const a = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(a[0])}"${(cur != null ? cur : (p && p[k])) === a[0] ? ' selected' : ''}>${esc(a[1])}</option>`; }).join('')}</select></div>`;
    return `<div class="sh-head" style="background:linear-gradient(135deg,#0B3A8F,#1E40AF)"><div><small>${e ? esc(p.id) : 'Satpam baru'}</small><h3 id="sh-t">${e ? 'Ubah Data Satpam' : 'Tambah Satpam'}</h3></div></div>
      <form id="ds-f" class="dm-form" novalidate><h4>Akun Presensi</h4><div class="dm-g">${inp('id', 'ID Akun (untuk login)', { ro: e, ph: 'Kosongkan = otomatis (STP-xx)', max: 20 })}
        <div class="dm-f"><label for="f-aktif">Status Akun</label><select id="f-aktif" name="aktif"><option value="Aktif"${!p || p.aktif ? ' selected' : ''}>Aktif</option><option value="Nonaktif"${p && !p.aktif ? ' selected' : ''}>Nonaktif (tidak bisa login)</option></select></div>${e ? '' : inp('password', 'Password Awal', { ph: 'Kosongkan = satpam123', val: '' })}</div>
      <h4>Identitas</h4><div class="dm-g">${inp('nama', 'Nama Lengkap', { req: 1, max: 100, full: 1 })}${inp('nik', 'NIK (16 digit)', { max: 16, im: 'numeric' })}${sel('jenis_kelamin', 'Jenis Kelamin', [['L', 'Laki-laki'], ['P', 'Perempuan']])}${inp('tempat_lahir', 'Tempat Lahir', { max: 60 })}${inp('tanggal_lahir', 'Tanggal Lahir', { type: 'date' })}${sel('agama', 'Agama', AG)}</div>
      <h4>Penugasan</h4><div class="dm-g">${sel('jabatan', 'Jabatan', JAB, p ? p.jabatan : 'Anggota')}${sel('pos', 'Pos Jaga', D.pos.map(x => x.nama))}${inp('regu', 'Regu', { max: 20, ph: 'mis. Regu A' })}${sel('status_kerja', 'Status Kerja', KERJA)}${inp('tmt', 'TMT (Tanggal Mulai Tugas)', { type: 'date' })}</div>
      <h4>Sertifikasi</h4><div class="dm-g">${sel('sertifikat_gada', 'Sertifikat Gada', GADA)}${inp('no_kta', 'No. KTA', { max: 30 })}${inp('masa_berlaku_kta', 'Masa Berlaku KTA', { type: 'date' })}</div>
      <h4>Kontak</h4><div class="dm-g">${inp('no_hp', 'No. HP', { im: 'tel', ph: '081234567890', max: 20 })}${inp('email', 'Email', { type: 'email', max: 100 })}<div class="dm-f full"><label for="f-alamat">Alamat</label><textarea id="f-alamat" name="alamat" rows="2" maxlength="255">${v('alamat')}</textarea></div>
        ${inp('kontak_darurat_nama', 'Nama Kontak Darurat', { max: 100 })}${inp('kontak_darurat_hp', 'HP Kontak Darurat', { im: 'tel', max: 20 })}<div class="dm-f full"><label for="f-catatan">Catatan</label><textarea id="f-catatan" name="catatan" rows="2" maxlength="300">${v('catatan')}</textarea></div></div>
      <p class="err" id="ds-err" role="alert"></p><div class="dm-foot"><button type="button" class="ghost" data-x>Batal</button><button type="submit" class="btn-primary" id="ds-save">${e ? 'SIMPAN PERUBAHAN' : 'TAMBAH SATPAM'}</button></div></form>`;
  }
  function bukaForm(p) {
    const m = modal(formHTML(p)), f = m.querySelector('#ds-f'), err = m.querySelector('#ds-err');
    f.addEventListener('submit', async ev => {
      ev.preventDefault(); if (busy) return; err.textContent = ''; const d = {};
      [...f.elements].forEach(x => { if (x.name) d[x.name] = x.value; }); d.aktif = d.aktif !== 'Nonaktif'; if (p) d.id = p.id; else { if (!d.id) delete d.id; if (!d.password) delete d.password; }
      if (String(d.nama || '').trim().length < 3) return err.textContent = 'Nama lengkap wajib diisi (min. 3 karakter).';
      busy = true; const b = m.querySelector('#ds-save'); b.disabled = true; b.textContent = 'Menyimpan…'; const r = await API.call('satpamMasterSimpan', d, SESUDAH); busy = false;
      if (!r.success) { if (r.code === 'AUTH') return logout(r.message); b.disabled = false; b.textContent = p ? 'SIMPAN PERUBAHAN' : 'TAMBAH SATPAM'; return err.textContent = r.message || 'Gagal menyimpan.'; }
      closeM(); toast(p ? 'Data satpam diperbarui.' : 'Satpam ditambahkan.', 'ok'); if (!terap(r)) await load(); sync(); if (r.data.baru) kredensial([{ id: r.data.id, password: r.data.password }]);
    });
  }
  function kredensial(list) {
    modal(`<div class="sh-body"><h3 id="sh-t">Akun Satpam Dibuat</h3><p class="muted">Berikan ID dan password awal ini kepada satpam. <b>Password hanya tampil sekali</b> dan wajib diganti saat login pertama.</p>
      <table class="grid dt" style="width:100%"><thead><tr><th>ID LOGIN</th><th>PASSWORD AWAL</th></tr></thead><tbody>${list.map(x => `<tr><td class="mono">${esc(x.id)}</td><td class="mono">${esc(x.password)}</td></tr>`).join('')}</tbody></table>
      <button class="btn-primary" data-x style="margin-top:14px">Selesai</button><button class="ghost wide" id="ds-salin">Salin ke Papan Klip</button></div>`);
    const s = $('#ds-salin'); if (s) s.onclick = () => { try { navigator.clipboard.writeText(list.map(x => x.id + '\t' + x.password).join('\n')); toast('Disalin.', 'ok'); } catch (e) { toast('Gagal menyalin.', 'err'); } };
  }
  async function aksi(a, id, b) {
    const x = D && D.items.find(y => y.id === id);
    if (a === 'edit' && x) return bukaForm(x);
    if (a === 'reset') { const pw = prompt('Password sementara untuk ' + id + ' (minimal 6 karakter):', 'satpam123'); if (pw === null) return; if (pw.length < 6) return toast('Password minimal 6 karakter.', 'err');
      const r = await API.call('resetPassword', { id, password: pw }); if (r.success) { toast('Password direset. Satpam wajib menggantinya saat login.', 'ok'); load(true); } else if (r.code === 'AUTH') logout(r.message); else toast(r.message, 'err'); }
    if (a === 'aktif' && x) { if (!confirm((x.aktif ? 'Nonaktifkan akun ' : 'Aktifkan kembali akun ') + x.nama + '?' + (x.aktif ? '\nSatpam tidak bisa login, riwayat absen tetap tersimpan.' : ''))) return;
      const r = await API.call('satpamMasterAktif', { id, aktif: !x.aktif }, SESUDAH); if (r.success) { toast(x.aktif ? 'Akun dinonaktifkan.' : 'Akun diaktifkan.', 'ok'); if (!terap(r)) await load(); sync(); } else if (r.code === 'AUTH') logout(r.message); else toast(r.message, 'err'); }
  }

  /* ---------- Excel ---------- */
  const cap = (k, v) => k === 'aktif' ? (v ? 'Aktif' : 'Nonaktif') : (v == null ? '' : String(v));
  const lebar = KOL.map(k => ({ wch: Math.max(12, Math.min(30, k[1].length + 4)) }));
  function simpanXlsx(X, nama, sheets) { const wb = X.utils.book_new(); sheets.forEach(s => { const w = X.utils.aoa_to_sheet(s[1]); if (s[2]) w['!cols'] = s[2]; X.utils.book_append_sheet(wb, w, s[0]); }); X.writeFile(wb, nama); }
  async function ekspor(kosong) {
    if (!kosong && !D) return toast('Data belum siap, coba sebentar lagi.', 'err'); let X; try { X = await JD.lib(); } catch (e) { return toast(e.message, 'err'); }
    const rows = kosong ? [['STP-09', 'Agus Setiawan', '3174010101900099', 'L', 'Tangerang', '1990-01-01', 'Islam', 'Outsourcing', 'Anggota', 'Regu A', D && D.pos[0] ? D.pos[0].nama : 'Posko Utama SMKN 3', 'Gada Pratama', 'KTA-2026-099', '2027-12-31', '2024-01-15', '081234567890', 'agus@contoh.id', 'Jl. Contoh No. 1', 'Siti (istri)', '081200001111', '', 'Aktif']] : D.items.map(x => KOL.map(k => cap(k[0], x[k[0]])));
    const petunjuk = [['PETUNJUK PENGISIAN DATA SATPAM'], [''], ['1. Satu baris = satu satpam. Jangan mengubah/menghapus baris judul pada sheet "Satpam".'], ['2. Kolom wajib: Nama Lengkap. ID Akun kosong = akun BARU (ID otomatis STP-xx, password awal satpam123).'], ['3. ID Akun terisi dan sudah ada = data satpam itu DIPERBARUI. Sel kosong = data lama dipertahankan.'],
      ['4. NIK 16 digit: format sel WAJIB Teks (Text) agar angka tidak berubah.'], ['5. Jabatan: ' + JAB.join(', ') + '. Sertifikat Gada: ' + GADA.join(', ') + '. Status Kerja: ' + KERJA.join(', ') + '.'], ['6. Pos Jaga harus sama persis dengan nama pos di Pengaturan Sekolah. Tanggal: TTTT-BB-HH. Status Akun: Aktif/Nonaktif.'], ['7. Maksimal 200 baris per impor. Ada pratinjau dan daftar kesalahan sebelum data disimpan.']];
    simpanXlsx(X, kosong ? 'Template-Data-Satpam.xlsx' : 'Data-Satpam-' + new Date().toLocaleDateString('sv-SE', WIB) + '.xlsx', [['Satpam', [KOL.map(k => k[1])].concat(rows), lebar], ['Petunjuk', petunjuk, [{ wch: 110 }]]]); toast('File Excel diunduh.', 'ok');
  }
  function tgl(X, v) { if (v instanceof Date) return v.getFullYear() + '-' + String(v.getMonth() + 1).padStart(2, '0') + '-' + String(v.getDate()).padStart(2, '0'); if (typeof v === 'number' && v > 1000) { const d = X.SSF.parse_date_code(v); return d ? d.y + '-' + String(d.m).padStart(2, '0') + '-' + String(d.d).padStart(2, '0') : ''; } const s = String(v).trim(), m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(s); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : s; }
  function cel(X, k, v, o) {
    if (v === '' || v == null) return '';
    if (k === 'nik') { if (typeof v === 'number') { if (Math.abs(v) >= 1e15) { o._err = (o._err ? o._err + '; ' : '') + 'NIK berupa angka (digit terakhir bisa berubah). Ubah format sel menjadi Teks lalu isi ulang.'; return ''; } return String(v); } return String(v).trim(); }
    if (k === 'tanggal_lahir' || k === 'tmt' || k === 'masa_berlaku_kta') return tgl(X, v); return String(v).trim();
  }
  async function impor(file) {
    if (!file) return; let X; try { X = await JD.lib(); } catch (e) { return toast(e.message, 'err'); }
    try {
      const wb = X.read(new Uint8Array(await bacaBuf(file)), { type: 'array' }), ws = wb.Sheets['Satpam'] || wb.Sheets[wb.SheetNames[0]];
      const A = X.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true }), hi = A.findIndex(r => r.some(c => HM[nz(c)] === 'nama'));
      if (hi < 0) throw new Error('Baris judul tidak ditemukan (harus ada kolom "Nama Lengkap"). Pakai file hasil Unduh Excel atau Template.');
      const cols = {}; A[hi].forEach((c, i) => { const k = HM[nz(c)]; if (k && cols[k] === undefined) cols[k] = i; });
      const rows = []; for (let i = hi + 1; i < A.length; i++) { const r = A[i]; if (r.every(c => String(c).trim() === '')) continue; const o = { _baris: i + 1 }; Object.keys(cols).forEach(k => { o[k] = cel(X, k, r[cols[k]], o); }); rows.push(o); }
      if (!rows.length) throw new Error('Tidak ada baris data pada file.'); if (rows.length > 200) throw new Error('Maksimal 200 baris per impor (file berisi ' + rows.length + ').');
      const r = await API.call('satpamMasterImport', { rows: rows, dry: true }); if (!r.success) { if (r.code === 'AUTH') return logout(r.message); throw new Error(r.message); }
      PV = { rows: rows, nama: file.name, res: r.data }; pratinjau();
    } catch (e) { PV = null; toast(e.message || 'Gagal membaca file.', 'err'); }
  }
  function pratinjau() {
    const r = PV.res, ok = r.baru + r.ubah, g = r.gagal;
    modal(`<div class="sh-body"><h3 id="sh-t">Pratinjau Import Data Satpam</h3><dl class="sh-rows"><div><dt>File</dt><dd>${esc(PV.nama)}</dd></div><div><dt>Baris terbaca</dt><dd>${PV.rows.length}</dd></div><div><dt>Satpam baru</dt><dd>${r.baru}</dd></div><div><dt>Diperbarui</dt><dd>${r.ubah}</dd></div><div><dt>Bermasalah (dilewati)</dt><dd>${g.length}</dd></div></dl>
      ${g.length ? `<p class="err" style="min-height:0;margin:8px 0 4px">Perlu diperbaiki (${g.length}):</p><ul class="imp-err">${g.slice(0, 12).map(x => `<li>Baris ${x.baris}${x.id ? ' (' + esc(x.id) + ')' : ''}: ${esc(x.pesan)}</li>`).join('')}${g.length > 12 ? `<li>…dan ${g.length - 12} lainnya</li>` : ''}</ul>` : ''}
      <p class="muted" style="font-size:12px;margin:8px 0 0">Sel kosong mempertahankan data lama. Satpam baru mendapat password awal <b>satpam123</b> (wajib diganti).</p>
      <button class="btn-primary" id="ds-apply" ${ok ? '' : 'disabled'}>${ok ? 'Terapkan ' + ok + ' Data' : 'Tidak ada data yang bisa diterapkan'}</button><button class="ghost wide" data-x>Batal</button></div>`);
    const b = $('#ds-apply'); if (b && ok) b.onclick = async () => {
      b.disabled = true; b.textContent = 'Menyimpan…'; const r2 = await API.call('satpamMasterImport', { rows: PV.rows, dry: false }, SESUDAH);
      if (!r2.success) { if (r2.code === 'AUTH') return logout(r2.message); b.disabled = false; b.textContent = 'Terapkan ' + ok + ' Data'; return toast(r2.message, 'err'); }
      closeM(); toast(r2.data.baru + ' satpam baru, ' + r2.data.ubah + ' diperbarui.', 'ok'); PV = null; if (!terap(r2)) await load(); sync(); if (r2.data.dibuat.length) kredensial(r2.data.dibuat);
    };
  }

  /* ---------- siklus hidup ---------- */
  function init() {
    const el = root(); if (!el) return;
    el.addEventListener('click', e => { const b = e.target.closest('[data-ds]'); if (!b) return; const a = b.dataset.ds;
      if (a === 'tab') { tab = b.dataset.t; return draw(); } if (a === 'hal') return pindah(b.dataset.h); if (a === 'tambah') return bukaForm(null);
      if (a === 'impor') { const f = $('#ds-file'); return f && f.click(); } if (a === 'ekspor') return ekspor(false); if (a === 'templat') return ekspor(true);
      if (a === 'gps') { if (typeof SK !== 'undefined') SK.setTab('ling'); return go('sekolah'); } if (a === 'filterpos') { F.pos = b.dataset.n; F.hal = 1; F.akun = 'aktif'; tab = 'daftar'; return draw(); } aksi(a, b.dataset.id, b); });
    el.addEventListener('input', e => { if (e.target.id === 'ds-q') { F.q = e.target.value; F.hal = 1; segarkan(); } });
    el.addEventListener('change', e => { const t = e.target;
      if (t.id === 'ds-jab') F.jab = t.value; else if (t.id === 'ds-pos') F.pos = t.value; else if (t.id === 'ds-ak') F.akun = t.value; else if (t.id === 'ds-per') { F.per = PERS.indexOf(Number(t.value)) >= 0 ? Number(t.value) : 10; try { localStorage.setItem('ps_ds_per', String(F.per)); } catch (x) {} }
      else if (t.id === 'ds-file') { const f = t.files[0]; t.value = ''; return impor(f); } else return;
      F.hal = 1; segarkan(); });
    if (typeof role !== 'undefined' && role === 'pengelola') load(true);
  }
  function open() { draw(); if (!D || Date.now() - D.t > 30000) load(); }
  function reset() { D = null; F = { q:'', jab:'', pos:'', akun:'aktif', hal:1, per:perAwal() }; tab = 'daftar'; PV = null; closeM(); busy = false; }
  return { init, open, reset };
})();
