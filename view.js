'use strict';
// Darstellungs-Helfer für alle Bereiche: sparsames Aktualisieren (patch), gezeichnete Figuren (person), Kochstationen (station).
// Grundregel für den Akku: bewegt werden nur ganze HTML-Elemente bzw. <svg>-Wurzeln per transform/opacity –
// das erledigt die Grafikkarte, ohne dass neu gezeichnet werden muss. Keine Animationen IN einem SVG.

// ---------- Aktualisieren statt neu bauen ----------
// Gleicht den Inhalt von el an html an. Unveränderte Elemente bleiben stehen: Animationen laufen weiter,
// Tipper gehen nicht verloren. data-k = Schlüssel in Listen, data-keep = Inhalt gehört jemand anderem.
const lastHTML = new WeakMap();
function patch(el, html) {
  if (lastHTML.get(el) === html) return;
  lastHTML.set(el, html);
  const next = el.cloneNode(false);
  next.innerHTML = html;
  morph(el, next);
}
const keyOf = n => n.nodeType === 1 ? n.getAttribute('data-k') : null;
function morph(a, b) {
  const want = new Set(), have = new Map();
  for (const c of b.children) if (keyOf(c)) want.add(keyOf(c));
  // Verschwundene zuerst entfernen, sonst müssten alle dahinter umziehen (= Animation startet neu)
  for (const c of [...a.children]) { const k = keyOf(c); if (k) want.has(k) ? have.set(k, c) : c.remove(); }
  let cur = a.firstChild;
  for (const y of [...b.childNodes]) {
    const k = keyOf(y);
    let m = k ? have.get(k) : cur;
    if (m && ((!k && keyOf(m)) || m.nodeName !== y.nodeName)) m = null;
    if (!m) { a.insertBefore(y, cur); continue; }
    if (m === cur) cur = cur.nextSibling; else a.insertBefore(m, cur);
    if (m.nodeType !== 1) { if (m.nodeValue !== y.nodeValue) m.nodeValue = y.nodeValue; continue; }
    for (const { name } of [...m.attributes]) if (!y.hasAttribute(name)) m.removeAttribute(name);
    for (const { name, value } of y.attributes) if (m.getAttribute(name) !== value) m.setAttribute(name, value);
    if (!y.hasAttribute('data-keep')) morph(m, y);
  }
  while (cur) { const n = cur.nextSibling; cur.remove(); cur = n; }
}
// Feste Nummer pro Objekt (Tisch, Kunde, Meldung …) für data-k
const objIds = new WeakMap(); let objId = 0;
const idOf = o => { if (!objIds.has(o)) objIds.set(o, ++objId); return objIds.get(o); };

// ---------- Figuren ----------
const SKIN = ['#ffdfc4', '#f6c79b', '#d99b6c', '#93603f'];
const HAIR = ['#4a2f20', '#2d2422', '#7b4a2a', '#a8672f'];
const SHIRT = ['#ff6b6b', '#4dabf7', '#51cf66', '#ffa94d', '#b197fc', '#f783ac', '#22b8cf', '#ffd43b'];

// Aussehen aus dem Emoji (Frau, Kind, Oma …) plus Nummer, damit nicht alle gleich aussehen
function look(e, seed = 0) {
  const has = (...x) => x.some(c => e.includes(c));
  const old = has('👴', '👵', '🧓');
  return {
    kid: has('👧', '👦', '👶', '🧒'), baby: has('👶'), old, long: has('👩', '👧', '👵', '♀'), curly: has('🦱'), party: has('🥳'), tie: has('💼'),
    skin: SKIN[seed % 4], shirt: has('💼') ? '#495c83' : SHIRT[seed * 3 % 8],
    hair: old ? '#e3e6ea' : has('👱') ? '#f4c653' : has('🦰') ? '#dd6b2f' : HAIR[(seed >> 2) % 4],
  };
}
const FACE = {
  ok: '<circle cx="24" cy="29" r="2.4"/><circle cx="36" cy="29" r="2.4"/><path d="M24 35q6 6 12 0" class="l"/>',
  yum: '<path d="M21 30q3-4 6 0M33 30q3-4 6 0" class="l"/><path d="M24 34h12q-1 7-6 7t-6-7z" fill="#a33"/>',
  meh: '<circle cx="24" cy="29" r="2.4"/><circle cx="36" cy="29" r="2.4"/><path d="M25 37h10" class="l"/>',
  bad: '<circle cx="24" cy="30" r="2.4"/><circle cx="36" cy="30" r="2.4"/><path d="M20 23l7 3M40 23l-7 3M24 39q6-6 12 0" class="l"/>',
};
const people = new Map(); // fertige Zeichnungen merken
// o: seed, mood (ok|yum|meh|bad), hat (chef|waiter|market), legs, attrs (z. B. Lage in einem anderen SVG)
function person(e, o = {}) {
  const { seed = 0, mood = 'ok', hat = '', legs = false, attrs = '' } = o;
  const key = [e, seed % 64, mood, hat, legs, attrs].join('|');
  if (people.has(key)) return people.get(key);
  const p = look(e, seed), shirt = hat === 'chef' ? '#fff' : hat === 'waiter' ? '#343a55' : hat === 'market' ? '#2f9e44' : p.shirt;
  const back = p.long ? `<path d="M11 29a19 19 0 0 1 38 0v15q0 6-6 6H17q-6 0-6-6z" fill="${p.hair}"/>` : '';
  const front = p.baby ? `<path d="M30 12q-6-1-3 4t6 1" fill="none" stroke="${p.hair}" stroke-width="2.5" stroke-linecap="round"/>`
    : p.curly ? [[15, 21], [20, 14], [28, 11], [36, 12], [42, 17], [45, 23]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${p.hair}"/>`).join('')
      : p.long ? `<path d="M12 29a18 18 0 0 1 36 0q-9-2-13-10-7 9-23 10z" fill="${p.hair}"/>`
        : `<path d="M12.5 27a17.5 17.5 0 0 1 35 0q-4-7-13-8-3 3-9 2-9 0-13 6z" fill="${p.hair}"/>`;
  const wear = hat === 'chef' ? '<path d="M17 17q-9-3-5-10 4-5 9-3 3-5 9-5t9 5q5-2 9 3 4 7-5 10v5H17z" fill="#fff" stroke="#dfe3e8"/><circle cx="30" cy="55" r="1.8" fill="#adb5bd"/><circle cx="30" cy="63" r="1.8" fill="#adb5bd"/><path d="M22 46h16l-8 7z" fill="#e8590c"/>'
    : hat === 'waiter' ? '<path d="M24 46h12l-3 26h-6z" fill="#fff"/><path d="M30 50l-7-4v8zM30 50l7-4v8z" fill="#e03131"/>'
      : hat === 'market' ? '<path d="M20 54h20v18H20z" fill="#fff3bf"/><path d="M13 20q3-12 17-12t17 12z" fill="#2f9e44"/><path d="M12 19h26v4H12z" fill="#237a35"/>'
        : p.party ? '<path d="M20 14L32-6l9 18z" fill="#f783ac"/><path d="M24 8l14-1M27 2l8-1" stroke="#ffe066" stroke-width="3"/><circle cx="32" cy="-6" r="3.5" fill="#ffe066"/>'
          : p.tie ? '<path d="M24 46h12l-6 9z" fill="#fff"/><path d="M28 48h4l2 14-4 4-4-4z" fill="#e03131"/>' : '';
  const glasses = p.old ? '<path d="M19 29a5 5 0 1 0 10 0 5 5 0 1 0-10 0M31 29a5 5 0 1 0 10 0 5 5 0 1 0-10 0M29 29h2" fill="none" stroke="#6b7280" stroke-width="1.5"/>' : '';
  const g = `${legs ? '<path d="M24 68v17M36 68v17" stroke="#4a5578" stroke-width="7"/><path d="M18 88h9M33 88h9" stroke="#5a3a28" stroke-width="5" stroke-linecap="round"/>' : ''}${back}
    <path d="M10 73V61q0-15 15-15h10q15 0 15 15v12z" fill="${shirt}"${hat === 'chef' ? ' stroke="#dfe3e8"' : ''}/>
    <circle cx="13" cy="30" r="3.5" fill="${p.skin}"/><circle cx="47" cy="30" r="3.5" fill="${p.skin}"/><circle cx="30" cy="28" r="17" fill="${p.skin}"/>
    <g fill="#2b2320">${FACE[mood]}</g><ellipse cx="19" cy="35" rx="3.5" ry="2.2" fill="#ff8787" opacity=".6"/><ellipse cx="41" cy="35" rx="3.5" ry="2.2" fill="#ff8787" opacity=".6"/>${glasses}${front}${wear}`;
  const h = legs ? 100 : 82, foot = legs ? 91 : 73;
  const s = `<svg class="p" viewBox="0 -9 60 ${h}" ${attrs} aria-hidden="true">${p.kid ? `<g transform="translate(6 ${foot * 0.2}) scale(.8)">${g}</g>` : g}</svg>`;
  if (people.size > 600) people.clear();
  people.set(key, s);
  return s;
}
// Miene nach verbrauchter Geduld (0–100+ %)
const moodOf = p => p < 50 ? 'ok' : p < 100 ? 'meh' : 'bad';

// ---------- Kochstationen: jedes Gericht wird so gemacht, wie man es wirklich macht ----------
const COOKING = {
  pizza: 'oven', croissant: 'oven', gelato: 'ice', schnitzel: 'fry', pommes: 'fry', burger: 'grill', doener: 'grill', souvlaki: 'grill',
  spaghetti: 'pot', fondue: 'pot', ramen: 'pot', curry: 'pot', ratatouille: 'pot', salat: 'chop', sushi: 'chop',
}; // alles andere: Pfanne
const part = (cls, box, inner) => `<svg class="k ${cls}" viewBox="0 0 ${box}" aria-hidden="true">${inner}</svg>`;
const FLAME = part('flame', '40 16', '<path d="M4 16Q2 8 8 2q6 6 4 14zM16 16Q13 7 20 0q7 7 4 16zM28 16q-2-8 4-14 6 6 4 14z" fill="#ff922b"/><path d="M18 16q-1-5 2-9 3 4 2 9z" fill="#ffe066"/>');
const STEAM = '<i class="steam"></i><i class="steam s2"></i>';
const TOOLS = {
  pan: e => FLAME + part('pan', '70 20', '<path d="M4 4h42l-4 12H8z" fill="#495057"/><path d="M44 5h24v4H44z" fill="#8d5a2b"/>') + `<b class="food toss">${e}</b>`,
  grill: e => FLAME + part('grate', '60 12', '<path d="M2 3h56" stroke="#343a40" stroke-width="4"/><path d="M10 3v9M50 3v9" stroke="#343a40" stroke-width="3"/>') + `<b class="food flip">${e}</b>${STEAM}`,
  pot: e => FLAME + part('spoon', '10 50', '<path d="M5 2v34" stroke="#c08552" stroke-width="4" stroke-linecap="round"/><ellipse cx="5" cy="42" rx="5" ry="7" fill="#c08552"/>')
    + part('pot', '64 34', '<path d="M6 4h52v22q0 8-8 8H14q-8 0-8-8z" fill="#e8590c"/><path d="M3 2h58v5H3z" fill="#ff922b"/><path d="M0 12h6M58 12h6" stroke="#a63c06" stroke-width="5"/>') + `<b class="food in">${e}</b>${STEAM}`,
  oven: e => part('oven', '80 56', '<path d="M2 56V30Q2 2 40 2t38 28v26z" fill="#c4553a"/><path d="M8 24h12M30 10h14M58 18h12M6 40h8M66 38h10" stroke="#a3402c" stroke-width="3"/><path d="M18 56V38q0-18 22-18t22 18v18z" fill="#4a2015"/>') + `<i class="glow"></i><b class="food bake">${e}</b>`,
  fry: e => part('fryer', '66 34', '<path d="M4 4h58v30H4z" fill="#adb5bd"/><path d="M8 4h50v9H8z" fill="#fcc419"/>') + `<b class="food dunk">${e}</b><i class="bub"></i><i class="bub s2"></i>`,
  chop: e => part('board', '70 10', '<path d="M2 1h66v8H2z" fill="#d9a066"/>') + `<b class="food">${e}</b>` + part('knife', '34 16', '<path d="M12 3h22q-2 11-22 11z" fill="#ced4da"/><path d="M0 3h13v6H0z" fill="#5a3a28"/>'),
  ice: e => part('nozzle', '40 34', '<path d="M4 0h32v18H4z" fill="#74c0fc"/><path d="M14 18h12l-3 10h-6z" fill="#adb5bd"/>') + `<i class="drop"></i><b class="food swirl">${e}</b>`,
};
const station = item => { const t = COOKING[item.id] || 'pan'; return `<div class="tool t-${t}">${TOOLS[t](item.emoji)}</div>`; };

if (typeof module !== 'undefined') module.exports = { look, person, station, COOKING, moodOf };
