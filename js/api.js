// Semua komunikasi ke GAS lewat fetch POST text/plain (menghindari preflight CORS).
const Store = {
  get(){ try { return JSON.parse(localStorage.getItem('ps_session')); } catch(e){ return null; } },
  set(v){ try { localStorage.setItem('ps_session', JSON.stringify(v)); } catch(e){} },
  clear(){ try { localStorage.removeItem('ps_session'); } catch(e){} },
  token(){ const s = this.get(); return s && s.token; }
};
const API = {
  ok(){ return GAS_URL && GAS_URL.indexOf('script.google.com') > -1; },
  warm(){ if (this.ok()) fetch(GAS_URL + '?action=ping').catch(() => {}); },   // hangatkan GAS (kurangi cold start)
  async call(action, data){
    if (!this.ok()) return { success:false, message:'GAS_URL belum diisi di js/config.js' };
    try {
      const r = await fetch(GAS_URL, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'},
        body: JSON.stringify({ action, token: Store.token(), data: data || {} }) });
      return await r.json();
    } catch(e){ return { success:false, offline:true, message:'Tidak ada koneksi internet.' }; }
  }
};
