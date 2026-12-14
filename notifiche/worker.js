// Titans · invio notifiche alla squadra (Cloudflare Worker, piano gratuito)
// Riceve dalla Programmazione: { idToken, testo, titolo } e manda la notifica a tutti i telefoni registrati.
// Segreto richiesto nel Worker: SA = contenuto del file JSON dell'account di servizio Firebase.
const PROJECT = 'titans-44b54';
const API_KEY = 'AIzaSyCye0Nm4w2vIR5LchY7KWqOBF6cBU_dysk';
const OWNER = 'diego.comelit@gmail.com';
const ORIGINS = ['https://diego81a.github.io'];
const APP_URL = 'https://diego81a.github.io/Titans/squadra/';
const MAX_TEL = 35; // limite del piano gratuito: 50 chiamate per invio

let cached = null;
const enc = new TextEncoder();
const b64url = buf => { let s = ''; new Uint8Array(buf).forEach(b => s += String.fromCharCode(b)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };

async function accessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.exp > now + 120) return cached.token;
  const head = b64url(enc.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claim = b64url(enc.encode(JSON.stringify({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600
  })));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(head + '.' + claim));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + head + '.' + claim + '.' + b64url(sig)
  });
  const j = await r.json();
  if (!j.access_token) throw new Error('Chiave Firebase non valida (controlla il segreto SA)');
  cached = { token: j.access_token, exp: now + (j.expires_in || 3600) };
  return cached.token;
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = { 'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
    const out = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST') return out({ ok: true, info: 'Titans notifiche: attivo', chiave: env.SA ? 'presente' : 'MANCANTE' });
    try {
      if (!env.SA) return out({ error: 'Manca il segreto SA nel Worker' }, 500);
      const { idToken, testo, titolo } = await req.json();
      const body = String(testo || '').trim().slice(0, 500);
      if (!idToken || !body) return out({ error: 'Dati mancanti' }, 400);
      // 1. chi sta inviando
      const lk = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + API_KEY, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Referer': 'https://diego81a.github.io/' }, body: JSON.stringify({ idToken })
      });
      const u = ((await lk.json()).users || [])[0];
      const email = String((u && u.email) || '').toLowerCase();
      if (!email || !u.emailVerified) return out({ error: 'Accesso non valido: rientra nell’app' }, 401);
      const sa = JSON.parse(env.SA);
      const H = { Authorization: 'Bearer ' + await accessToken(sa) };
      const base = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
      // 2. solo lo staff
      if (email !== OWNER) {
        const s = await fetch(base + '/staff/' + encodeURIComponent(email), { headers: H });
        if (s.status !== 200) return out({ error: 'Solo lo staff può inviare notifiche' }, 403);
      }
      // 3. telefoni registrati
      const tj = await (await fetch(base + '/sq_tokens?pageSize=300', { headers: H })).json();
      const docs = (tj.documents || []).map(d => ({ name: d.name, token: d.fields && d.fields.token && d.fields.token.stringValue })).filter(d => d.token);
      const list = [...new Map(docs.map(d => [d.token, d])).values()].slice(0, MAX_TEL);
      // 4. invio
      let ok = 0, ko = 0; const toDel = [];
      await Promise.all(list.map(async d => {
        const r = await fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`, {
          method: 'POST', headers: { ...H, 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: { token: d.token, notification: { title: String(titolo || 'Titans').slice(0, 60), body },
            webpush: { fcm_options: { link: APP_URL }, notification: { icon: APP_URL + 'icon-192.png' } } } })
        });
        if (r.ok) { ok++; return; }
        ko++;
        const e = await r.text();
        if (r.status === 404 || /UNREGISTERED/.test(e)) toDel.push(d.name);
      }));
      // 5. pulizia telefoni non più validi (al massimo 10 per invio)
      await Promise.all(toDel.slice(0, 10).map(n => fetch('https://firestore.googleapis.com/v1/' + n, { method: 'DELETE', headers: H })));
      return out({ ok: true, inviate: ok, fallite: ko, telefoni: list.length, tolti: Math.min(toDel.length, 10) });
    } catch (e) {
      return out({ error: String((e && e.message) || e) }, 500);
    }
  }
};
