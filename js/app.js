const $ = s => document.querySelector(s);
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const roleName = r => r === 'pengelola' ? 'Pengelola Sekolah' : r === 'pegawai' ? 'Pegawai' : 'Satpam';
const NAV = {
  pegawai:[['beranda','Beranda'],['izin','Izin'],['riwayat','Riwayat'],['profil','Profil']],
  satpam:[['beranda','Beranda'],['jadwal','Jadwal'],['laporan','Laporan'],['pengajuan','Pengajuan'],['profil','Profil']],
  pengelola: ADM.flat()
};
const ROADMAP = { dashboard:'Langkah 5', jadwal:'Langkah 3', absensi:'Langkah 5', pengajuan:'Langkah 4', laporan:'Langkah 4', rekap:'Langkah 6', satpam:'Langkah 5', sekolah:'Langkah 6' };
let built = false, role = '', ST = null, curKey = null, lastRef = 0;
const WIB = { timeZone:'Asia/Jakarta' };

function toast(m, t){ const el = $('#toast'); el.textContent = m; el.className = 'toast show ' + (t||''); clearTimeout(toast.t); toast.t = setTimeout(() => el.className = 'toast', 3200); }
function show(id){ ['view-login','view-pw','view-app'].forEach(v => $('#'+v).hidden = v !== id); }
const hhmm = ts => new Date(ts).toLocaleTimeString('id-ID', { ...WIB, hour:'2-digit', minute:'2-digit', hour12:false }).replace('.', ':');
const hms = ms => { ms = Math.max(0, Math.floor(ms/1000)); const p = n => String(n).padStart(2,'0'); return p(Math.floor(ms/3600)) + ':' + p(Math.floor(ms%3600/60)) + ':' + p(ms%60); };
const initials = n => String(n||'?').replace(/^(Bpk\.|Ibu)\s*/i,'').split(/\s+/).slice(0,2).map(w => w[0]).join('').toUpperCase();

/* ---------- Form ganti password (dipakai di layar wajib & halaman Profil) ---------- */
const pwForm = p => `<form id="${p}-form" novalidate>
  <label for="${p}-old">Password lama</label><input id="${p}-old" type="password" autocomplete="current-password">
  <label for="${p}-new">Password baru (minimal 6 karakter)</label><input id="${p}-new" type="password" autocomplete="new-password">
  <label for="${p}-cf">Konfirmasi password baru</label><input id="${p}-cf" type="password" autocomplete="new-password">
  <p class="err" id="${p}-err" role="alert"></p><button class="btn-primary" id="${p}-btn" type="submit">SIMPAN PASSWORD</button></form>`;
function bindPw(p, done){
  const f = $('#'+p+'-form'); if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault();
    const o = $('#'+p+'-old').value, n = $('#'+p+'-new').value, c = $('#'+p+'-cf').value, er = $('#'+p+'-err'), b = $('#'+p+'-btn');
    er.textContent = '';
    if (!o || !n || !c) return er.textContent = 'Semua kolom wajib diisi.';
    if (n.length < 6) return er.textContent = 'Password baru minimal 6 karakter.';
    if (n === o) return er.textContent = 'Password baru tidak boleh sama dengan password lama.';
    if (n !== c) return er.textContent = 'Konfirmasi password tidak cocok.';
    b.disabled = true; b.textContent = 'Menyimpan…';
    const r = await API.call('gantiPassword', { lama:o, baru:n });
    b.disabled = false; b.textContent = 'SIMPAN PASSWORD';
    if (!r.success) { if (r.code === 'AUTH') return logout(r.message); return er.textContent = r.message; }
    f.reset(); const s = Store.get(); if (s) { s.user.wajib_ganti_password = false; Store.set(s); }
    toast('Password berhasil diganti.', 'ok'); done && done();
  };
}

/* ---------- Halaman ---------- */
function berandaHTML(u){ return `<div class="greet"><div class="av">${esc(initials(u.nama))}</div><div><h2 id="gr"></h2><p class="muted" id="tg"></p></div></div>
  <div id="hero"></div>
  <h3 class="sec">Statistik Bulan Berjalan</h3><div class="pg-sum" id="st-sum"></div>
  <h3 class="sec">Akses Cepat</h3>
  <div class="quick"><a class="card q" data-go="laporan"><b>Buat Laporan Tugas</b></a><a class="card q" data-go="pengajuan"><b>Ajukan Izin / Sakit</b></a><a class="card q" data-go="jadwal"><b>Cek Jadwal Shift</b></a></div>`; }
function profilHTML(u){ return `<div class="card prof"><div class="av big">${esc(initials(u.nama))}</div><div><h2>${esc(u.nama)}</h2>
  <p class="muted">ID <span class="mono">${esc(u.id)}</span> • ${roleName(u.role)}${u.lingkungan ? ' • ' + esc(u.lingkungan) : ''}</p></div></div>
  <div class="card" style="margin-top:16px"><h3 class="sec" style="margin-top:0">Ganti Password</h3>${pwForm('pf')}</div>
  <button class="ghost out" id="btn-out2">Keluar dari Akun</button>`; }

function build(u){
  role = u.role === 'pengelola' ? 'pengelola' : (u.role === 'pegawai' ? 'pegawai' : 'satpam');
  const list = NAV[role];
  if (role === 'pengelola') { $('#side').innerHTML = ADM.sideHTML(u); $('#bottom').innerHTML = ''; $('#atop').innerHTML = ADM.topHTML(u); $('#atop').hidden = false; }
  else { $('#side').innerHTML = list.map(n => `<a data-go="${n[0]}">${n[1]}</a>`).join(''); $('#bottom').innerHTML = list.slice(0, 5).map(n => `<a data-go="${n[0]}">${n[1]}</a>`).join(''); $('#atop').hidden = true; }
  $('#pages').innerHTML = list.map(n => {
    const body = n[0] === 'laporan' && role === 'satpam' ? '<div id="lp-root"></div>' : n[0] === 'absensi' ? '<div id="as-root"></div>' : n[0] === 'laporan' && role === 'pengelola' ? '<div id="lr-root"></div>' : n[0] === 'sekolah' ? '<div id="sk-root"></div>' : n[0] === 'satpam' ? '<div id="ds-root"></div>' : n[0] === 'datapegawai' ? '<div id="dm-root"></div>' : n[0] === 'dashboard' && role === 'pengelola' ? ADM.dashHTML(u) : n[0] === 'profil' ? profilHTML(u) : n[0] === 'jadwal' ? '<div id="jd-root"></div>' : (n[0] === 'beranda' ? (role === 'pegawai' ? PG.berandaHTML(u) : berandaHTML(u)) : n[0] === 'riwayat' ? '<div id="pg-riw"></div>' : n[0] === 'izin' ? '<div id="pg-izin"></div>' : n[0] === 'pegawai' ? '<div id="pg-adm"></div>'
      : `<div class="card"><h2>${n[1]}</h2><p class="muted">Halaman ini dibangun di <b>${ROADMAP[n[0]] || 'langkah berikutnya'}</b>.</p></div>`);
    return `<section class="page" id="p-${n[0]}">${body}</section>`; }).join('');
  $('#who').textContent = u.nama + ' • ' + roleName(role);
  document.body.dataset.role = role; built = true;
  bindPw('pf'); $('#btn-out2').onclick = () => logout();
  if (role !== 'pegawai') JD.init();
  PG.init();
  LP.init(); ASAT.init(); DM.init(); SK.init(); DS.init();
  if (role === 'pengelola') ADM.init();
  if (role === 'satpam') { try { ST = JSON.parse(localStorage.getItem('ps_status')); } catch(e){ ST = null; } curKey = null; tick(); }
}

/* ---------- Navigasi SPA (0 ms) ---------- */
function go(page){
  const list = NAV[role]; if (!list.some(n => n[0] === page)) page = list[0][0];
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'p-' + page));
  document.querySelectorAll('[data-go]').forEach(a => a.classList.toggle('active', a.dataset.go === page));
  if (location.hash !== '#' + page) history.replaceState(null, '', '#' + page);
  scrollTo(0, 0);
  if (page === 'beranda' && role === 'satpam') maybeRefresh();
  if (page === 'beranda' && role === 'pegawai') PG.open();
  if (page === 'riwayat') PG.openRiw();
  if (page === 'izin') PG.openIzin();
  if (page === 'pegawai') PG.openAdm();
  if (page === 'jadwal') JD.open();
  if (page === 'beranda' && role === 'satpam') LP.statLoad();
  if (page === 'laporan') { if (role === 'satpam') LP.open(); else ASAT.openLap(); }
  if (page === 'absensi') ASAT.openAbs();
  if (page === 'datapegawai') DM.open();
  if (page === 'sekolah') SK.open();
  if (page === 'satpam') DS.open();
  if (role === 'pengelola') ADM.onGo(page);
}
document.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (a) go(a.dataset.go); });
addEventListener('hashchange', () => built && go(location.hash.slice(1)));
document.addEventListener('visibilitychange', () => { if (!document.hidden && built && role === 'satpam') maybeRefresh(); });

/* ---------- Beranda: kartu shift berjam SERVER ---------- */
function stateOf(s, now, rec){
  if (rec && rec.pulang) return 'selesai';
  if (rec) return now < s.selesaiAt ? 'bertugas' : (now <= s.pulangTutupAt ? 'pulang' : 'lupa');
  if (now < s.bukaAt) return 'terkunci';
  if (now <= s.terlambatAt) return 'datang';
  if (now < s.selesaiAt) return 'terlambat';
  return 'alpa';
}
function maybeRefresh(){ if (Date.now() - lastRef > 30000) refresh(); }
async function refresh(){
  lastRef = Date.now(); const t0 = Date.now();
  const r = await API.call('status');
  if (r.success) { const d = r.data; ST = { off: d.serverNow - (t0 + Date.now()) / 2, shift: d.shift, rec: d.rec || null, geo: d.geo || null };
    try { localStorage.setItem('ps_status', JSON.stringify(ST)); } catch(e){} curKey = null; tick(); }
  else if (r.code === 'AUTH') logout(r.message);
}
function absenSatpam(jenis){
  const s = ST && ST.shift; if (!s) return;
  if (!ST.geo) return toast('Data lokasi pos jaga belum siap. Muat ulang aplikasi lalu coba lagi.', 'err');
  if (jenis === 'pulang' && Date.now() + ST.off < s.selesaiAt && !confirm('Pulang sebelum shift berakhir akan tercatat Pulang Cepat (PC). Lanjutkan?')) return;
  Kamera.buka({ judul: jenis === 'datang' ? 'Absen Datang' : 'Absen Pulang', geo: ST.geo, now: () => Date.now() + ST.off, kirim: d => API.call('absenSatpam', { jenis, tanggal: s.tanggal, ...d }) })
    .then(ok => { if (ok) { toast(jenis === 'datang' ? 'Absen datang berhasil.' : 'Absen pulang berhasil.', 'ok'); lastRef = 0; refresh(); LP.statLoad(true); JD.bust(); } });
}
function renderHero(now, key){
  const h = $('#hero'); if (!h) return; curKey = key; const s = ST && ST.shift, rec = ST && ST.rec;
  if (!ST) { h.innerHTML = '<div class="hero-card skel"></div>'; return; }
  if (!s) { h.innerHTML = `<div class="hero-card g0"><b>Tidak ada shift terjadwal</b><p>Anda libur atau jadwal belum diatur pengelola.</p><small>Jam Resmi Server</small><div class="mono big" id="clk"></div></div>`; return; }
  const mk = rec ? hhmm(rec.masuk) : '', pl = rec && rec.pulang ? hhmm(rec.pulang) : '';
  const T = {   // [judul, keterangan, label hitung mundur, aksi, label tombol]
    terkunci:['Absen datang masih terkunci','Terbuka pukul ' + hhmm(s.bukaAt) + ' WIB','Terbuka dalam',null,'ABSEN DATANG TERKUNCI'],
    datang:['Jendela Absen Datang Terbuka','Tepat waktu sampai ' + hhmm(s.terlambatAt) + ' WIB','Batas tepat waktu','datang','ABSEN DATANG SEKARANG'],
    terlambat:['Jendela Datang Terbuka','Absen sekarang akan tercatat Terlambat (T)','Shift berakhir','datang','ABSEN DATANG SEKARANG'],
    alpa:['Absen datang sudah ditutup','Shift berakhir tanpa absen — tercatat Alpa (A)',null,null,null],
    bertugas:['Sedang bertugas','Masuk ' + mk + ' WIB • buat laporan dari menu Laporan','Shift berakhir','pulang','ABSEN PULANG (SEBELUM SELESAI = PC)'],
    pulang:['Jendela Absen Pulang Terbuka','Masuk ' + mk + ' • ditutup pukul ' + hhmm(s.pulangTutupAt) + ' WIB','Ditutup dalam','pulang','ABSEN PULANG SEKARANG'],
    lupa:['Jendela pulang sudah ditutup','Tidak absen pulang — tercatat Pulang Cepat (PC)',null,null,null],
    selesai:['Presensi shift selesai','Masuk ' + mk + ' • Pulang ' + pl + ' WIB',null,null,null]
  }[key];
  const hariIni = new Date(now).toLocaleDateString('sv-SE', WIB);
  const tgl = s.tanggal === hariIni ? '' : (s.tanggal > hariIni ? ' • Besok' : ' • Kemarin');
  const cd = T[2] ? `<div class="cdw"><small>${T[2]}</small><span class="mono" id="cd"></span></div>` : '';
  h.innerHTML = `<div class="hero-card g${s.kode}"><span class="chip">${esc(s.nama)} (${s.jam} WIB)${tgl}</span>
    <small>Jam Resmi Server</small><div class="mono big" id="clk"></div>
    <div class="win"><div><b>${T[0]}</b><small>${T[1]}</small></div>${cd}</div>${rec ? `<div class="pg-st">${statusBadge(rec.status)}</div>` : ''}</div>` +
    (T[4] ? `<button class="btn-act${T[3] ? ' on' : ''}" id="btn-absen" ${T[3] ? '' : 'disabled'}>${T[4]}</button>` : '');
  const b = $('#btn-absen'); if (b && T[3]) b.onclick = () => absenSatpam(T[3]);
}
function tick(){
  if (!built || role !== 'satpam' || !$('#hero')) return;
  const now = Date.now() + (ST ? ST.off : 0), s = ST && ST.shift, rec = ST && ST.rec;
  if (s && now > s.pulangTutupAt) { if (Date.now() - lastRef > 5000) refresh(); }
  const key = !ST ? 'muat' : (s ? stateOf(s, now, rec) : 'libur');
  if (key !== curKey) renderHero(now, key);
  const c = $('#clk'); if (c) c.innerHTML = new Date(now).toLocaleTimeString('id-ID', { ...WIB, hour12:false }).replace(/\./g, ':') + ' <span class="wib">WIB</span>';
  const cd = $('#cd'); if (cd && s) { const t = { terkunci:s.bukaAt, datang:s.terlambatAt, terlambat:s.selesaiAt, bertugas:s.selesaiAt, pulang:s.pulangTutupAt }[key]; cd.textContent = t ? hms(t - now) : ''; }
  const hr = Number(new Date(now).toLocaleTimeString('en-GB', { ...WIB, hour:'2-digit', hour12:false }).slice(0, 2));
  const sapa = hr < 11 ? 'Pagi' : hr < 15 ? 'Siang' : hr < 18 ? 'Sore' : 'Malam', u = (Store.get() || {}).user || {};
  const g = $('#gr'); if (g) g.textContent = 'Selamat ' + sapa + ', ' + (u.nama || '');
  const tg = $('#tg'); if (tg) tg.textContent = new Date(now).toLocaleDateString('id-ID', { ...WIB, weekday:'long', day:'numeric', month:'long', year:'numeric' });
}
setInterval(() => { if (!document.hidden) tick(); }, 1000);

/* ---------- Sesi ---------- */
function enter(u){
  if (u.wajib_ganti_password) { $('#fw-box').innerHTML = '<p class="muted">Anda memakai password sementara. Buat password baru untuk melanjutkan.</p>' + pwForm('fw'); bindPw('fw', () => enter(Store.get().user)); return show('view-pw'); }
  if (!built) build(u); show('view-app'); go(location.hash.slice(1));
}
function logout(msg){ Store.clear(); try { localStorage.removeItem('ps_status'); } catch(e){} built = false; ST = null; curKey = null; PG.reset(); ADM.reset(); SK.reset(); DS.reset(); LP.reset(); ASAT.reset(); DM.reset(); document.body.classList.remove('sb-open'); $('#pw').value = ''; show('view-login'); if (msg) toast(msg, 'err'); }
$('#btn-out').onclick = () => logout();
async function validateInBackground(){
  const r = await API.call('me');
  if (r.success) { const s = Store.get(); if (s) { s.user = r.data; Store.set(s); } if (built) $('#who').textContent = r.data.nama + ' • ' + roleName(role); }
  else if (r.code === 'AUTH') logout(r.message);
}

/* ---------- Login ---------- */
function setErr(m){ $('#err').textContent = m || ''; }
$('#btn-eye').onclick = () => { const p = $('#pw'), h = p.type === 'password'; p.type = h ? 'text' : 'password'; $('#btn-eye').textContent = h ? 'Sembunyi' : 'Lihat'; };
$('#form-login').addEventListener('submit', async e => {
  e.preventDefault(); setErr();
  const id = $('#id').value.trim(), pw = $('#pw').value;
  if (!id || !pw) return setErr('ID dan password wajib diisi.');
  const b = $('#btn-login'); b.disabled = true; b.textContent = 'Memeriksa…';
  const r = await API.call('login', { id, password: pw });
  b.disabled = false; b.textContent = 'MASUK';
  if (!r.success) return setErr(r.message || 'Gagal masuk.');
  Store.set({ token: r.data.token, user: r.data.user }); built = false; enter(r.data.user);
});
setInterval(() => { const c = $('#clock'); if (c) c.textContent = new Date().toLocaleTimeString('id-ID', { ...WIB, hour12:false }).replace(/\./g, ':') + ' WIB'; }, 1000);

/* ---------- PWA ---------- */
let dp; const ios = /iphone|ipad/i.test(navigator.userAgent), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); dp = e; if (!standalone) $('#install').hidden = false; });
if (ios && !standalone) $('#install').hidden = false;
$('#btn-install').onclick = () => { if (dp) { dp.prompt(); dp = null; $('#install').hidden = true; } else toast('Di Safari: tombol Bagikan → Tambah ke Layar Utama'); };
$('#btn-x').onclick = () => $('#install').hidden = true;
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

/* ---------- Boot ---------- */
API.warm();
const s0 = Store.get();
if (s0 && s0.token && s0.user) { enter(s0.user); validateInBackground(); } else show('view-login');
