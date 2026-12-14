const C='titans-squadra-v19'
const SHELL=['./','./index.html','./manifest.json','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('titans-squadra')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  const lib=u.hostname==='www.gstatic.com'||u.hostname==='cdnjs.cloudflare.com'||u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
  if(u.origin===location.origin){e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))));return}
  if(lib){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res})))}});

// notifiche (Firebase Cloud Messaging)
const IOS=/iPhone|iPad|iPod|Macintosh/.test(self.navigator&&navigator.userAgent||'')&&!/Android|Chrome\/|CriOS/.test(navigator.userAgent||'');
self.addEventListener('notificationclick',e=>{e.stopImmediatePropagation();e.notification.close();
  if(IOS)return; // su iPhone/iPad iOS apre l'app da solo: qualsiasi focus/openWindow causa lo schermo scuro
  const url=self.registration.scope;e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const c=cs.find(x=>x.url.startsWith(url)&&'focus' in x);return c?c.focus():clients.openWindow(url)}).catch(()=>{}))});
try{importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
  firebase.initializeApp({apiKey:"AIzaSyCye0Nm4w2vIR5LchY7KWqOBF6cBU_dysk",authDomain:"titans-44b54.firebaseapp.com",projectId:"titans-44b54",storageBucket:"titans-44b54.firebasestorage.app",messagingSenderId:"595449696218",appId:"1:595449696218:web:a7edb0c16985c90de5fae3"});firebase.messaging()}catch(e){}

// pulizia vecchio archivio avvisi sul telefono
self.addEventListener('activate',e=>{e.waitUntil(caches.delete('titans-avvisi').catch(()=>{}))});
