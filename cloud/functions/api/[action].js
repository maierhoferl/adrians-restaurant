// Kinder-Profile mit 4-stelligem Geheimcode + Spielstand.
// POST /api/create {name, pin, avatar, save?}   -> 201 | 409 Name vergeben
// POST /api/login  {name, pin}                  -> {name, avatar, save} | 401 falsch | 404 | 423 gesperrt
// POST /api/save   {name, pin, save}            -> 204
const ORIGINS = /^(https:\/\/maierhoferl\.github\.io|http:\/\/localhost(:\d+)?)$/;
const NAME = /^[\p{L}\d][\p{L}\d \-]{0,14}[\p{L}\d]$/u;
const PIN = /^\d{4}$/;
const MAX_BYTES = 70 * 1024, MAX_FAILS = 5, LOCK_MS = 15 * 60 * 1000;

const keyOf = name => 'p:' + name.trim().toLowerCase().replace(/\s+/g, ' ');
async function hash(salt, pin) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const validSave = s => s && typeof s === 'object' && typeof s.day === 'number' && typeof s.savedAt === 'number' && Array.isArray(s.branches);

export async function onRequest({ request, env, params }) {
  const o = request.headers.get('Origin') || '';
  const h = {
    'Access-Control-Allow-Origin': ORIGINS.test(o) ? o : 'https://maierhoferl.github.io',
    'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin',
  };
  const json = (data, status = 200) => new Response(data === null ? null : JSON.stringify(data), { status, headers: { ...h, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  if (request.method === 'OPTIONS') return json(null, 204);
  if (request.method !== 'POST') return json({ error: 'Methode nicht erlaubt' }, 405);

  const text = await request.text();
  if (text.length > MAX_BYTES) return json({ error: 'Zu groß' }, 413);
  let body;
  try { body = JSON.parse(text); } catch { return json({ error: 'Ungültig' }, 400); }
  const name = String(body.name || '').trim().replace(/\s+/g, ' ');
  const pin = String(body.pin || '');
  if (!NAME.test(name) || !PIN.test(pin)) return json({ error: 'Name oder Code ungültig' }, 400);
  const key = keyOf(name);
  const action = params.action;

  if (action === 'create') {
    if (await env.SAVES.get(key)) return json({ error: 'Name schon vergeben' }, 409);
    const avatar = String(body.avatar || '🧒').slice(0, 16);
    const save = validSave(body.save) ? body.save : null;
    const salt = crypto.randomUUID();
    await env.SAVES.put(key, JSON.stringify({ name, avatar, salt, hash: await hash(salt, pin), save, fails: 0, lockUntil: 0 }));
    return json({ name, avatar }, 201);
  }

  if (action !== 'login' && action !== 'save') return json({ error: 'Unbekannt' }, 404);
  const raw = await env.SAVES.get(key);
  if (!raw) return json({ error: 'Kein Kind mit diesem Namen' }, 404);
  const rec = JSON.parse(raw);
  const now = Date.now();
  if (rec.lockUntil > now) return json({ error: 'gesperrt', retryMin: Math.ceil((rec.lockUntil - now) / 60000) }, 423);
  if (await hash(rec.salt, pin) !== rec.hash) {
    rec.fails = (rec.fails || 0) + 1;
    if (rec.fails >= MAX_FAILS) { rec.fails = 0; rec.lockUntil = now + LOCK_MS; }
    await env.SAVES.put(key, JSON.stringify(rec));
    return rec.lockUntil > now
      ? json({ error: 'gesperrt', retryMin: LOCK_MS / 60000 }, 423)
      : json({ error: 'Falscher Code', triesLeft: MAX_FAILS - rec.fails }, 401);
  }

  if (action === 'login') {
    if (rec.fails) { rec.fails = 0; await env.SAVES.put(key, JSON.stringify(rec)); }
    return json({ name: rec.name, avatar: rec.avatar, save: rec.save });
  }
  if (!validSave(body.save)) return json({ error: 'Ungültiger Spielstand' }, 400);
  rec.save = body.save; rec.fails = 0;
  await env.SAVES.put(key, JSON.stringify(rec));
  return json(null, 204);
}
