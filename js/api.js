// Semua komunikasi ke GAS. Lapisan kecepatan (standar gas-scale-turbo2): batas waktu, ulang otomatis HANYA untuk baca,
// baca yang muncul dalam satu tik digabung jadi 1 'batch', anti-duplikat, hasil yang sudah ikut login/penyimpanan dipakai tanpa panggilan baru.
const Store = {
  get(){ try { return JSON.parse(localStorage.getItem('ps_session')); } catch(e){ return null; } },
  set(v){ try { localStorage.setItem('ps_session', JSON.stringify(v)); } catch(e){} },
  clear(){ try { localStorage.removeItem('ps_session'); } catch(e){} },
  token(){ const s = this.get(); return s && s.token; }
};
const BACA = { me:1, status:1, jadwalSaya:1, jadwalAdmin:1, pegawaiStatus:1, pegawaiRiwayat:1, pegawaiRekap:1, ringkasAdmin:1, laporanSaya:1, laporanAdmin:1, absensiHarian:1, pegawaiMasterList:1, pegawaiPengajuan:1, pengajuanPegAdmin:1, liburList:1, sekolahSemua:1, satpamMasterList:1, sistemInfo:1 };   // = BACA_ di Turbo.gs
const API = {
  batchOn: !(typeof window !== 'undefined' && window.__NOBATCH), lastMs: 0, v: '', jml: 0, _q: [], _t: null, _in: {}, _pr: {},
  ok(){ return GAS_URL && GAS_URL.indexOf('script.google.com') > -1; },
  warm(){ if (this.ok()) fetch(GAS_URL + '?w=app').catch(() => {}); },          // hangatkan server saat aplikasi dibuka
  _tunggu(ms){ return new Promise(r => setTimeout(r, ms)); },
  _salin(r){ return JSON.parse(JSON.stringify(r)); },
  _dari(p){ const r = this._salin(p.res); if (r.data && typeof r.data.serverNow === 'number') r.data.serverNow += Date.now() - p.t; return r; },   // jam server dimajukan sesuai umur hasil
  _primer(list){ (list || []).forEach(r => { if (r && r.success && r._a) this._pr[r._a + '|' + JSON.stringify(r._d || {})] = { t: Date.now(), res: r }; }); },
  _akhir(res, ms){
    this.lastMs = ms; this.jml++; if (res.v) this.v = res.v; if (ms > 5000) console.warn('LAMBAT', ms + ' ms');
    if (res.tokenBaru) { const s = Store.get(); if (s) { s.token = res.tokenBaru; Store.set(s); } }                    // sesi geser
  },
  async _kirim(action, data){
    const baca = action === 'batch' || !!BACA[action]; let n = 0;
    for (;;) {
      n++; let res = null, err = null; const t0 = Date.now(), ac = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = setTimeout(() => { if (ac) ac.abort(); }, 45000);
      try {
        const r = await fetch(GAS_URL, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify({ action, token: Store.token(), data }), signal: ac ? ac.signal : undefined });
        res = await r.json();
      } catch(e){ err = e; }
      clearTimeout(tm);
      if (res) { this._akhir(res, Date.now() - t0); if (res.code === 'SERVER_BUSY' && n < 3) { await this._tunggu(500 * n); continue; } return res; }   // SERVER_BUSY = belum tertulis → aman diulang
      if (baca && n < 3) { await this._tunggu(600 * n); continue; }                                                                    // TULIS tidak pernah diulang saat jaringan gagal
      return { success:false, offline:true, message: err && err.name === 'AbortError' ? 'Server tidak merespons. Coba lagi.' : 'Tidak ada koneksi internet.' };
    }
  },
  _antri(action, data){                                   // baca dalam tik yang sama → satu permintaan
    return new Promise(resolve => { this._q.push({ action, data, resolve }); if (!this._t) this._t = setTimeout(() => this._alir(), 0); });
  },
  async _alir(){
    const q = this._q; this._q = []; this._t = null;
    for (let i = 0; i < q.length; i += 10) {
      const grup = q.slice(i, i + 10);
      if (grup.length === 1) { grup[0].resolve(await this._kirim(grup[0].action, grup[0].data)); continue; }
      const r = await this._kirim('batch', { calls: grup.map(g => ({ action: g.action, data: g.data })) });
      grup.forEach((g, j) => {
        let x = r.success && Array.isArray(r.data) ? r.data[j] : null; if (!x) x = { success:false, offline:r.offline, message:r.message || 'Gagal memuat.', code:r.code };
        if (x.tokenBaru) this._akhir({ tokenBaru: x.tokenBaru }, this.lastMs); g.resolve(x);
      });
    }
  },
  call(action, data, o){
    o = o || {}; data = data || {};
    if (!this.ok()) return Promise.resolve({ success:false, message:'GAS_URL belum diisi di js/config.js' });
    const baca = !!BACA[action], key = baca ? action + '|' + JSON.stringify(data) : null;
    if (baca && !o.paksa) {
      const p = this._pr[key]; if (p && Date.now() - p.t < 20000) { delete this._pr[key]; return Promise.resolve(this._dari(p)); }   // sudah dikirim bersama login/penyimpanan: 0 panggilan
      if (this._in[key]) return this._in[key].then(r => this._salin(r));                                                                // panggilan identik yang sedang berjalan: ikut menunggu
    }
    if (o.sesudah) data = Object.assign({}, data, { _sesudah: o.sesudah });            // tulis + baca terbaru dalam 1 panggilan
    const pr = (baca && this.batchOn && !o.sendiri ? this._antri(action, data) : this._kirim(action, data)).then(res => {
      if (res && res.success) { if (!baca) this._pr = {}; this._primer(res.sesudah); }
      if (key) delete this._in[key]; return res;
    });
    if (key) this._in[key] = pr;
    return pr;
  }
};
