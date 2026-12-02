// Cloud-Spielstand: GET/PUT /api/save/WORT-WORT-1234
// ponytail: Code ist das einzige "Passwort" – reicht für ein Kinderspiel. Rate-Limit per Cloudflare-Regel, falls missbraucht.
const CODE = /^[A-Z]{3,8}-[A-Z]{3,8}-\d{4}$/;
const MAX_BYTES = 64 * 1024;

function cors(request) {
  const o = request.headers.get('Origin') || '';
  const ok = o === 'https://maierhoferl.github.io' || /^http:\/\/localhost(:\d+)?$/.test(o);
  return {
    'Access-Control-Allow-Origin': ok ? o : 'https://maierhoferl.github.io',
    'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

export async function onRequest({ request, env, params }) {
  const h = cors(request);
  const res = (body, status = 200, extra = {}) => new Response(body, { status, headers: { ...h, ...extra } });
  if (request.method === 'OPTIONS') return res(null, 204);

  const code = String(params.code).toUpperCase();
  if (!CODE.test(code)) return res('Ungültiger Code', 400);

  if (request.method === 'GET') {
    const v = await env.SAVES.get(code);
    return v ? res(v, 200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }) : res('Nicht gefunden', 404);
  }
  if (request.method === 'PUT') {
    const body = await request.text();
    if (body.length > MAX_BYTES) return res('Zu groß', 413);
    try {
      const d = JSON.parse(body);
      if (typeof d.day !== 'number' || typeof d.savedAt !== 'number' || !Array.isArray(d.branches)) throw new Error();
    } catch { return res('Ungültiger Spielstand', 400); }
    await env.SAVES.put(code, body);
    return res(null, 204);
  }
  return res('Methode nicht erlaubt', 405);
}
