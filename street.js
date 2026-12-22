'use strict';
// Straßenansicht: das Restaurant von außen – je nach Standort, Tageszeit, Wetter und Ausbau.
// Gestapelte Ebenen: stehende SVG-Bilder, dazwischen bewegte Teile als eigene Elemente (mv/gap) – so muss
// beim Bewegen nichts neu gezeichnet werden. Koordinaten überall 800 × 310.

const ADDRESS = ['Hauptplatz 1', 'Bahnhofstraße 7', 'Burggasse 3', 'Seepromenade 12', 'Almweg 5', 'Terminal 2', 'Hochhausallee 100'];
const SITE_TEXT = ['mitten in der Stadt, am Rathaus', 'gleich neben den Gleisen', 'unter der alten Burg', 'direkt am See', 'hoch in den Bergen', 'beim Terminal', 'zwischen den Wolkenkratzern'];
const STREET_CAR = ['🚗', '🚌', '🚗', '🚲', '🚜', '🚕', '🚕'];

function dayPart(t) { return t < 690 ? 'morning' : t < 1050 ? 'day' : t < 1200 ? 'evening' : 'night'; }

// Bewegtes Teil: inner in Szenen-Koordinaten, x/y/w/h = Ausschnitt drumherum. Bewegung je Klasse in style.css.
const mv = (cls, delay, x, y, w, h, inner) => `<div class="mv ${cls}" data-k="${cls}${delay}" style="--d:-${delay}s"><svg viewBox="${x} ${y} ${w} ${h}" style="left:${x / 8}%;top:${y / 3.1}%;width:${w / 8}%">${inner}</svg></div>`;
// Schiebt bewegte Teile zwischen zwei Bild-Ebenen (nur auf oberster Ebene, nicht in einem <g>)
const gap = html => `</svg>${html}<svg viewBox="0 0 800 310" aria-hidden="true">`;
const smokeAt = (x, y, col = '#e9ecef') => gap([0, 2.2, 4.4].map(d => mv('smoke', d, x - 7, y - 7, 14, 14, `<circle cx="${x}" cy="${y}" r="7" fill="${col}"/>`)).join(''));
const carSVG = (x, y, col, taxi) => `<path d="M${x + 12} ${y + 12}q5-12 16-12h12q9 0 15 12z" fill="#cdeafd" stroke="${col}" stroke-width="4"/><rect x="${x}" y="${y + 11}" width="64" height="15" rx="7" fill="${col}"/>${taxi ? `<rect x="${x + 25}" y="${y - 6}" width="16" height="6" rx="2" fill="#343a40"/>` : ''}
  <circle cx="${x + 4}" cy="${y + 17}" r="3" fill="#fff3bf"/>${[15, 49].map(c => `<circle cx="${x + c}" cy="${y + 26}" r="7" fill="#343a40"/><circle cx="${x + c}" cy="${y + 26}" r="3" fill="#dee2e6"/>`).join('')}`;

function sceneKit(real) {
  const game = { ...real, t: real.t - real.t % 5 }; // 5-Minuten-Schritte: Bild ändert sich selten
  const part = dayPart(game.t), wx = game.weather, night = part === 'night', dark = night || part === 'evening';
  const rain = wx === 'rain', cloudy = wx !== 'sun';
  const sky = rain ? (night ? ['#0e1530', '#2a3350'] : ['#6c7a8d', '#b4bfcc'])
    : night ? ['#0b1540', '#2d3d7c'] : part === 'evening' ? ['#4f5aa6', '#ffa36b']
      : cloudy ? ['#93adc6', '#e1e9f0'] : part === 'morning' ? ['#7fc0ee', '#fff0d2'] : ['#4eaaf0', '#cdeeff'];
  const WIN = dark ? '#ffd877' : '#a8d4f0';
  const open = game.t >= OPEN && game.t < CLOSE;

  const R = (x, y, w, h, f, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`;
  const T = (x, y, s, txt, o = '') => `<text x="${x}" y="${y}" font-size="${s}" ${o}>${txt}</text>`;
  const tree = (x, s = 1) => `<g transform="translate(${x} 205) scale(${s})"><rect x="-4" y="-22" width="8" height="22" fill="#7a5230"/><circle cy="-38" r="18" fill="#5fa548"/><circle cx="-11" cy="-30" r="12" fill="#6fb755"/><circle cx="11" cy="-32" r="13" fill="#4f9a3d"/></g>`;
  const pine = (x, s = 1) => `<g transform="translate(${x} 205) scale(${s})"><rect x="-3" y="-8" width="6" height="8" fill="#6b4524"/><polygon points="0,-62 -18,-8 18,-8" fill="#2f6b3a"/><polygon points="0,-62 -10,-32 10,-32" fill="#3d8048"/></g>`;
  const windows = (x, y, cols, rows, dx = 16, dy = 18) => { let s = ''; for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) s += R(x + c * dx, y + r * dy, 9, 11, WIN, 'rx="1"'); return s; };
  const house = (x, w, h, wall, roof) => R(x, 205 - h, w, h, wall) + `<polygon points="${x - 4},${205 - h} ${x + w / 2},${205 - h - 26} ${x + w + 4},${205 - h}" fill="${roof}"/>`
    + windows(x + 10, 215 - h, Math.floor((w - 12) / 16), Math.floor((h - 20) / 20), 16, 20);
  const clock = (cx, cy, r) => {
    const m = game.t % 60, h = (game.t / 60) % 12;
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fffdf2" stroke="#6b5a3a" stroke-width="2"/>
      <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - r * 0.55}" stroke="#333" stroke-width="2.5" stroke-linecap="round" transform="rotate(${h * 30} ${cx} ${cy})"/>
      <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - r * 0.8}" stroke="#333" stroke-width="1.5" stroke-linecap="round" transform="rotate(${m * 6} ${cx} ${cy})"/>`;
  };
  return { part, wx, night, dark, rain, cloudy, sky, WIN, open, R, T, tree, pine, windows, house, clock };
}

// Himmel, Standort-Hintergrund, Gehsteig und Straße – alles hinter dem Gebäude
function sceneBack(site, real) {
  const game = { ...real, t: real.t - real.t % 5 };
  const { part, night, dark, rain, cloudy, sky, WIN, open, R, T, tree, pine, windows, house, clock } = sceneKit(game);
  // ----- Himmel -----
  let s = `<defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
    <pattern id="cob" width="22" height="11" patternUnits="userSpaceOnUse"><rect width="22" height="11" fill="#b9a68b"/><rect x="1" y="1" width="20" height="9" rx="3" fill="#d8c8ad"/></pattern>
    <pattern id="aw" width="24" height="10" patternUnits="userSpaceOnUse"><rect width="12" height="10" fill="#e03131"/><rect x="12" width="12" height="10" fill="#fff8ef"/></pattern>
    <pattern id="tile" width="14" height="8" patternUnits="userSpaceOnUse"><rect width="14" height="8" fill="#c4553a"/><path d="M0 7.5h14M7 0v8" stroke="#a3402c" stroke-width="1"/></pattern>
    <pattern id="raindrops" width="24" height="36" patternUnits="userSpaceOnUse"><line x1="12" y1="0" x2="6" y2="14" stroke="#dbe7f5" stroke-width="1.5" opacity=".7"/></pattern>
    <radialGradient id="glow"><stop offset="0" stop-color="#fff3b0" stop-opacity=".9"/><stop offset="1" stop-color="#ffd86b" stop-opacity="0"/></radialGradient>
    <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5db3e6"/><stop offset="1" stop-color="#2f7fb8"/></linearGradient>
  </defs>
  <rect width="800" height="310" fill="url(#sky)"/>`;
  let air = '';
  if (!rain && !night) {
    const p = Math.min(1, Math.max(0, (game.t - OPEN) / (1200 - OPEN)));
    const x = Math.round(80 + p * 640), y = Math.round(78 - Math.sin(p * Math.PI) * 50), c = part === 'evening' ? '#ff9f4a' : '#ffd43b';
    air = mv('sunpulse', 0, x - 32, y - 32, 64, 64, Array.from({ length: 10 }, (_, i) => `<path d="M${x - 4} ${y - 23}h8l-4-8z" fill="${c}" transform="rotate(${i * 36} ${x} ${y})"/>`).join('')
      + `<circle cx="${x}" cy="${y}" r="21" fill="${c}"/><circle cx="${x - 7}" cy="${y - 3}" r="2.5" fill="#7a4a00"/><circle cx="${x + 7}" cy="${y - 3}" r="2.5" fill="#7a4a00"/><path d="M${x - 7} ${y + 5}q7 7 14 0" stroke="#7a4a00" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="${x - 13}" cy="${y + 4}" r="3" fill="#ff8787" opacity=".6"/><circle cx="${x + 13}" cy="${y + 4}" r="3" fill="#ff8787" opacity=".6"/>`);
  }
  const cloud = (d, y, k, f, o) => mv('cloud', d, 0, y, 124 * k, 48 * k, `<g transform="translate(0 ${y}) scale(${k})" fill="${f}" opacity="${o}"><ellipse cx="40" cy="30" rx="36" ry="15"/><circle cx="46" cy="20" r="16"/><circle cx="72" cy="19" r="19"/><ellipse cx="94" cy="31" rx="27" ry="14"/></g>`);
  air += [[0, 30, 1], [18, 12, 0.7], [37, 50, 0.85]].map(([d, y, k]) => cloud(d, y, k, rain ? '#8994a4' : '#fff', cloudy ? 0.95 : 0.85)).join('');
  if (cloudy) air += cloud(28, 4, 1.2, rain ? '#7d8899' : '#f4f7fa', 1);
  s += gap(air);

  // ----- Hintergrund je Standort -----
  const BACK = [
    () => house(0, 70, 85, '#f4c7a1', '#b8573e') + house(170, 64, 70, '#d5e6c6', '#8a4a3a') + house(600, 80, 90, '#f7d9a8', '#9c4a36') + house(686, 70, 70, '#e6cfe8', '#8a4a3a')
      + R(60, 95, 120, 110, '#efe0bf') + `<polygon points="52,95 120,66 188,95" fill="#b8573e"/>` + R(98, 30, 44, 50, '#e6d3ac') + `<polygon points="94,30 120,4 146,30" fill="#2f6b6b"/>`
      + clock(120, 52, 13) + [72, 100, 128, 156].map(x => R(x, 140, 14, 65, '#fff6dd') + R(x - 2, 136, 18, 5, '#d8c49a')).join('') + T(120, 128, 10, 'RATHAUS', 'text-anchor="middle" fill="#7a5a32" font-weight="700"')
      + `<g transform="translate(760 205)"><ellipse cy="-6" rx="34" ry="9" fill="#9fb8c8"/><rect x="-34" y="-12" width="68" height="10" fill="#c9c2b5"/><rect x="-5" y="-40" width="10" height="30" fill="#c9c2b5"/>
         <path d="M0 -42 q-20 4 -24 28 M0 -42 q20 4 24 28 M0 -42 v-14" stroke="#bfe6ff" stroke-width="3" fill="none"/></g>`,
    () => house(0, 70, 80, '#e9c9a0', '#8a4a3a') + house(160, 70, 95, '#cbd8e8', '#5a5f6b')
      + gap(mv('train', 0, 0, 164, 350, 40, `<g transform="translate(0 166)">${R(0, 0, 90, 30, '#d9480f', 'rx="6"') + R(8, 6, 20, 12, '#cde7ff') + [0, 1, 2].map(i => R(96 + i * 86, 2, 80, 28, '#2b6cb0', 'rx="4"') + windows(104 + i * 86, 8, 4, 1, 18)).join('')}
         <circle cx="20" cy="31" r="5" fill="#333"/><circle cx="70" cy="31" r="5" fill="#333"/></g>`))
      + R(0, 196, 800, 3, '#6b6b6b') + R(0, 201, 800, 2, '#6b6b6b')
      + R(580, 105, 220, 100, '#d9c7a7') + `<path d="M580 105 Q690 40 800 105Z" fill="#8a9aa8"/>` + `<path d="M640 205 v-50 a50 40 0 0 1 100 0 v50Z" fill="${WIN}" opacity=".85"/>`
      + R(630, 108, 120, 20, '#1c4f9c', 'rx="3"') + T(690, 123, 14, 'BAHNHOF', 'text-anchor="middle" fill="#fff" font-weight="700"') + clock(780, 140, 11),
    () => `<path d="M-20 205 Q110 40 250 205Z" fill="#8fbf6a"/>` + R(70, 78, 100, 44, '#b9b2a4') + [60, 156].map(x => R(x, 50, 24, 72, '#aaa293') + `<polygon points="${x - 3},50 ${x + 12},22 ${x + 27},50" fill="#b8573e"/>`).join('')
      + [76, 92, 108, 124, 140].map(x => R(x, 70, 9, 9, '#b9b2a4')).join('') + `<path d="M112 122 v-24 a8 8 0 0 1 16 0 v24Z" fill="#5a4630"/>`
      + `<line x1="72" y1="22" x2="72" y2="4" stroke="#555" stroke-width="2"/><path d="M72 4 h16 l-4 5 4 5 h-16Z" fill="#e03131"/>`
      + [[575, 75, 95], [650, 70, 80], [720, 80, 100]].map(([x, w, h]) => R(x, 205 - h, w, h, '#f7efe0') + `<polygon points="${x - 4},${205 - h} ${x + w / 2},${205 - h - 40} ${x + w + 4},${205 - h}" fill="#a3402c"/>`
        + `<path d="M${x} ${205 - h / 2}h${w}M${x} ${205 - h + 4}h${w}M${x + w / 3} ${205 - h}v${h}M${x + 2 * w / 3} ${205 - h}v${h}M${x} ${205 - h}l${w / 3} ${h / 2}M${x + w} ${205 - h}l${-w / 3} ${h / 2}" stroke="#6b3e1f" stroke-width="3"/>`
        + windows(x + 8, 215 - h, 2, 1, w / 2) + windows(x + 8, 215 - h / 2, 2, 1, w / 2)).join(''),
    () => `<path d="M0 160 Q150 110 320 150 T640 140 T800 150 V205 H0Z" fill="#7fae9a"/>` + R(0, 152, 800, 53, 'url(#lake)')
      + gap(mv('shimmer', 0, 30, 160, 740, 40, [[40, 168], [180, 182], [600, 172], [720, 190]].map(([x, y]) => `<path d="M${x} ${y} q8 -4 16 0 t16 0" stroke="#d4efff" stroke-width="2" fill="none"/>`).join(''))
      + mv('bob', 0, 612, 140, 58, 58, `<g transform="translate(640 186)"><path d="M-26 0 h52 l-8 10 h-36Z" fill="#fff"/><line y1="0" y2="-44" stroke="#6b4524" stroke-width="2"/><path d="M2 -42 l26 36 h-26Z" fill="#ffe066"/><path d="M-2 -38 l-20 32 h20Z" fill="#ff8787"/></g>`))
      + R(20, 190, 150, 5, '#8d5a2b') + [30, 70, 110, 150].map(x => R(x, 195, 4, 12, '#6b4524')).join('')
      + `<g transform="translate(770 205)">${[0, 1, 2, 3].map(i => R(-10, -84 + i * 20, 20, 10, '#e03131') + R(-10, -74 + i * 20, 20, 10, '#fff')).join('')}${R(-13, -96, 26, 12, '#333')}<circle cy="-90" r="5" fill="${dark ? '#fff3b0' : '#ffe8a0'}"/></g>`
      + gap((dark ? mv('beam', 0, 600, 85, 170, 60, '<polygon points="770,115 600,85 600,145" fill="#fff3b0" opacity=".35"/>') : '')
        + [0, 9].map(d => mv('gull', d, 0, 52, 26, 12, '<path d="M1 60 q6 -6 12 0 q6 -6 12 0" stroke="#fff" stroke-width="2" fill="none"/>')).join('')),
    () => `<polygon points="-40,205 110,40 260,205" fill="#8ea3b8"/><polygon points="110,40 86,68 100,64 112,74 124,62 136,70" fill="#fff"/>`
      + `<polygon points="520,205 680,10 840,205" fill="#7d93aa"/><polygon points="680,10 650,48 668,42 682,54 696,40 712,50" fill="#fff"/>`
      + `<polygon points="200,205 380,30 560,205" fill="#9cb0c4"/><polygon points="380,30 352,58 370,54 384,64 398,52 410,58" fill="#fff"/>`
      + `<g transform="translate(0 70) rotate(-4)"><line x1="0" y1="0" x2="820" y2="0" stroke="#444" stroke-width="1.5"/></g>` + gap(mv('cable', 0, 0, 68, 26, 32, '<path d="M13 68v12" stroke="#444" stroke-width="2"/>' + R(1, 80, 24, 18, '#e03131', 'rx="4"') + R(5, 84, 16, 7, WIN)))
      + R(30, 135, 150, 70, '#f4ecdf') + R(30, 135, 150, 30, '#b07040') + `<polygon points="14,137 105,96 196,137" fill="#7a4a26"/>` + R(40, 158, 130, 4, '#7a4a26')
      + windows(48, 172, 5, 1, 26) + pine(220, 1.1) + pine(250, 0.8) + pine(580, 1.2) + pine(612, 0.9) + pine(770, 1.1),
    () => `<path d="M0 205 v-40 a70 50 0 0 1 140 0 v40Z" fill="#b5bec8"/>` + R(20, 175, 100, 30, '#8e98a3') + R(570, 140, 230, 65, '#cfd8e0') + R(570, 150, 230, 26, WIN, 'opacity=".9"')
      + R(742, 50, 14, 100, '#cfd8e0') + `<polygon points="728,50 770,50 764,30 734,30" fill="${WIN}" stroke="#8e98a3" stroke-width="3"/>` + R(746, 18, 6, 12, '#8e98a3')
      + `<circle cx="749" cy="16" r="3" fill="#ff4d4d"/>` + T(686, 196, 12, 'TERMINAL 2', 'text-anchor="middle" fill="#1c4f9c" font-weight="700"')
      + gap(mv('plane', 0, 0, 0, 60, 60, T(2, 46, 48, '✈️'))),
    () => [[0, 50, 140], [44, 44, 175], [86, 60, 120], [150, 50, 190], [196, 40, 150], [560, 56, 170], [612, 44, 130], [660, 60, 196], [728, 72, 150]]
      .map(([x, w, h], i) => R(x, 205 - h, w, h, ['#6c7a91', '#7f8da3', '#5d6a80', '#8a96aa'][i % 4]) + windows(x + 6, 213 - h, Math.floor((w - 6) / 12), Math.floor((h - 12) / 16), 12, 16)).join('')
      + R(700, 20, 6, 30, '#9aa5b8') + `<circle cx="703" cy="${20}" r="4" fill="#ff4d4d"/>`,
  ];
  s += BACK[site]();
  if (site <= 2) s += tree(222, 0.9) + tree(578, 0.8);

  // ----- Gehsteig und Straße -----
  s += R(0, 205, 800, 40, 'url(#cob)') + R(0, 245, 800, 6, '#9a9a9a') + R(0, 251, 800, 59, '#55585e')
    + `<line x1="0" y1="282" x2="800" y2="282" stroke="#f1f1f1" stroke-width="3" stroke-dasharray="30 24"/>`;
  if (rain) s += [[120, 230], [480, 238], [690, 226]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="26" ry="4" fill="#a9c6e0" opacity=".8"/>`).join('');
  return s;
}

// Laterne mit Adress-Schild, Fußgänger, Auto
function sceneStreetLife(site, game) {
  const { part, night, dark, rain, cloudy, sky, WIN, open, R, T, tree, pine, windows, house, clock } = sceneKit(game);
  let s = '';
  const addr = ADDRESS[site], sw = addr.length * 5.4 + 12;
  s += R(226, 120, 5, 125, '#3a3f47') + `<path d="M228 122 q0 -10 12 -10 h8" stroke="#3a3f47" stroke-width="4" fill="none"/>` + R(242, 110, 14, 8, '#3a3f47', 'rx="2"')
    + R(228 - sw / 2, 172, sw, 15, '#1c4f9c', 'rx="2" stroke="#fff" stroke-width="1.5"') + T(228, 183, 9, addr, 'text-anchor="middle" fill="#fff" font-weight="600"');
  const at = (x, y, w, h) => `x="${x}" y="${y}" width="${w}" height="${h}"`, veh = STREET_CAR[site];
  let life = night ? '' : mv('walk', 0, 830, 200, 28, 46, person('👩', { seed: 5, legs: true, attrs: at(830, 200, 28, 46) })) + mv('walk hop', 9, 830, 226, 24, 22, T(830, 244, 18, '🐕'))
    + mv('walk hop', 16, 830, 200, 28, 46, person('🧒', { seed: 6, legs: true, attrs: at(830, 200, 28, 46) }));
  life += '🚗🚕'.includes(veh) ? mv('car', 0, 840, 262, 66, 42, carSVG(841, 270, veh === '🚕' ? '#fcc419' : '#ff6b6b', veh === '🚕')) : mv('car', 0, 840, 266, 44, 44, T(841, 304, 34, veh));
  s += gap(life);
  return s;
}

// Regen, Dämmerung, Sterne und Mond – liegt über allem außer Lichtern
function sceneFront(game) {
  const { part, night, dark, rain, cloudy, sky, WIN, open, R, T, tree, pine, windows, house, clock } = sceneKit(game);
  let s = '';
  if (rain) s += gap(mv('rainfall', 0, -40, -72, 900, 400, '<rect x="-40" y="-72" width="900" height="400" fill="url(#raindrops)"/>'));
  if (part === 'evening') s += R(0, 0, 800, 310, '#ff7a3d', 'opacity=".10"') + R(0, 0, 800, 310, '#2a1a5a', 'opacity=".14"');
  if (night) s += R(0, 0, 800, 310, '#0b1440', 'opacity=".42"');

  // ----- Lichter (liegen über der Dämmerung) -----
  if (night) {
    const star = ([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`;
    s += [[60, 20], [300, 16], [610, 14], [380, 60]].map(star).join('') + gap(mv('twinkle', 0, 150, 10, 580, 60, [[160, 44], [470, 30], [720, 52], [540, 66]].map(star).join('')));
    if (!rain) s += `<path d="M706 27a18 18 0 1 0 11 24 15 15 0 0 1-11-24z" fill="#fff6d5"/>`;
  }
  return s;
}

function sceneSvg(label, inner) {
  return `<div class="scene" role="img" aria-label="${label}"><svg viewBox="0 0 800 310" aria-hidden="true">${inner}</svg></div>`;
}

function streetSVG(b, game) {
  const { part, night, dark, rain, cloudy, sky, WIN, open, R, T, tree, pine, windows, house, clock } = sceneKit(game);
  let s = sceneBack(b.site, game);

  const head = (g, i, x, y, w, legs) => person(g.people[i], { seed: g.id + i, legs, attrs: `x="${x}" y="${y}" width="${w}" height="${w * (legs ? 1.65 : 1.35)}"` });
  // ----- Terrasse -----
  const tout = b.tables.filter(t => t.area === 'out'), outCap = 6 + (b.up.terrasse2 ? 4 : 0);
  const guestsOut = tout.slice(0, outCap).filter(t => t.g), guestsRoof = tout.slice(outCap).filter(t => t.g);
  const parasol = (x, y, col, guest) => rain
    ? `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - 44}" stroke="#6b4524" stroke-width="3"/><path d="M${x - 5} ${y - 44} L${x} ${y - 20} L${x + 5} ${y - 44}Z" fill="${col}"/>`
    : `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - 44}" stroke="#6b4524" stroke-width="3"/><path d="M${x - 30} ${y - 34} Q${x} ${y - 62} ${x + 30} ${y - 34}Z" fill="${col}"/><path d="M${x - 10} ${y - 34} Q${x} ${y - 60} ${x + 10} ${y - 34}Z" fill="#fff" opacity=".7"/>`
      + `<ellipse cx="${x}" cy="${y - 12}" rx="18" ry="4" fill="#8d5a2b"/>` + (guest ? guest.g.people.slice(0, 2).map((p, i) => head(guest.g, i, x - 26 + i * 28, y - 32, 24)).join('') : '');
  if (b.terrace) {
    s += R(14, 210, 220, 30, '#c9965f') + [0, 1, 2, 3, 4].map(i => R(14, 214 + i * 6, 220, 1, '#a8773f')).join('')
      + [14, 70, 126, 182, 230].map(x => R(x, 224, 4, 18, '#7a4a26')).join('') + R(14, 224, 220, 3, '#7a4a26');
    const n = b.up.terrasse2 ? 3 : 2;
    for (let i = 0; i < n; i++) s += parasol(50 + i * (n === 3 ? 72 : 100), 236, ['#e03131', '#2f9e44', '#f08c00'][i], guestsOut[i]);
  } else s += `<g transform="translate(110 238)">${R(-34, -14, 68, 6, '#8d5a2b', 'rx="2"')}${R(-34, -24, 68, 5, '#8d5a2b', 'rx="2"')}${R(-30, -10, 4, 10, '#444')}${R(26, -10, 4, 10, '#444')}</g>`;

  // ----- Das Restaurant -----
  const wall = '#fff1dc';
  if (b.up.anbau1) s += R(560, 130, 112, 75, '#ffe6c8') + R(556, 124, 120, 7, '#8d5a2b') + R(560, 196, 112, 9, '#c79b6f')
    + `<path d="M576 150 h80 v8 a5 5 0 0 1 -10 0 a5 5 0 0 1 -10 0 a5 5 0 0 1 -10 0 a5 5 0 0 1 -10 0 a5 5 0 0 1 -10 0 a5 5 0 0 1 -10 0 a5 5 0 0 1 -10 0 a5 5 0 0 1 -10 0Z" fill="url(#aw)"/>`;
  if (b.up.anbau2) {
    s += R(240, 40, 320, 66, '#ffe4c4') + R(232, 34, 336, 7, '#8d5a2b');
    if (!b.up.dach) s += `<polygon points="226,36 400,2 574,36" fill="url(#tile)"/>`;
    else {
      s += R(240, 22, 320, 3, '#6b4524') + [244, 300, 356, 412, 468, 524, 556].map(x => R(x, 22, 3, 14, '#6b4524')).join('');
      s += [[300, '#f08c00'], [400, '#e03131'], [500, '#2f9e44']].map(([x, c], i) => parasol(x, 36, c, guestsRoof[i])).join('');
    }
  } else s += `<polygon points="226,106 400,56 574,106" fill="url(#tile)"/>` + R(500, 60, 18, 30, '#a3402c') + smokeAt(509, 54);
  s += R(240, 106, 320, 99, wall) + R(232, 104, 336, 8, '#8d5a2b') + R(240, 196, 320, 9, '#c79b6f');
  // Flaggen der Küchen auf dem Gesims
  const flags = [...menuCultures(game)].map(c => CULTURES[c].flag);
  const fx = i => 400 + (i - (flags.length - 1) / 2) * Math.min(40, 280 / Math.max(1, flags.length));
  if (!b.up.anbau2) s += flags.map((f, i) => `<line x1="${fx(i)}" y1="104" x2="${fx(i)}" y2="78" stroke="#555" stroke-width="2"/>${T(fx(i), 92, 16, f)}`).join('');
  // Markisen, Tür
  const scallops = (x0, n) => `<path d="M${x0} 150 h${n * 18} v12 ${Array(n).fill('a9 7 0 0 1 -18 0').join(' ')}Z" fill="url(#aw)"/>${R(x0, 162, n * 18, 5, '#0002')}`;
  s += scallops(250, 6) + scallops(442, 6);
  s += R(374, 150, 52, 55, '#fff8ef') + R(379, 155, 42, 50, '#7a4a26', 'rx="3"') + R(384, 160, 32, 20, WIN, 'rx="2"') + `<circle cx="414" cy="186" r="2.5" fill="#ffd43b"/>`
    + R(386, 184, 22, 9, open ? '#2f9e44' : '#e03131', 'rx="2"') + T(397, 191, 7, open ? 'OFFEN' : 'ZU', 'text-anchor="middle" fill="#fff" font-weight="700"');
  if (b.decor.pflanzen) s += [252, 548].map(x => `<g transform="translate(${x} 214)">${R(-9, -10, 18, 14, '#b8573e', 'rx="2"')}<circle cy="-20" r="12" fill="#4f9a3d"/><circle cx="-6" cy="-26" r="7" fill="#6fb755"/></g>`).join('');
  // Tafel mit Tagesgericht
  const dish = game.special ? ITEM[game.special] : menu(game, 'food')[0];
  if (dish) s += `<g transform="translate(470 244)"><path d="M-16 0 L-11 -34 H11 L16 0" stroke="#6b4524" stroke-width="3" fill="none"/>${R(-13, -34, 26, 24, '#2d3436', 'rx="2"')}${T(0, -26, 6, 'HEUTE', 'text-anchor="middle" fill="#fff" font-weight="700"')}${T(0, -12, 12, dish.emoji, 'text-anchor="middle"')}</g>`;

  if (b.ads.plakat) s += `<g transform="translate(710 245)">${R(-14, -70, 28, 70, '#e9e1cf')}${R(-17, -74, 34, 6, '#4b6b4b', 'rx="3"')}${R(-12, -60, 24, 34, '#ffd43b')}${T(0, -46, 7, 'ADRIANS', 'text-anchor="middle" fill="#d9480f" font-weight="700"')}${T(0, -32, 12, '🍽️', 'text-anchor="middle"')}</g>`;
  if (b.up.parkplatz) s += R(650, 200, 3, 45, '#666') + R(642, 188, 20, 20, '#1c4f9c', 'rx="3"') + T(652, 204, 15, 'P', 'text-anchor="middle" fill="#fff" font-weight="700"')
    + T(690, 278, 30, '🚙') + T(740, 278, 30, '🚗');
  if (b.up.liefer) s += T(588, 240, 26, '🛵') + gap(mv('scooter', 4, 840, 272, 34, 36, T(841, 300, 26, '🛵')));
  if (b.decor.musik && open) s += gap([0, 1.3, 2.6].map(d => mv('note', d, 420, 146, 16, 18, T(421, 160, 14, d ? '♫' : '♪', 'fill="#7048e8"'))).join(''));

  // ----- Leute -----
  b.queue.slice(0, 3).forEach((g, i) => { s += head(g, 0, 300 + i * 24, 200, 26, true); });
  s += sceneStreetLife(b.site, game) + sceneFront(game);

  // ----- Lichter (liegen über der Dämmerung) -----
  if (dark) s += `<circle cx="249" cy="126" r="46" fill="url(#glow)"/>` + R(244, 116, 10, 4, '#fff3b0');
  // Fenster mit Gästen drinnen
  const inside = b.tables.filter(t => t.area !== 'out' && t.g);
  const pane = (x, y, w, h, who) => R(x - 3, y - 3, w + 6, h + 6, '#fff8ef', 'rx="2"') + R(x, y, w, h, dark ? '#ffcf70' : '#bfe1f5')
    + (dark ? '' : `<path d="M${x + 6} ${y + h} l${h} ${-h}" stroke="#fff" stroke-width="5" opacity=".5"/>`)
    + who.map((g, i) => head(g, 0, x + 6 + i * (w - 8) / Math.max(1, who.length), y + h - 25, 18.5)).join('')
    + `<path d="M${x} ${y} q${w * 0.18} ${h / 2} 0 ${h} M${x + w} ${y} q${-w * 0.18} ${h / 2} 0 ${h}" fill="#c92a2a" opacity=".85"/>`;
  const who = k => inside.slice(k * 4, k * 4 + 4).map(t => t.g);
  s += pane(258, 172, 104, 24, who(0)) + pane(438, 172, 104, 24, who(1));
  if (b.decor.aquarium) s += T(512, 192, 12, '🐠');
  if (b.decor.blumen) s += [258, 438].map(x => R(x - 2, 198, 108, 6, '#8d5a2b') + [8, 26, 44, 62, 80, 98].map((d, i) => `<circle cx="${x + d}" cy="197" r="3.5" fill="${['#ff6b9a', '#ffd43b', '#ff8787'][i % 3]}"/>`).join('')).join('');
  if (b.up.anbau1) s += pane(580, 166, 72, 26, who(2));
  if (b.up.anbau2) s += [262, 360, 458].map((x, i) => pane(x, 54, 80, 34, who(3 + i)) + (b.decor.blumen ? R(x - 4, 90, 88, 6, '#8d5a2b') + [10, 30, 50, 70].map(d => `<circle cx="${x + d}" cy="89" r="3.5" fill="#ff6b9a"/>`).join('') : '')).join('')
    + flags.map((f, i) => T(fx(i) - 8, 30, 14, f)).join('');
  if (b.decor.lampen) s += [0, 1].map(k => Array.from({ length: 9 }, (_, i) => { const x = 246 + k * 160 + i * 18, y = 112 + Math.sin(i / 8 * Math.PI) * 6; return `<circle cx="${x}" cy="${y}" r="${dark ? 3.2 : 2.4}" fill="${['#ffd43b', '#ff8787', '#74c0fc', '#8ce99a'][i % 4]}"/>`; }).join('')).join('');
  // Schild – leuchtet abends
  s += R(286, 116, 228, 30, '#2f5d3a', `rx="8" stroke="#e8c170" stroke-width="3"${dark ? ' style="filter:drop-shadow(0 0 6px #ffd86b)"' : ''}`)
    + T(400, 137, 18, 'Adrians Restaurant', 'text-anchor="middle" fill="#fff7e0" font-weight="700" font-family="Fredoka, sans-serif"')
    + T(292, 136, 13, '🍴') + T(492, 136, 13, '🍴');

  return sceneSvg(`Adrians Restaurant von außen – ${SITES[b.site].name}, ${ADDRESS[b.site]}`, s);
}
