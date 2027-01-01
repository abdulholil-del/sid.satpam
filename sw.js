// Cache cangkang aplikasi → buka aplikasi instan, bahkan offline. Data tidak pernah di-cache di sini.
const V='ps-v14',F=['./','index.html','css/style.css','js/config.js','js/api.js','js/jadwal.js','js/kamera.js','js/pegawai.js','js/admin.js','js/satpam.js','js/adminsat.js','js/datapegawai.js','js/sekolah.js','js/datasatpam.js','js/app.js','assets/logo.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;           // API (GAS) tidak disentuh
  e.respondWith(caches.match(e.request).then(c=>{const n=fetch(e.request).then(r=>{caches.open(V).then(x=>x.put(e.request,r.clone()));return r}).catch(()=>c);return c||n}));});
