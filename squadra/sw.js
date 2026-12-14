const C='titans-squadra-v16'
const SHELL=['./','./index.html','./manifest.json','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('titans-squadra')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  const lib=u.hostname==='www.gstatic.com'||u.hostname==='cdnjs.cloudflare.com'||u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
  if(u.origin===location.origin){e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))));return}
  if(lib){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res})))}});

// notifiche (Firebase Cloud Messaging)
const AVK='titans-avvisi',AVU='./__avvisi.json';
const avAdd=d=>caches.open(AVK).then(c=>c.match(AVU).then(r=>r?r.json():[]).catch(()=>[]).then(L=>{if(!d||!(d.t||d.b))return;if(L.some(x=>x.id&&x.id===d.id))return;L.unshift(d);return c.put(AVU,new Response(JSON.stringify(L.slice(0,30)),{headers:{'Content-Type':'application/json'}}))}));
self.addEventListener('push',e=>{try{const j=e.data?e.data.json():null;const n=(j&&(j.notification||(j.data&&j.data.notification)))||{};e.waitUntil(avAdd({id:j&&(j.fcmMessageId||j.messageId)||String(Date.now()),t:n.title||'',b:n.body||'',at:Date.now()}).then(()=>self.clients.matchAll({type:'window',includeUncontrolled:true})).then(cs=>cs.forEach(c=>c.postMessage({avvisi:1}))))}catch(x){}});
self.addEventListener('notificationclick',e=>{e.stopImmediatePropagation();const n=e.notification;n.close();const url=self.registration.scope;e.waitUntil(avAdd({id:'c'+Date.now(),t:n.title||'',b:n.body||'',at:Date.now(),dup:1}).catch(()=>{}).then(()=>clients.matchAll({type:'window',includeUncontrolled:true})).then(cs=>{const c=cs.find(x=>x.url.startsWith(url)&&'focus' in x);return c?c.focus():clients.openWindow(url)}).catch(()=>clients.openWindow(url)))});
try{importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
  firebase.initializeApp({apiKey:"AIzaSyCye0Nm4w2vIR5LchY7KWqOBF6cBU_dysk",authDomain:"titans-44b54.firebaseapp.com",projectId:"titans-44b54",storageBucket:"titans-44b54.firebasestorage.app",messagingSenderId:"595449696218",appId:"1:595449696218:web:a7edb0c16985c90de5fae3"});firebase.messaging()}catch(e){}
