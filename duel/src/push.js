// Web Push: VAPID (RFC 8292) + aes128gcm (RFC 8291), samo Web Crypto.
const te = new TextEncoder();
export const b64u = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const cat = (...a) => {
  const parts = a.map((x) => (typeof x === 'string' ? te.encode(x) : new Uint8Array(x)));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of parts) { out.set(p, i); i += p.length; }
  return out;
};
const hkdf = async (salt, ikm, info, len) => {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8);
};
export const vapidPublic = (jwk) => b64u(cat([4], unb64(jwk.x), unb64(jwk.y)));

export const pushHostOk = (endpoint) => {
  try {
    const u = new URL(endpoint);
    return u.protocol === 'https:' && !u.port && /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(u.hostname);
  } catch { return false; }
};

async function vapidAuth(endpoint, jwk, contact) {
  const part = (o) => b64u(te.encode(JSON.stringify(o)));
  const head = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: contact });
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(head));
  return 'vapid t=' + head + '.' + b64u(sig) + ', k=' + vapidPublic(jwk);
}

async function encrypt(sub, text) {
  const curve = { name: 'ECDH', namedCurve: 'P-256' };
  const theirs = unb64(sub.p256dh);
  const pair = await crypto.subtle.generateKey(curve, true, ['deriveBits']);
  const ours = await crypto.subtle.exportKey('raw', pair.publicKey);
  const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, curve, false, []) }, pair.privateKey, 256);
  const ikm = await hkdf(unb64(sub.auth), shared, cat('WebPush: info\0', theirs, ours), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const iv = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  return cat(salt, [0, 0, 16, 0, 65], ours, await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, cat(text, [2])));
}

// Vraća HTTP status push servisa.
export async function sendPush(sub, message, jwk, contact) {
  const r = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      Authorization: await vapidAuth(sub.endpoint, jwk, contact),
      'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high',
    },
    body: await encrypt(sub, JSON.stringify(message)),
  });
  return r.status;
}
