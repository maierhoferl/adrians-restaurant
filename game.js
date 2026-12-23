'use strict';
// Adrians Restaurant – ein Aufbauspiel. Simulation oben, Darstellung unten.

const CUR = '€';
const OPEN = 600, LAST_IN = 1260, CLOSE = 1320, HARD_CLOSE = 1380; // Minuten: 10:00, 21:00, 22:00, 23:00
const HOUR_CURVE = { 10: 0.4, 11: 0.8, 12: 1.7, 13: 1.4, 14: 0.6, 15: 0.5, 16: 0.5, 17: 0.8, 18: 1.4, 19: 1.6, 20: 1.1 };
const SAVE_KEY = 'adrians-restaurant-v1';
const PROFILES_KEY = 'adrians-restaurant-profiles';
const SAVE_PREFIX = 'adrians-restaurant-save:';
const API_URL = 'https://adrians-restaurant-sync.pages.dev/api/';
const NAME_RE = /^[\p{L}\d][\p{L}\d \-]{0,14}[\p{L}\d]$/u; // gleich wie im Server
const nameKey = n => n.trim().toLowerCase().replace(/\s+/g, ' ');

const CULTURES = {
  it: { name: 'Italien', flag: '🇮🇹' }, at: { name: 'Österreich', flag: '🇦🇹' }, ch: { name: 'Schweiz', flag: '🇨🇭' },
  us: { name: 'Amerika', flag: '🇺🇸' }, mx: { name: 'Mexiko', flag: '🇲🇽' }, jp: { name: 'Japan', flag: '🇯🇵' },
  cn: { name: 'China', flag: '🇨🇳' }, ind: { name: 'Indien', flag: '🇮🇳' }, tr: { name: 'Türkei', flag: '🇹🇷' },
  fr: { name: 'Frankreich', flag: '🇫🇷' }, gr: { name: 'Griechenland', flag: '🇬🇷' },
};

const EQUIP = {
  herd: { name: 'Herd', emoji: '🍳', cost: 0 },
  fritteuse: { name: 'Fritteuse', emoji: '🍟', cost: 250 },
  grill: { name: 'Grill', emoji: '🔥', cost: 300 },
  ofen: { name: 'Pizzaofen', emoji: '🧱', cost: 350 },
  wok: { name: 'Wok-Station', emoji: '🥘', cost: 300 },
  sushi: { name: 'Sushi-Theke', emoji: '🔪', cost: 500 },
  eis: { name: 'Eismaschine', emoji: '🍦', cost: 300 },
  kaffee: { name: 'Kaffeemaschine', emoji: '☕', cost: 200 },
  mixer: { name: 'Mixer', emoji: '🌀', cost: 150 },
};

// price = Normalpreis, time = Kochzeit in Minuten, recipe = Preis fürs Rezept
const ITEMS = [
  { id: 'spaghetti', name: 'Spaghetti', emoji: '🍝', c: 'it', kind: 'food', price: 9, time: 10, req: 'herd', recipe: 0 },
  { id: 'pizza', name: 'Pizza', emoji: '🍕', c: 'it', kind: 'food', price: 10, time: 12, req: 'ofen', recipe: 80 },
  { id: 'gelato', name: 'Gelato', emoji: '🍨', c: 'it', kind: 'food', price: 5, time: 3, req: 'eis', recipe: 50 },
  { id: 'schnitzel', name: 'Wiener Schnitzel', emoji: '🍖', c: 'at', kind: 'food', price: 14, time: 14, req: 'fritteuse', recipe: 100 },
  { id: 'kaiserschmarrn', name: 'Kaiserschmarrn', emoji: '🥞', c: 'at', kind: 'food', price: 9, time: 10, req: 'herd', recipe: 60 },
  { id: 'roesti', name: 'Rösti', emoji: '🥔', c: 'ch', kind: 'food', price: 10, time: 10, req: 'herd', recipe: 60 },
  { id: 'fondue', name: 'Käsefondue', emoji: '🫕', c: 'ch', kind: 'food', price: 16, time: 12, req: 'herd', recipe: 120 },
  { id: 'burger', name: 'Burger', emoji: '🍔', c: 'us', kind: 'food', price: 11, time: 12, req: 'grill', recipe: 90 },
  { id: 'pommes', name: 'Pommes', emoji: '🍟', c: 'us', kind: 'food', price: 5, time: 6, req: 'fritteuse', recipe: 40 },
  { id: 'tacos', name: 'Tacos', emoji: '🌮', c: 'mx', kind: 'food', price: 9, time: 10, req: 'herd', recipe: 70 },
  { id: 'burrito', name: 'Burrito', emoji: '🌯', c: 'mx', kind: 'food', price: 10, time: 10, req: 'herd', recipe: 80 },
  { id: 'sushi', name: 'Sushi', emoji: '🍣', c: 'jp', kind: 'food', price: 15, time: 15, req: 'sushi', recipe: 150 },
  { id: 'ramen', name: 'Ramen', emoji: '🍜', c: 'jp', kind: 'food', price: 12, time: 14, req: 'herd', recipe: 110 },
  { id: 'reis', name: 'Gebratener Reis', emoji: '🍚', c: 'cn', kind: 'food', price: 9, time: 9, req: 'wok', recipe: 80 },
  { id: 'dumplings', name: 'Teigtaschen', emoji: '🥟', c: 'cn', kind: 'food', price: 10, time: 12, req: 'wok', recipe: 100 },
  { id: 'curry', name: 'Curry', emoji: '🍛', c: 'ind', kind: 'food', price: 11, time: 15, req: 'herd', recipe: 100 },
  { id: 'doener', name: 'Döner', emoji: '🥙', c: 'tr', kind: 'food', price: 8, time: 8, req: 'grill', recipe: 70 },
  { id: 'croissant', name: 'Croissant', emoji: '🥐', c: 'fr', kind: 'food', price: 4, time: 5, req: 'ofen', recipe: 50 },
  { id: 'ratatouille', name: 'Ratatouille', emoji: '🍆', c: 'fr', kind: 'food', price: 12, time: 14, req: 'herd', recipe: 110 },
  { id: 'salat', name: 'Griechischer Salat', emoji: '🥗', c: 'gr', kind: 'food', price: 8, time: 6, req: 'herd', recipe: 50 },
  { id: 'souvlaki', name: 'Souvlaki', emoji: '🍢', c: 'gr', kind: 'food', price: 12, time: 12, req: 'grill', recipe: 100 },
  { id: 'wasser', name: 'Wasser', emoji: '💧', kind: 'drink', price: 2, req: 'herd', recipe: 0 },
  { id: 'limo', name: 'Limonade', emoji: '🍋', kind: 'drink', price: 3, req: 'herd', recipe: 20 },
  { id: 'apfelsaft', name: 'Apfelsaft', emoji: '🧃', kind: 'drink', price: 3, req: 'herd', recipe: 20 },
  { id: 'cola', name: 'Cola', emoji: '🥤', kind: 'drink', price: 3.5, req: 'herd', recipe: 30 },
  { id: 'tee', name: 'Tee', emoji: '🍵', kind: 'drink', price: 3, req: 'herd', recipe: 20 },
  { id: 'kaffee', name: 'Kaffee', emoji: '☕', kind: 'drink', price: 3.5, req: 'kaffee', recipe: 40 },
  { id: 'kakao', name: 'Kakao', emoji: '🍫', kind: 'drink', price: 3.5, req: 'kaffee', recipe: 40 },
  { id: 'smoothie', name: 'Smoothie', emoji: '🍓', kind: 'drink', price: 5, req: 'mixer', recipe: 60 },
  { id: 'lassi', name: 'Mango-Lassi', emoji: '🥭', kind: 'drink', price: 4.5, req: 'mixer', recipe: 60 },
];
const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const DRINK_IDS = ITEMS.filter(i => i.kind === 'drink').map(i => i.id);

const LEVELS = [
  { name: 'günstig', m: 0.8, pull: 1.15, cls: 'lo' },
  { name: 'normal', m: 1, pull: 1, cls: 'mid' },
  { name: 'teuer', m: 1.25, pull: 0.85, cls: 'hi' },
];
const SPECIAL_DISCOUNT = 0.7;

const DECOR = {
  kerzen: { name: 'Kerzen', emoji: '🕯️', cost: 30, pts: 1 },
  blumen: { name: 'Blumen', emoji: '💐', cost: 40, pts: 1 },
  pflanzen: { name: 'Grünpflanzen', emoji: '🪴', cost: 70, pts: 2 },
  bilder: { name: 'Bilder', emoji: '🖼️', cost: 90, pts: 2 },
  lampen: { name: 'Lichterkette', emoji: '💡', cost: 120, pts: 2 },
  musik: { name: 'Musikanlage', emoji: '🎵', cost: 250, pts: 3 },
  spielecke: { name: 'Spielecke für Kinder', emoji: '🧸', cost: 350, pts: 2 },
  aquarium: { name: 'Aquarium', emoji: '🐠', cost: 500, pts: 4 },
  brunnen: { name: 'Zimmerbrunnen', emoji: '⛲', cost: 900, pts: 5 },
  klavier: { name: 'Klavier', emoji: '🎹', cost: 1500, pts: 6 },
  kronleuchter: { name: 'Kronleuchter', emoji: '🪩', cost: 2500, pts: 8 },
  kunst: { name: 'Kunstwerk', emoji: '🎨', cost: 4000, pts: 10 },
  sterne: { name: 'Sternenhimmel-Decke', emoji: '🌌', cost: 6500, pts: 12 },
};

const ADS = {
  flyer: { name: 'Flyer verteilen', emoji: '📄', cost: 8, boost: 0.15 },
  zeitung: { name: 'Zeitungsanzeige', emoji: '📰', cost: 25, boost: 0.3 },
  plakat: { name: 'Großes Plakat', emoji: '🪧', cost: 40, boost: 0.4 },
  internet: { name: 'Internet-Werbung', emoji: '📱', cost: 60, boost: 0.55 },
  radio: { name: 'Radio-Werbung', emoji: '📻', cost: 90, boost: 0.7 },
  tv: { name: 'Fernsehwerbung', emoji: '📺', cost: 160, boost: 1 },
};

const STAFF = {
  chef: { name: 'Adrian (Chef)', emoji: '👨‍🍳', wage: 0 },
  koch: { name: 'Koch', emoji: '🧑‍🍳', wage: 45 },
  kellner: { name: 'Kellner', emoji: '🤵', wage: 35 },
};
const SERVICE_TIME = { order: 3, drinks: 2, serve: 2, pay: 2 };
const SERVICE_LABEL = { order: '📝 nimmt Bestellung auf', drinks: '🥤 bringt Getränke', serve: '🍽️ serviert', pay: '💶 kassiert' };

const SITES = [
  { name: 'Hauptplatz', emoji: '🏛️', cost: 0, f: 1 },
  { name: 'Bahnhof', emoji: '🚉', cost: 2500, f: 1.2 },
  { name: 'Altstadt', emoji: '🏰', cost: 6000, f: 1.3 },
  { name: 'Seeufer', emoji: '🌊', cost: 12000, f: 1.4 },
  { name: 'Bergdorf', emoji: '🏔️', cost: 25000, f: 1.5 },
  { name: 'Flughafen', emoji: '✈️', cost: 50000, f: 1.65 },
  { name: 'Großstadt', emoji: '🏙️', cost: 100000, f: 1.8 },
];

// Ausbau pro Filiale. needs = was vorher da sein muss.
const UPGRADES = {
  bank: { name: 'Wartebank', emoji: '🛋️', cost: 150, text: 'Am Eingang warten 5 statt 2 Gruppen' },
  kasse: { name: 'Kassensystem', emoji: '🧾', cost: 400, text: 'Bestellen und Bezahlen geht schneller' },
  kueche: { name: 'Profi-Küche', emoji: '♨️', cost: 900, text: 'Alle Gerichte 25 % schneller fertig' },
  anbau1: { name: 'Anbau', emoji: '🏗️', cost: 1500, text: '+4 Tischplätze drinnen · +15 € Miete', rent: 15 },
  anbau2: { name: 'Zweiter Stock', emoji: '🏢', cost: 4000, text: '+4 weitere Tischplätze drinnen · +25 € Miete', rent: 25, needs: b => b.up.anbau1, needText: 'erst den Anbau' },
  terrasse2: { name: 'Große Terrasse', emoji: '🏖️', cost: 1200, text: '+4 Plätze auf der Terrasse', needs: b => b.terrace, needText: 'erst die Terrasse' },
  lager: { name: 'Kühlhaus', emoji: '❄️', cost: 2500, text: 'Zutaten 20 % billiger · +10 € Strom', rent: 10 },
  parkplatz: { name: 'Parkplatz', emoji: '🅿️', cost: 3500, text: '+15 % Gäste · +20 € Miete', rent: 20 },
  liefer: { name: 'Lieferdienst', emoji: '🛵', cost: 5000, text: 'Bringt Essen nach Hause – braucht viele Köche · +30 € pro Tag', rent: 30 },
  dach: { name: 'Dachterrasse', emoji: '🌇', cost: 9000, text: '+4 Plätze draußen · +25 € Miete', rent: 25, needs: b => b.up.anbau2 && b.up.terrasse2, needText: 'erst Zweiter Stock + Große Terrasse' },
};
const MAX_BIG = 2, TERRACE_COST = 600;
const maxIn = b => 8 + (b.up.anbau1 ? 4 : 0) + (b.up.anbau2 ? 4 : 0);
const maxOut = b => 6 + (b.up.terrasse2 ? 4 : 0) + (b.up.dach ? 4 : 0);
const maxQueue = b => b.up.bank ? 5 : 2;
// Bessere Lage = alles teurer (Miete, Tische, Ausbau, Deko) und die Gäste sind anspruchsvoller.
const lage = b => 1 + 0.25 * b.site;
const at = (b, cost) => Math.round(cost * lage(b));
const tableCost = (b, area) => at(b, area === 'in' ? 80 + 40 * count(b, 'in') : area === 'out' ? 100 + 30 * count(b, 'out') : 450 + 250 * count(b, 'big'));
const terraceCost = b => at(b, TERRACE_COST);
// Gute Lage und guter Ruf → Gäste erwarten mehr (Deko, Tempo).
const expectation = b => 1 + 0.35 * b.site + 2 * Math.max(0, b.rep - 0.7);
// Steuern auf den Tagesgewinn: [bis, Satz]
const TAX = [[300, 0], [2000, 0.2], [Infinity, 0.4]];
function taxOf(profit) {
  let t = 0, lo = 0;
  for (const [hi, r] of TAX) { if (profit > lo) t += (Math.min(profit, hi) - lo) * r; lo = hi; }
  return Math.round(t * 100) / 100;
}
const count = (b, area) => b.tables.filter(t => t.area === area).length;

const WEATHER = {
  sun: { name: 'sonnig', emoji: '☀️', pull: 1.15 },
  cloud: { name: 'bewölkt', emoji: '⛅', pull: 1 },
  rain: { name: 'Regen', emoji: '🌧️', pull: 0.8 },
};

// Stimmungen der Gäste, wechseln alle paar Tage. bad = gerade unbeliebt, good = gerade angesagt.
// tol = Preis-Toleranz (+/-), pull/ads/cost = Faktoren auf Andrang, Werbewirkung, Zutatenpreise.
const TRENDS = {
  gesund: { name: 'Gesund-Welle', emoji: '🥦', text: 'Alle wollen gesund essen!', bad: ['pommes', 'burger', 'cola', 'gelato'], good: ['salat', 'smoothie', 'ratatouille', 'tee'] },
  veggie: { name: 'Fleischlos-Woche', emoji: '🌱', text: 'Viele essen gerade kein Fleisch.', bad: ['schnitzel', 'burger', 'doener', 'souvlaki'], good: ['salat', 'ratatouille', 'roesti', 'curry'] },
  zucker: { name: 'Zucker-Alarm', emoji: '🍬', text: 'Süßes ist gerade out!', bad: ['cola', 'limo', 'kakao', 'gelato', 'kaiserschmarrn'], good: ['wasser', 'tee'] },
  koffein: { name: 'Koffein-Pause', emoji: '😴', text: 'Alle wollen weniger Kaffee und Cola trinken.', bad: ['kaffee', 'cola'], good: ['tee', 'apfelsaft'] },
  fastfood: { name: 'Fast-Food-Fieber', emoji: '🍔', text: 'Alle haben Lust auf Fast Food!', good: ['burger', 'pommes', 'doener'] },
  sommer: { name: 'Erfrischungs-Lust', emoji: '🧊', text: 'Alle wollen was Kühles!', good: ['gelato', 'smoothie', 'lassi', 'limo'] },
  spar: { name: 'Sparwelle', emoji: '🪙', text: 'Die Leute sparen und wollen günstige Preise.', tol: -0.25 },
  luxus: { name: 'Luxus-Laune', emoji: '💎', text: 'Heute darf es was kosten!', tol: 0.3 },
  werbung: { name: 'Werbung nervt', emoji: '🙉', text: 'Keiner mag gerade Werbung – sie wirkt kaum.', ads: 0.3 },
  konkurrenz: { name: 'Neue Konkurrenz', emoji: '🏪', text: 'Ein neues Restaurant hat aufgemacht. Weniger Gäste kommen.', pull: 0.8 },
  zutaten: { name: 'Zutaten knapp', emoji: '🥕', text: 'Missernte! Zutaten kosten mehr.', cost: 1.6 },
};
const foodsOf = c => ITEMS.filter(i => i.c === c).map(i => i.id);
const overlap = (x = [], y = []) => x.some(i => y.includes(i));
const clash = (a, b) => a.id === b.id || (a.tol && b.tol) || overlap(a.good, b.bad) || overlap(a.bad, b.good);

const GUEST_TYPES = [
  { id: 'single', label: 'Gast', w: 3, size: [1, 1], pat: [25, 40] },
  { id: 'paar', label: 'Pärchen', w: 3, size: [2, 2], pat: [30, 50] },
  { id: 'familie', label: 'Familie', w: 2.5, size: [3, 4], pat: [25, 40], tol: 0.85, kids: true },
  { id: 'senioren', label: 'Senioren', w: 1.2, size: [2, 2], pat: [40, 60] },
  { id: 'business', label: 'Geschäftsleute', w: 1.3, size: [1, 2], pat: [20, 30], tol: 1.3 },
  { id: 'feier', label: 'Geburtstagsfeier', w: 0.7, size: [5, 8], pat: [30, 45], tol: 1, kids: true, fromDay: 4 },
];
const ADULTS = ['👩', '👨', '🧑', '👱‍♀️', '👱', '👩‍🦰', '👨‍🦱'];

// ---------- Hilfen ----------
const rnd = () => Math.random();
const rint = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
const round10 = x => Math.round(x * 10) / 10;
let uid = 0;

function happiness(wishes) {
  if (!wishes.length) return 0;
  return Math.round(100 * wishes.filter(w => w.ok).length / wishes.length);
}
function moodEmoji(h) { return h >= 90 ? '😍' : h >= 70 ? '😊' : h >= 50 ? '🙂' : h >= 30 ? '😐' : '😞'; }

const onMenu = (game, id) => !!game.recipes[id] && !game.off[id];
const menu = (game, kind) => ITEMS.filter(i => i.kind === kind && onMenu(game, i.id));
const trendSet = (game, k) => new Set(game.trends.flatMap(t => t[k] || []));
const trendMul = (game, k) => game.trends.reduce((m, t) => m * (t[k] ?? 1), 1);
const ingredientMult = (b, game) => trendMul(game, 'cost') * (b.up.lager ? 0.8 : 1);
const menuCultures = game => new Set(menu(game, 'food').map(i => i.c));
const multOf = (game, id) => LEVELS[game.prices[id] ?? 1].m * (game.special === id ? SPECIAL_DISCOUNT : 1);
const priceOf = (game, id) => round10(ITEM[id].price * multOf(game, id));
const decorScore = b => Object.keys(b.decor).reduce((s, k) => s + DECOR[k].pts, 0);

function dailyCosts(b) {
  const rent = at(b, 20 + 5 * count(b, 'in') + 8 * count(b, 'big') + (b.terrace ? 10 + 3 * count(b, 'out') : 0)
    + Object.keys(b.up).reduce((s, k) => s + (UPGRADES[k].rent || 0), 0));
  const wages = b.staff.reduce((s, w) => s + STAFF[w.role].wage, 0);
  const ads = Object.keys(b.ads).reduce((s, k) => s + ADS[k].cost, 0);
  return { rent, wages, ads };
}

// ---------- Bereiche ----------
// Jeder Bereich (Restaurant, Laden, …) hat eine eigene Kasse. Das Restaurant behält seine Felder oben im Spielstand,
// alle anderen leben in game.sections[id]. Ein Bereich läuft erst, wenn sein Zustand existiert.
const SECTIONS = { restaurant: { id: 'restaurant', name: 'Restaurant', emoji: '🍽️' } };
const wallet = (game, id) => id === 'restaurant' ? game.money : game.sections[id]?.money ?? 0;
function addMoney(game, id, n) { if (id === 'restaurant') game.money += n; else game.sections[id].money += n; }
const opened = (game, id) => id === 'restaurant' || (!!SECTIONS[id] && !!game.sections[id]);
function transfer(game, from, to, amount) {
  if (from === to || !opened(game, from) || !opened(game, to)) return 0;
  const have = Math.max(0, wallet(game, from));
  const n = amount === 'all' ? have : Math.min(Math.max(0, +amount || 0), have);
  if (!n) return 0;
  addMoney(game, from, -n); addMoney(game, to, n);
  return n;
}
// Zutaten fürs Restaurant: kommt aus dem Laden, wenn der etwas liefern kann, sonst Normalpreis.
const supplyCost = (game, base) => SECTIONS.shop?.supply && game.sections.shop ? SECTIONS.shop.supply(game, base) : base;

// ---------- Zustand ----------
function newBranch(site) {
  const b = {
    site, tables: [{ area: 'in' }], terrace: false,
    staff: site === 0 ? [{ role: 'chef' }] : [{ role: 'koch' }, { role: 'kellner' }],
    decor: {}, ads: {}, up: {}, rep: site === 0 ? 0.6 : 0.5, feed: [], missingCuisine: {}, missingDrink: {},
  };
  resetDay(b);
  return b;
}
function resetDay(b) {
  b.queue = []; b.kitchen = []; b.service = []; b.groups = [];
  b.tables.forEach(t => { t.g = null; });
  b.staff.forEach(w => { w.job = null; });
  b.today = { noBig: 0, deliveries: 0, revenue: 0, ingredients: 0, guests: 0, missed: 0, left: 0, happySum: 0, happyN: 0, kitchenLoad: 0, serviceLoad: 0 };
}
function newGame() {
  return {
    money: 250, day: 1, t: OPEN, weather: 'sun', speed: 1,
    recipes: { spaghetti: true, wasser: true }, equip: { herd: true }, prices: {}, special: null, off: {}, trends: [],
    branches: [newBranch(0)], summary: null, sections: {}, guide: {},
  };
}

// ---------- Simulation ----------
function arrivalChance(b, game) {
  const curve = HOUR_CURVE[Math.floor(game.t / 60)] || 0;
  const foods = menu(game, 'food'), drinks = menu(game, 'drink'), all = foods.concat(drinks);
  const variety = 0.6 + 0.07 * foods.length + 0.03 * drinks.length + 0.06 * menuCultures(game).size;
  const decor = 1 + 0.025 * decorScore(b);
  const ads = 1 + trendMul(game, 'ads') * Object.keys(b.ads).reduce((s, k) => s + ADS[k].boost, 0);
  const special = game.special ? 1.2 : 1;
  const price = all.reduce((s, i) => s + LEVELS[game.prices[i.id] ?? 1].pull, 0) / all.length;
  const rep = 0.4 + b.rep;
  const good = trendSet(game, 'good'), bad = trendSet(game, 'bad');
  const trend = trendMul(game, 'pull') * (all.some(i => good.has(i.id)) ? 1.15 : 1) * Math.max(0.75, 1 - 0.06 * all.filter(i => bad.has(i.id)).length);
  const park = b.up.parkplatz ? 1.15 : 1;
  return 0.035 * curve * variety * decor * ads * special * price * rep * trend * park * WEATHER[game.weather].pull * SITES[b.site].f;
}

function makeGroup(game, b) {
  const types = GUEST_TYPES.filter(t => game.day >= (t.fromDay || 0));
  const total = types.reduce((s, t) => s + t.w, 0);
  let r = rnd() * total, type = types[0];
  for (const t of types) { if ((r -= t.w) < 0) { type = t; break; } }
  const size = rint(type.size[0], type.size[1]);
  let people;
  if (type.id === 'familie') people = [pick(ADULTS), pick(ADULTS)].concat(Array.from({ length: size - 2 }, () => pick(['👧', '👦', '👶'])));
  else if (type.id === 'senioren') people = ['👴', '👵'];
  else if (type.id === 'feier') people = ['🥳'].concat(Array.from({ length: size - 1 }, () => pick(ADULTS.concat(['👧', '👦']))));
  else if (type.id === 'business') people = Array.from({ length: size }, () => pick(['🧑‍💼', '👩‍💼', '👨‍💼']));
  else people = Array.from({ length: size }, () => pick(ADULTS));
  const trendy = rnd() < 0.6, bad = trendSet(game, 'bad');
  const hype = game.trends.find(t => t.hype);
  const exp = expectation(b);
  return {
    id: ++uid, type: type.id, label: type.label, people, size, wait: 0, trendy,
    patience: Math.round(rint(type.pat[0], type.pat[1]) * (1 - 0.04 * b.site)),
    food: hype && rnd() < 0.35 ? hype.hype : rnd() < 0.4 ? null : pick(Object.keys(CULTURES)), // null = "egal, Hauptsache lecker"
    drink: rnd() < 0.5 ? null : pick(trendy ? DRINK_IDS.filter(d => !bad.has(d)) : DRINK_IDS),
    tol: (type.tol ?? pick([0.85, 1, 1, 1.3])) + game.trends.reduce((s, t) => s + (t.tol || 0), 0), // wie teuer darf es sein
    amb: Math.round(pick([0, 0, 0, 1, 2, 3, 4, 6, 8, 10, 12]) * exp), // wie schön soll es sein
    wantsOut: game.weather === 'sun' && rnd() < 0.3,
    wantsKids: !!type.kids && rnd() < 0.6,
    state: 'queue', order: [],
  };
}

function freeTable(b, g, game) {
  const free = b.tables.filter(t => !t.g && (t.area !== 'out' || game.weather !== 'rain'));
  if (g.size > 4) return free.find(t => t.area === 'big') || null; // große Gruppen nur an die Festtafel
  const pref = g.wantsOut ? 'out' : 'in';
  return free.find(t => t.area === pref) || free.find(t => t.area !== 'big') || free[0] || null;
}

function seat(g, t, b) {
  t.g = g; g.table = t; g.state = 'waitOrder';
  b.groups.push(g);
  b.service.push({ g, kind: 'order' });
}

function arrive(b, game) {
  const g = makeGroup(game, b);
  if (g.size > 4 && !count(b, 'big')) {
    b.today.noBig++;
    return record(b, g, 0, [{ key: 'big', icon: '🎂', text: 'Festtafel für große Gruppen', ok: false }], 'Kein Platz für unsere Feier! 🎂', 0, false);
  }
  const t = b.queue.length ? null : freeTable(b, g, game);
  if (t) seat(g, t, b);
  else if (b.queue.length < maxQueue(b)) b.queue.push(g);
  else b.today.missed += g.size;
}

function placeOrder(g, b, game) {
  const foods = menu(game, 'food'), drinks = menu(game, 'drink');
  const fav = g.food ? foods.filter(i => i.c === g.food) : [];
  g.foodOk = !g.food || fav.length > 0;
  if (!g.foodOk) b.missingCuisine[g.food] = (b.missingCuisine[g.food] || 0) + 1;
  const wanted = g.drink && onMenu(game, g.drink) ? ITEM[g.drink] : null;
  g.drinkOk = !g.drink || !!wanted;
  if (!g.drinkOk) b.missingDrink[g.drink] = (b.missingDrink[g.drink] || 0) + 1;
  // Wer dem Trend folgt, nimmt Angesagtes und meidet Unbeliebtes – wenn es geht.
  const good = trendSet(game, 'good'), bad = trendSet(game, 'bad');
  const choose = pool => {
    if (!g.trendy) return pick(pool);
    const hot = pool.filter(i => good.has(i.id)), ok = pool.filter(i => !bad.has(i.id));
    return pick(hot.length ? hot : ok.length ? ok : pool);
  };
  g.order = [];
  for (let i = 0; i < g.size; i++) {
    const f = choose(fav.length ? fav : foods), d = wanted || choose(drinks);
    for (const it of [f, d]) g.order.push({ id: it.id, emoji: it.emoji, kind: it.kind, price: priceOf(game, it.id), mult: multOf(game, it.id) });
    b.kitchen.push({ g, kind: 'cook', item: f });
    const cost = supplyCost(game, d.price * 0.25 * ingredientMult(b, game)); game.money -= cost; b.today.ingredients += cost;
  }
  const t = g.trendy && game.trends.find(x => x.bad);
  g.trend = t ? { icon: t.emoji, name: t.name, ok: !g.order.some(o => bad.has(o.id)) } : null;
  g.pending = g.size;
  g.state = 'waitFood';
  b.service.push({ g, kind: 'drinks' });
}

function wishes(g, b) {
  const avgMult = g.order.reduce((s, o) => s + o.mult, 0) / g.order.length;
  const amb = decorScore(b) + (g.table.area === 'out' ? 3 : 0);
  const w = [
    { key: 'food', icon: g.food ? CULTURES[g.food].flag : '🍽️', text: g.food ? `Essen aus ${CULTURES[g.food].name}` : 'Irgendwas Leckeres', ok: g.foodOk },
    { key: 'drink', icon: g.drink ? ITEM[g.drink].emoji : '🥤', text: g.drink ? ITEM[g.drink].name : 'Ein Getränk', ok: g.drinkOk },
    { key: 'speed', icon: '⏱️', text: 'Schnell bedient', ok: g.wait <= g.patience },
    { key: 'price', icon: '💶', text: g.tol < 1 ? 'Günstige Preise' : g.tol > 1 ? 'Preis ist egal' : 'Faire Preise', ok: avgMult <= g.tol + 1e-9 },
    { key: 'amb', icon: '🌸', text: 'Schönes Restaurant', ok: amb >= g.amb },
  ];
  if (g.wantsOut) w.push({ key: 'out', icon: '☀️', text: 'Draußen sitzen', ok: g.table.area === 'out' });
  if (g.wantsKids) w.push({ key: 'kids', icon: '🧸', text: 'Spielecke für Kinder', ok: !!b.decor.spielecke });
  if (g.trend) w.push({ key: 'trend', icon: g.trend.icon, text: `Passt zur Stimmung (${g.trend.name})`, ok: g.trend.ok });
  return w;
}

function record(b, g, h, ws, text, bill, counts = true) {
  if (counts) { b.rep += (h / 100 - b.rep) * 0.04; b.today.happySum += h; b.today.happyN++; }
  b.feed.unshift({ people: g.people.join(''), label: g.label, h, wishes: ws, text, bill });
  b.feed.length = Math.min(b.feed.length, 30);
}

function freeSeat(g, b) {
  g.gone = true;
  if (g.table) g.table.g = null;
  b.groups = b.groups.filter(x => x !== g);
}

function depart(g, b, game) {
  const ws = wishes(g, b), h = happiness(ws);
  const bill = round10(g.order.reduce((s, o) => s + o.price, 0));
  game.money += bill; b.today.revenue += bill; b.today.guests += g.size;
  const text = h >= 90 ? 'Super! Wir kommen wieder!' : h >= 70 ? 'Sehr schön hier!' : h >= 50 ? 'Ganz okay.' : h >= 30 ? 'Naja …' : 'Nie wieder!';
  record(b, g, h, ws, text, bill);
  GAME.onFx?.('pay', b, g, bill);
  freeSeat(g, b);
}

function leaveAngry(g, b, text, counts = true) {
  b.today.left += g.size;
  record(b, g, 0, [{ key: counts ? 'speed' : 'table', icon: counts ? '⏱️' : '🪑', text: counts ? 'Schnell bedient' : 'Freier Tisch', ok: false }], text, 0, counts);
  GAME.onFx?.('angry', b, g, 0);
  freeSeat(g, b);
}

function takeJob(b, role, game) {
  const service = () => {
    while (b.service.length) {
      const j = b.service.shift();
      const fast = b.up.kasse && (j.kind === 'order' || j.kind === 'pay');
      if (!j.g.gone) return { ...j, left: Math.ceil(SERVICE_TIME[j.kind] * (fast ? 0.5 : 1)) };
    }
    return null;
  };
  const kitchen = () => {
    while (b.kitchen.length) {
      const j = b.kitchen.shift();
      if (j.g.gone) continue;
      const cost = supplyCost(game, j.item.price * 0.3 * ingredientMult(b, game)); game.money -= cost; b.today.ingredients += cost;
      return { ...j, left: Math.ceil(j.item.time * (b.up.kueche ? 0.75 : 1)) };
    }
    return null;
  };
  if (role === 'kellner') return service();
  if (role === 'koch') return kitchen();
  return service() || kitchen(); // Adrian macht alles, Gäste zuerst
}

function finishJob(j, b, game) {
  const g = j.g;
  if (g.gone) return;
  if (g.delivery) { game.money += g.price; b.today.revenue += g.price; b.today.deliveries++; return; }
  if (j.kind === 'order') placeOrder(g, b, game);
  else if (j.kind === 'cook' && --g.pending === 0) b.service.push({ g, kind: 'serve' });
  else if (j.kind === 'serve') { g.state = 'eating'; g.eat = rint(20, 35); }
  else if (j.kind === 'pay') depart(g, b, game);
}

function stepBranch(b, game) {
  if (game.t < LAST_IN && rnd() < arrivalChance(b, game)) arrive(b, game);
  // Lieferdienst: nur Küche, kein Tisch. Bei voller Küche wird abgelehnt.
  if (b.up.liefer && game.t < LAST_IN && b.kitchen.length < 6 && rnd() < arrivalChance(b, game) * 0.6) {
    const it = pick(menu(game, 'food'));
    b.kitchen.push({ g: { delivery: true, price: priceOf(game, it.id) }, kind: 'cook', item: it });
  }

  for (const g of [...b.queue]) {
    const t = freeTable(b, g, game);
    if (t) { b.queue.splice(b.queue.indexOf(g), 1); seat(g, t, b); continue; }
    if (++g.wait > g.patience) { b.queue.splice(b.queue.indexOf(g), 1); leaveAngry(g, b, 'Kein Tisch frei – wir gehen woanders hin! 😤', false); }
  }

  for (const g of [...b.groups]) {
    if (g.state === 'eating') {
      if (--g.eat <= 0) { g.state = 'waitPay'; b.service.push({ g, kind: 'pay' }); }
    } else if (++g.wait > g.patience * 2 && g.state !== 'waitPay') {
      leaveAngry(g, b, 'Viel zu lange gewartet – ohne Essen gegangen! 😡');
    }
  }

  b.today.kitchenLoad += b.kitchen.length;
  b.today.serviceLoad += b.service.length;

  for (const w of b.staff) {
    if (!w.job) w.job = takeJob(b, w.role, game);
    if (w.job && --w.job.left <= 0) { const j = w.job; w.job = null; finishJob(j, b, game); }
  }
}

function endDay(game) {
  const s = { day: game.day, revenue: 0, ingredients: 0, rent: 0, wages: 0, ads: 0, guests: 0, missed: 0, left: 0, happySum: 0, happyN: 0, branches: [] };
  for (const b of game.branches) {
    for (const g of [...b.groups]) if (g.state === 'eating' || g.state === 'waitPay') depart(g, b, game);
    const c = dailyCosts(b);
    game.money -= c.rent + c.wages + c.ads;
    const d = b.today;
    for (const k of ['revenue', 'ingredients', 'guests', 'missed', 'left', 'happySum', 'happyN']) s[k] += d[k];
    s.rent += c.rent; s.wages += c.wages; s.ads += c.ads;
    s.branches.push({ name: SITES[b.site].emoji + ' ' + SITES[b.site].name, profit: d.revenue - d.ingredients - c.rent - c.wages - c.ads });
    resetDay(b);
  }
  s.tax = taxOf(s.revenue - s.ingredients - s.rent - s.wages - s.ads);
  game.money -= s.tax;
  s.profit = s.revenue - s.ingredients - s.rent - s.wages - s.ads - s.tax;
  s.sections = {};
  for (const id in game.sections) s.sections[id] = SECTIONS[id].endDay(game);
  // ponytail: Freischaltung prüft nur den Kassenstand am Abend, nicht den Höchststand des Tages
  if (SECTIONS.shop && !game.sections.shop && (game.day >= 5 || game.money >= 1000)) { game.sections.shop = SECTIONS.shop.create(game); s.unlocked = 'shop'; }
  s.trendsEnded = game.trends.filter(t => --t.days <= 0);
  game.trends = game.trends.filter(t => t.days > 0);
  s.trendsNew = [];
  if (game.day >= 4 && game.trends.length < 2 && rnd() < 0.5) {
    const t = rollTrend(game);
    if (t) { game.trends.push(t); s.trendsNew.push(t); }
  }
  game.day++; game.t = OPEN;
  game.weather = pick(['sun', 'sun', 'sun', 'cloud', 'cloud', 'cloud', 'rain', 'rain']);
  s.weather = game.weather;
  game.summary = s;
}

// Neue Stimmung auswürfeln. Was du schon anbietest, wird öfter mal unbeliebt.
function rollTrend(game) {
  const offered = ITEMS.filter(i => onMenu(game, i.id)).map(i => i.id);
  const hc = pick(Object.keys(CULTURES)), mine = [...menuCultures(game)];
  const opts = Object.entries(TRENDS).map(([id, t]) => ({ id, ...t }));
  opts.push({ id: 'hype', name: `${CULTURES[hc].name}-Fieber`, emoji: CULTURES[hc].flag, text: `Alle wollen Essen aus ${CULTURES[hc].name}!`, good: foodsOf(hc), hype: hc });
  if (mine.length > 1) { // nie die einzige Küche, sonst gibt es keinen Ausweg
    const c = pick(mine);
    opts.push({ id: 'satt', name: `Genug von ${CULTURES[c].name}`, emoji: '🥱', text: `Essen aus ${CULTURES[c].name} hängt gerade allen zum Hals raus.`, bad: foodsOf(c) });
  }
  const free = opts.filter(t => !game.trends.some(a => clash(a, t)));
  const w = free.map(t => overlap(t.bad, offered) ? 3 : 1);
  let r = rnd() * w.reduce((a, x) => a + x, 0);
  const t = free.find((_, i) => (r -= w[i]) < 0);
  return t && { ...t, days: rint(3, 6) };
}

function step(game) {
  for (const b of game.branches) stepBranch(b, game);
  for (const id in game.sections) SECTIONS[id].step(game);
  game.t++;
  const busy = game.branches.some(b => b.groups.length || b.queue.length) || Object.keys(game.sections).some(id => SECTIONS[id].busy(game));
  if ((game.t >= CLOSE && !busy) || game.t >= HARD_CLOSE) endDay(game);
}

// ---------- Aktionen (Einkaufen etc.) ----------
function spend(game, cost) {
  if (game.money < cost) return false;
  game.money -= cost;
  return true;
}
const ACTIONS = {
  buyTable(game, b, area) {
    const full = { in: () => count(b, 'in') >= maxIn(b), out: () => !b.terrace || count(b, 'out') >= maxOut(b), big: () => count(b, 'big') >= MAX_BIG }[area];
    if (!full || full()) return;
    if (spend(game, tableCost(b, area))) b.tables.push({ area, g: null });
  },
  buyTerrace(game, b) { if (!b.terrace && spend(game, terraceCost(b))) { b.terrace = true; b.tables.push({ area: 'out', g: null }); } },
  buyEquip(game, b, id) { if (!game.equip[id] && spend(game, EQUIP[id].cost)) game.equip[id] = true; },
  buyRecipe(game, b, id) { if (!game.recipes[id] && game.equip[ITEM[id].req] && spend(game, ITEM[id].recipe)) game.recipes[id] = true; },
  price(game, b, id, lv) { game.prices[id] = +lv; },
  special(game, b, id) { if (onMenu(game, id)) game.special = game.special === id ? null : id; },
  toggleOff(game, b, id) {
    if (game.off[id]) delete game.off[id];
    else if (game.recipes[id] && menu(game, ITEM[id].kind).length > 1) { game.off[id] = true; if (game.special === id) game.special = null; }
  },
  hire(game, b, role) {
    if (spend(game, STAFF[role].wage)) b.staff.push({ role, job: null });
  },
  fire(game, b, role) {
    const i = b.staff.findIndex(w => w.role === role && !w.job);
    const j = i >= 0 ? i : b.staff.findIndex(w => w.role === role);
    if (j >= 0) { const [w] = b.staff.splice(j, 1); if (w.job) (w.job.kind === 'cook' ? b.kitchen : b.service).unshift(w.job); }
  },
  buyUpgrade(game, b, id) {
    const u = UPGRADES[id];
    if (u && !b.up[id] && (!u.needs || u.needs(b)) && spend(game, at(b, u.cost))) b.up[id] = true;
  },
  buyDecor(game, b, id) { if (!b.decor[id] && spend(game, at(b, DECOR[id].cost))) b.decor[id] = true; },
  toggleAd(game, b, id) { if (b.ads[id]) delete b.ads[id]; else b.ads[id] = true; },
  buyBranch(game, b, site) {
    site = +site;
    if (site === game.branches.length && site < SITES.length && spend(game, SITES[site].cost)) game.branches.push(newBranch(site));
  },
};

// ---------- Speichern ----------
function serialize(game) {
  return JSON.stringify({
    savedAt: Date.now(), money: game.money, day: game.day, weather: game.weather, speed: game.speed,
    recipes: game.recipes, equip: game.equip, prices: game.prices, special: game.special, off: game.off, trends: game.trends,
    branches: game.branches.map(b => ({
      site: b.site, terrace: b.terrace, tables: b.tables.map(t => ({ area: t.area })),
      staff: b.staff.map(w => ({ role: w.role })), decor: b.decor, ads: b.ads, up: b.up, rep: b.rep,
      missingCuisine: b.missingCuisine, missingDrink: b.missingDrink,
    })),
    sections: game.sections, guide: game.guide,
  });
}
function deserialize(json) {
  const d = JSON.parse(json);
  const game = { ...newGame(), ...d, t: OPEN, summary: null, guide: d.guide || {} };
  game.branches = d.branches.map(x => { const b = { ...newBranch(x.site), ...x, feed: [] }; resetDay(b); return b; });
  game.sections = {};
  for (const [id, st] of Object.entries(d.sections || {})) if (SECTIONS[id]?.load) game.sections[id] = SECTIONS[id].load(st, game);
  return game;
}

const GAME = { newGame, step, happiness, wishes, ACTIONS, serialize, deserialize, priceOf, dailyCosts, OPEN, TRENDS, taxOf, rollTrend, makeGroup, placeOrder, arrivalChance,
  SECTIONS, wallet, addMoney, transfer, supplyCost, opened, CLOSE, HARD_CLOSE, LAST_IN, SITES, CULTURES, LEVELS, ITEMS, rnd, rint, pick, round10, HOUR_CURVE, CUR };
if (typeof module !== 'undefined') module.exports = GAME;
else globalThis.GAME = GAME;

// =====================================================================
// ---------- Darstellung ----------
// =====================================================================
if (typeof document !== 'undefined') {
  let G, view = 0, tab = 'einrichtung', shopDirty = true, ticks = 0;
  // Bereich, den man gerade sieht; Filiale/Reiter pro Bereich gemerkt
  let sec = 'restaurant', views = {}, tabsBy = {}, tf = { from: 'restaurant', to: 'shop' };
  const secIds = () => Object.keys(SECTIONS).filter(id => opened(G, id));
  const UI = () => SECTIONS[sec].ui;
  function switchSec(id) {
    if (!opened(G, id)) return;
    views[sec] = view; tabsBy[sec] = tab; sec = id;
    view = views[id] ?? 0; tab = tabsBy[id] ?? (id === 'restaurant' ? 'einrichtung' : SECTIONS[id].ui.defaultTab);
    const st = G.sections[id];
    if (st && !st.introSeen && SECTIONS[id].ui.intro) { st.introSeen = true; modal(SECTIONS[id].ui.intro + '<button class="go" data-a="close">Los geht\'s! ▶</button>'); }
  }
  function resetUI() { sec = 'restaurant'; view = 0; tab = 'einrichtung'; views = {}; tabsBy = {}; }
  const $ = id => document.getElementById(id);
  const fmt = n => { const r = Math.round(n * 100) / 100; return r.toLocaleString('de-DE', { minimumFractionDigits: Number.isInteger(r) ? 0 : 2, maximumFractionDigits: 2 }) + ' ' + CUR; };
  const money = n => Math.round(n).toLocaleString('de-DE') + ' ' + CUR;
  const clock = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  const barColor = p => p < 50 ? 'var(--good)' : p < 100 ? 'var(--warn)' : 'var(--bad)';
  const stars = r => '★'.repeat(Math.round(r * 5)) + '☆'.repeat(5 - Math.round(r * 5));


  // ----- Kopfzeile -----
  function renderTop() {
    const w = WEATHER[G.weather];
    patch($('top'), `
      <h1>🍽️ Adrians Restaurant</h1>
      <div class="pill" title="Wer spielt">${ME.avatar} ${esc(ME.name)}</div>
      ${secIds().map(id => `<button class="pill money sec ${sec === id ? 'on' : ''} ${wallet(G, id) < 0 ? 'neg' : ''}" data-a="sec|${id}" title="Kasse ${SECTIONS[id].name}">${secIds().length > 1 ? SECTIONS[id].emoji + ' ' + SECTIONS[id].name : '💰'} <span class="num">${money(wallet(G, id))}</span></button>`).join('')}
      ${secIds().length > 1 ? '<button class="pill tfbtn" data-a="transferOpen" title="Geld zwischen den Kassen umbuchen">💸</button>' : ''}
      <div class="pill" title="Tag">📅 Tag ${G.day}</div>
      <div class="pill" title="Wetter heute">${w.emoji} ${w.name}</div>
      <div class="pill" title="Uhrzeit">🕐 <span class="num clock">${clock(G.t - G.t % 5)}</span></div>
      ${G.trends.map(t => `<div class="pill" title="${esc(trendTitle(t))}">${t.emoji} ${t.name}</div>`).join('')}
      <div class="speed">
        ${[[0, '⏸'], [1, '▶'], [2, '⏩'], [4, '⏭']].map(([s, l]) => `<button data-a="speed|${s}" class="${G.speed === s ? 'on' : ''}" title="${s ? s + '× Tempo' : 'Pause'}">${l}</button>`).join('')}
        <button data-a="music" class="${MUSIC.on ? 'on' : ''}" title="Musik an/aus">${MUSIC.on ? '🎵' : '🔇'}</button>
      </div>`);
    if (sec !== 'restaurant') {
      const pl = UI().places(G);
      patch($('branches'), pl.length < 2 ? '' : pl.map((p, i) => `<button data-a="view|${i}" class="${i === view ? 'on' : ''}">${p.label}</button>`).join(''));
      return;
    }
    patch($('branches'), G.branches.length < 2 ? '' : G.branches.map((b, i) => {
      const d = b.today, avg = d.happyN ? d.happySum / d.happyN : null;
      return `<button data-a="view|${i}" class="${i === view ? 'on' : ''}">${SITES[b.site].emoji} ${SITES[b.site].name} ${avg === null ? '😶' : moodEmoji(avg)}</button>`;
    }).join(''));
  }

  const names = ids => ids.filter(id => ITEM[id]).map(id => ITEM[id].emoji + ' ' + ITEM[id].name).join(', ');
  const trendTitle = t => `${t.text}${t.bad ? ' Unbeliebt: ' + names(t.bad) + '.' : ''}${t.good ? ' Angesagt: ' + names(t.good) + '.' : ''} Noch ${t.days} ${t.days === 1 ? 'Tag' : 'Tage'}.`;

  // ----- Restaurant -----
  function groupWish(g) {
    return `💭${g.food ? CULTURES[g.food].flag : '🍽️'}${g.drink ? ITEM[g.drink].emoji : ''}${g.wantsOut ? '☀️' : ''}${g.wantsKids ? '🧸' : ''}`;
  }
  function wishTitle(g) {
    return [g.food ? 'möchte Essen aus ' + CULTURES[g.food].name : 'Essen egal', g.drink ? 'möchte ' + ITEM[g.drink].name : 'Getränk egal',
      g.wantsOut ? 'möchte draußen sitzen' : '', g.wantsKids ? 'Kinder möchten spielen' : ''].filter(Boolean).join(', ');
  }
  function patienceBar(g) {
    const p = Math.min(100, Math.round(g.wait / g.patience * 20) * 5); // 5-%-Schritte: seltener neu zeichnen
    return `<div class="bar" title="Geduld"><i style="transform:scaleX(${p / 100});background:${barColor(p)}"></i></div>`;
  }
  // Jeder Tisch hat immer dieselben vier Zeilen (Leute, Platte, Text, Geduld) → nichts springt.
  const NOBAR = '<div class="bar off"><i></i></div>';
  const PLATE = '<u class="plate"></u>';
  const crowd = g => { const p = g.wait / g.patience * 100, mood = g.state === 'eating' ? 'yum' : moodOf(p);
    return g.people.map((e, i) => person(e, { seed: g.id + i, mood })).join(''); };
  function tableHTML(t) {
    const big = t.area === 'big' ? ' big' : '', k = `data-t="${idOf(t)}"`;
    if (t.area === 'out' && G.weather === 'rain') return `<div class="table closed" ${k}><div class="people"></div><div class="top"><span>🌧️</span></div><small>zu (Regen)</small>${NOBAR}</div>`;
    const g = t.g;
    if (!g) return `<div class="table empty${big}" ${k}><div class="people"></div><div class="top"><span>${big ? '🎂' : ''}</span></div><small>${big ? 'Festtafel frei' : 'frei'}</small>${NOBAR}</div>`;
    const status = { waitOrder: 'will bestellen', waitFood: 'hat Hunger', eating: 'isst', waitPay: 'will zahlen' }[g.state];
    const foods = g.order.filter(o => o.kind === 'food').map(o => o.emoji), n = foods.length || g.size;
    const top = g.state === 'eating' ? foods.map(e => `<u class="plate"><s>${e}</s></u>`).join('') : PLATE.repeat(Math.min(n, big ? 8 : 4));
    const say = g.state === 'waitOrder' ? groupWish(g) : g.state === 'waitFood' ? '💭' + [...new Set(foods)].slice(0, 2).join('') : g.state === 'waitPay' ? '💶' : '';
    return `<div class="table busy${big} ${g.state}" ${k} title="${g.label}: ${wishTitle(g)}">
      <div class="people" data-k="g${g.id}">${crowd(g)}</div>${g.state === 'waitOrder' || g.state === 'waitPay' ? '<i class="hand" data-k="hand">✋</i>' : ''}
      ${say ? `<em class="say" data-k="${g.state}">${say}</em>` : ''}<div class="top" style="--eat:${g.state === 'eating' ? Math.ceil(g.eat / 8) * 25 : 0}"><span>${top}</span></div>
      <small>${status}</small>${g.state === 'eating' ? NOBAR : patienceBar(g)}</div>`;
  }

  // ----- Team: Köche stehen an ihrer Station, Kellner (und Adrian) laufen wirklich zum Tisch -----
  const staffLook = (w, o) => w.role === 'chef' ? person('🧑', { seed: 8, hat: 'chef', mood: 'yum', ...o })
    : person(idOf(w) % 2 ? '👩' : '👨', { seed: idOf(w) * 5 + 2, hat: w.role === 'koch' ? 'chef' : 'waiter', ...o });
  const away = new Map(); // Mitarbeiter → { el, idle }: gerade im Gastraum unterwegs
  function workerHTML(w) {
    const s = STAFF[w.role], j = w.job, cook = j?.kind === 'cook', out = !cook && away.has(w);
    const text = cook ? `kocht ${j.item.name}` : j ? SERVICE_LABEL[j.kind] : 'hat Zeit';
    const total = cook ? Math.ceil(j.item.time * (G.branches[view].up.kueche ? 0.75 : 1)) : 1;
    return `<div class="worker ${cook ? 'cooking' : w.role}" data-k="w${idOf(w)}" title="${s.name}: ${text}">
      <div class="spot">${out ? '<i class="gone">👣</i>' : `<div class="who2">${staffLook(w, cook ? { mood: 'yum' } : {})}</div>`}<div class="counter"></div>${cook ? station(j.item) : ''}</div>
      <b>${s.name}</b><small>${text}</small>${cook ? `<div class="bar"><i style="transform:scaleX(${Math.round((1 - j.left / total) * 8) / 8});background:var(--good)"></i></div>` : NOBAR}</div>`;
  }
  const HOLD = { order: () => '📝', drinks: g => g.order.filter(o => o.kind === 'drink').slice(0, 2).map(o => o.emoji).join(''), serve: g => g.order.filter(o => o.kind === 'food').slice(0, 2).map(o => o.emoji).join(''), pay: () => '💶' };
  const layer = () => $('floor').querySelector('.actors');
  function place(sel, dx, dy) { // Lage eines Elements im Gastraum
    const el = $('floor').querySelector(sel), o = layer();
    if (!el || !o) return null;
    const r = el.getBoundingClientRect(), z = o.getBoundingClientRect();
    return { x: Math.round(r.left - z.left + r.width * dx), y: Math.round(r.top - z.top + r.height * dy) };
  }
  let floorOf = null;
  function clearFloor() { for (const a of away.values()) a.el.remove(); away.clear(); fx.length = 0; layer()?.replaceChildren(); }
  // Gibt true zurück, wenn jemand losgelaufen oder heimgekommen ist (dann ändern sich die Team-Karten)
  function moveStaff(b) {
    const before = [...away.keys()];
    for (const [w, a] of away) if (!b.staff.includes(w) || w.job?.kind === 'cook' || a.idle > 6) { a.el.remove(); away.delete(w); }
    for (const w of b.staff) {
      const j = w.job, t = j && j.kind !== 'cook' && j.g.table;
      let a = away.get(w);
      const home = () => place(`[data-k="w${idOf(w)}"]`, 0.5, 0.1);
      if (!t) {
        if (a && ++a.idle === 4) { const p = home(); if (p) go(a, p); a.hold.textContent = ''; } // nichts zu tun → zurück
        continue;
      }
      const to = place(`[data-t="${idOf(t)}"]`, 0.08, 0.3);
      if (!to) continue;
      if (!a) {
        const el = document.createElement('div'), p = home() || to;
        el.className = 'actor'; el.innerHTML = `<div class="step">${staffLook(w, { legs: true })}<b></b></div>`;
        a = { el, hold: el.querySelector('b'), idle: 0 }; away.set(w, a);
        go(a, p); layer().append(el); el.getBoundingClientRect(); // Startpunkt festhalten, dann loslaufen
      }
      a.idle = 0;
      if (a.job !== j) { a.job = j; a.hold.textContent = HOLD[j.kind](j.g); go(a, to); }
    }
    return before.length !== away.size || before.some(w => !away.has(w));
  }
  function go(a, p) {
    a.el.style.transform = `translate(${p.x}px,${p.y}px)`;
    a.el.classList.add('walking'); clearTimeout(a.stop);
    a.stop = setTimeout(() => a.el.classList.remove('walking'), 450);
  }

  // Kleine Effekte am Tisch: Münzen beim Bezahlen, Wolke bei Ärger. Simulation meldet, Darstellung zeigt.
  const fx = [];
  GAME.onFx = (kind, b, g, bill) => { if (g.table && !document.hidden && fx.length < 6) fx.push({ kind, b, t: g.table, bill }); };
  function showFx(b) {
    for (const f of fx.splice(0)) {
      const p = f.b === b && sec === 'restaurant' && place(`[data-t="${idOf(f.t)}"]`, 0.5, 0.35);
      if (!p) continue;
      const el = document.createElement('div');
      el.className = 'pop'; el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
      el.innerHTML = f.kind === 'pay' ? `<i class="coin"></i><i class="coin"></i><i class="coin"></i><b>+${money(f.bill)}</b>` : '<b class="grr">💢 😤</b>';
      layer().append(el); setTimeout(() => el.remove(), 1500);
    }
  }
  const setFloor = cls => { const f = $('floor'), c = cls + (f.classList.contains('asleep') ? ' asleep' : ''); if (f.className !== c) f.className = c; };
  function renderFloor() {
    const b = G.branches[view];
    const tin = b.tables.filter(t => t.area !== 'out').sort((x, y) => (y.area === 'big') - (x.area === 'big')), tout = b.tables.filter(t => t.area === 'out');
    // ponytail: Stockwerk nur für die Anzeige – normale Tische über der Erdgeschoss-Kapazität stehen oben
    const groundCap = tin.filter(t => t.area === 'big').length + 8 + (b.up.anbau1 ? 4 : 0);
    const tdown = tin.slice(0, groundCap), tup = tin.slice(groundCap);
    const outCap = 6 + (b.up.terrasse2 ? 4 : 0), tground = tout.slice(0, outCap), troof = tout.slice(outCap);
    const deck = (cls, title, list) => `<div class="area deck ${cls} ${G.weather}" data-k="${cls}">
        <div class="sky"><i></i><i></i><i></i></div><h3>${title}</h3>
        <div class="plane"><div class="tables">${list.map(slot).join('') || '<p class="hint" style="grid-column:1/-1">Noch leer – kauf Terrassentische (bei Einrichtung). ⛱️</p>'}</div></div></div>`;
    const decor = Object.keys(b.decor).map(k => DECOR[k].emoji).join(' ');
    // Tische sind eigene Fächer: nur der Tisch, an dem etwas passiert, wird angefasst
    const slot = t => `<div class="slot${t.area === 'big' ? ' big2' : ''}" data-k="t${idOf(t)}" data-keep></div>`;
    const tipText = advice(b);
    setFloor('site' + b.site + ' ' + dayPart(G.t));
    patch($('floor'), `
      <div class="tip"><span class="adrian">${staffLook({ role: 'chef' })}</span><p title="${esc(tipText)}"><b>Adrian sagt:</b> ${tipText}</p></div>
      <div class="area door"><h3>🚪 Eingang <small>– ${b.queue.length} von ${maxQueue(b)} Gruppen warten</small></h3>
        <div class="queue">${b.queue.map(g => `<div class="qg" data-k="q${g.id}" title="${wishTitle(g)}"><span>${crowd(g)}</span>${patienceBar(g)}</div>`).join('')}</div></div>
      <div class="area inside"><h3>🏠 Drinnen ${decor ? `<span class="decor">${decor}</span>` : ''}</h3><div class="tables">${tdown.map(slot).join('')}</div></div>
      ${b.up.anbau2 ? `<div class="area inside upstairs" data-k="up"><h3>🏢 2. Stock</h3><div class="tables">${tup.map(slot).join('') || '<p class="hint" style="grid-column:1/-1">Noch leer – kauf Tische drinnen (bei Einrichtung). 🪑</p>'}</div></div>` : ''}
      ${b.up.dach ? deck('roof', '🌇 Dachterrasse', troof) : ''}
      ${b.terrace ? deck('terrace', '🌳 Terrasse', tground) : ''}
      <div class="area team" data-k="team"><h3>🍳 Küche & Team <small>· 🍳 ${b.kitchen.length} Gerichte warten auf die Küche${b.up.liefer ? ` · 🛵 ${b.today.deliveries} geliefert` : ''}${G.sections.shop && (G.sections.shop.boxes || G.sections.shop.boxLeft > 0) ? ` · 📦 ${G.sections.shop.boxes + (G.sections.shop.boxLeft > 0 ? 1 : 0)} Zutaten-Kisten vom Laden (−20 %)` : ''}</small></h3>
        <div class="workers">${b.staff.map(workerHTML).join('')}</div></div><div class="actors" data-k="actors" data-keep></div>`);
    for (const el of $('floor').querySelectorAll('.slot')) { const t = b.tables.find(x => el.dataset.k === 't' + idOf(x)); if (t) patch(el, tableHTML(t)); }
  }

  function renderStreet() {
    const b = G.branches[view], site = SITES[b.site];
    const flags = [...menuCultures(G)].map(c => `<span title="${CULTURES[c].name}">${CULTURES[c].flag}</span>`).join(' ');
    patch($('street'), streetSVG(b, G) + `<div class="addr">
      <b>📍 ${site.emoji} ${site.name}</b><span>${ADDRESS[b.site]} – ${SITE_TEXT[b.site]}</span>
      <span>Küche: ${flags || '–'}</span>${G.branches.length > 1 ? `<span>Filiale ${view + 1} von ${G.branches.length}</span>` : ''}
      <span>⏰ ${clock(OPEN)}–${clock(CLOSE)} Uhr</span></div>`);
  }

  function renderFeed() {
    const b = G.branches[view], d = b.today;
    const avg = d.happyN ? Math.round(d.happySum / d.happyN) : null;
    patch($('feed'), `
      <h2>😊 Wie glücklich sind die Gäste?</h2>
      <div class="stats">
        <div class="stat"><span>Zufriedenheit heute</span><b>${avg === null ? '–' : moodEmoji(avg) + ' ' + avg + '%'}</b>
          <div class="bar wide"><i style="width:${avg ?? 0}%;background:${avg >= 70 ? 'var(--good)' : avg >= 40 ? 'var(--warn)' : 'var(--bad)'}"></i></div></div>
        <div class="stat"><span>Ruf</span><b class="stars" title="${Math.round(b.rep * 100)}%">${stars(b.rep)}</b></div>
        <div class="stat"><span>Gäste heute</span><b>${d.guests}</b></div>
        <div class="stat"><span>Einnahmen heute</span><b>${money(d.revenue)}</b></div>
        <div class="stat ${d.missed + d.left ? 'warnbox' : ''}"><span>Verpasste Gäste</span><b>${d.missed + d.left}</b></div>
      </div>
      <p class="legend">Jeder Gast hat Wünsche: ✅ erfüllt, ❌ nicht erfüllt. Fahr mit der Maus drüber für Details.</p>
      <ul class="fb">${b.feed.slice(0, 12).map(f => `
        <li data-k="${idOf(f)}"><span class="face">${moodEmoji(f.h)}</span>
          <div><b>${f.people}</b> <small>${f.label} · ${f.h}%${f.bill ? ' · bezahlt ' + fmt(f.bill) : ''}</small><br><i>„${f.text}“</i></div>
          <div class="wishes">${f.wishes.map(w => `<span class="w ${w.ok ? 'ok' : 'no'}" title="${w.text}: ${w.ok ? 'erfüllt' : 'nicht erfüllt'}">${w.icon}${w.ok ? '✅' : '❌'}</span>`).join('')}</div>
        </li>`).join('') || '<li class="empty">Noch keine Gäste heute. Gleich kommt jemand! 🚶</li>'}</ul>`);
  }

  // ----- Tipps von Adrian -----
  function advice(b) {
    if (G.money < 0) return 'Oje, wir haben Schulden! 😟 Schalte teure Werbung aus oder hab weniger Personal, bis wieder Geld da ist.';
    if (b.today.noBig >= 2 && !count(b, 'big')) return 'Große Geburtstagsfeiern 🥳 finden keinen Platz! Kauf eine Festtafel (bei Einrichtung). 🎂';
    if (b.today.missed >= 4 && count(b, 'in') >= maxIn(b) && !b.up.anbau2) return 'Alle Tische voll und trotzdem gehen Gäste weiter! Bau an (bei Einrichtung → Ausbau). 🏗️';
    if (b.today.missed >= 4 && !b.up.bank) return `${b.today.missed} Gäste sind weitergegangen. Kauf mehr Tische 🪑 oder eine Wartebank 🛋️!`;
    if (b.today.missed >= 4) return `${b.today.missed} Gäste sind weitergegangen, weil kein Tisch frei war. Kauf mehr Tische! 🪑`;
    const fb = b.feed.slice(0, 20);
    if (fb.length < 3) return 'Schau dir an, was sich die Gäste wünschen (💭 über dem Tisch). Erfülle möglichst viele Wünsche!';
    const fails = {};
    fb.forEach(f => f.wishes.forEach(w => { if (!w.ok) fails[w.key] = (fails[w.key] || 0) + 1; }));
    const top = Object.entries(fails).sort((x, y) => y[1] - x[1])[0];
    if (!top) return 'Super! Alle Gäste sind glücklich. 🎉 Spar jetzt für mehr Tische oder eine neue Filiale!';
    const cultures = menuCultures(G);
    switch (top[0]) {
      case 'food': {
        const c = Object.entries(b.missingCuisine).filter(([k]) => !cultures.has(k)).sort((x, y) => y[1] - x[1])[0];
        return c ? `Viele Gäste möchten Essen aus ${CULTURES[c[0]].flag} ${CULTURES[c[0]].name}. Kauf ein Rezept in der Speisekarte! 📖` : 'Erweitere deine Speisekarte mit Gerichten aus anderen Ländern! 🌍';
      }
      case 'drink': {
        const d = Object.entries(b.missingDrink).filter(([k]) => !G.recipes[k]).sort((x, y) => y[1] - x[1])[0];
        return d ? `Gäste fragen nach ${ITEM[d[0]].emoji} ${ITEM[d[0]].name}. Nimm es auf die Getränkekarte! 🥤` : 'Biete mehr Getränke an! 🥤';
      }
      case 'speed':
        return b.today.kitchenLoad > b.today.serviceLoad
          ? 'Die Küche schafft es nicht! Stell einen Koch ein. 🧑‍🍳'
          : 'Die Gäste warten auf Bedienung. Stell einen Kellner ein. 🤵';
      case 'price': return 'Manchen Gästen ist es zu teuer. Stell ein paar Preise auf „günstig“. 💶';
      case 'amb': return b.site ? 'In dieser feinen Lage erwarten die Gäste viel mehr Deko! 🌸' : 'Die Gäste wünschen sich ein schöneres Restaurant. Kauf Dekoration! 🌸';
      case 'out': return b.terrace ? 'Bei Sonne wollen viele draußen sitzen. Kauf mehr Terrassentische! ☀️' : 'Bei Sonne wollen viele draußen sitzen. Bau eine Terrasse! ☀️';
      case 'table': return 'Gäste warten am Eingang, weil kein Tisch frei ist. Kauf mehr Tische! 🪑';
      case 'big': return 'Große Gruppen brauchen eine Festtafel 🎂 (bei Einrichtung).';
      case 'kids': return 'Familien wünschen sich eine Spielecke für die Kinder. 🧸 (bei Deko)';
      case 'trend': {
        const t = G.trends.find(x => x.bad);
        return t ? `${t.emoji} ${t.name}: ${names(t.bad.filter(id => onMenu(G, id)))} mögen die Gäste gerade nicht. Nimm es ein paar Tage von der Karte (📖) oder biete etwas anderes an!` : 'Die Stimmung hat sich gedreht – schau, was gerade angesagt ist! 📢';
      }
    }
  }

  // ----- Laden -----
  const row = (icon, title, sub, right) => `<div class="row"><span class="ri">${icon}</span><div class="rt"><b>${title}</b><small>${sub}</small></div>${right}</div>`;
  const buy = (act, cost, label = 'Kaufen') => `<button class="buy" data-a="${act}" data-cost="${cost}">${label}<b>${fmt(cost)}</b></button>`;
  const done = (t = '✅') => `<span class="done">${t}</span>`;
  const locked = t => `<span class="locked">${t}</span>`;
  const bar = (p, color = barColor(p)) => `<div class="bar"><i style="width:${Math.min(100, Math.max(0, p))}%;background:${color}"></i></div>`;
  // Helfer für andere Bereiche (shop.js …)
  const mkH = () => ({ fmt, money, clock, esc, row, buy, done, locked, bar, stars, moodEmoji, modal, closeModal });

  const TABS = { einrichtung: '🪑 Einrichtung', karte: '📖 Speisekarte', team: '👥 Team', deko: '🌸 Deko', werbung: '📣 Werbung', filialen: '🏙️ Filialen' };

  function shopEinrichtung(b) {
    const nIn = count(b, 'in'), nOut = count(b, 'out');
    let h = `<h3>🪑 Tische</h3><p class="hint">An jedem Tisch hat eine Gruppe (bis 4 Personen) Platz. Mehr Tische = mehr Gäste, aber etwas mehr Miete.</p>`;
    const nBig = count(b, 'big');
    h += row('🪑', `Tisch drinnen (${nIn}/${maxIn(b)})`, '+5 € Miete pro Tag', nIn < maxIn(b) ? buy('buyTable|in', tableCost(b, 'in')) : done(b.up.anbau2 ? 'voll' : 'voll – bau an!'));
    h += b.terrace
      ? row('⛱️', `Terrassentisch (${nOut}/${maxOut(b)})`, 'Bei Regen geschlossen · +3 € Miete', nOut < maxOut(b) ? buy('buyTable|out', tableCost(b, 'out')) : done('voll'))
      : row('🌳', 'Terrasse bauen', 'Gäste sitzen gern draußen in der Sonne · +10 € Miete', buy('buyTerrace', terraceCost(b), 'Bauen'));
    h += row('🎂', `Festtafel (${nBig}/${MAX_BIG})`, 'Für Geburtstagsfeiern mit 5–8 Gästen · +8 € Miete', nBig < MAX_BIG ? buy('buyTable|big', tableCost(b, 'big')) : done('voll'));
    h += `<h3>🏗️ Ausbau</h3><p class="hint">Gilt nur für diese Filiale.${b.site ? ` In dieser Lage kostet alles ${Math.round((lage(b) - 1) * 100)} % mehr.` : ''}</p>`;
    for (const [id, u] of Object.entries(UPGRADES)) {
      const right = b.up[id] ? done() : u.needs && !u.needs(b) ? locked('🔒 ' + u.needText) : buy('buyUpgrade|' + id, at(b, u.cost), 'Bauen');
      h += row(u.emoji, u.name, u.text, right);
    }
    h += `<h3>🔧 Küchengeräte</h3><p class="hint">Neue Geräte brauchst du für neue Rezepte. Sie kommen in alle Filialen.</p>`;
    for (const [id, e] of Object.entries(EQUIP)) {
      const dishes = ITEMS.filter(i => i.req === id).map(i => i.emoji).join('');
      h += row(e.emoji, e.name, 'für ' + dishes, G.equip[id] ? done() : buy('buyEquip|' + id, e.cost));
    }
    return h;
  }

  function itemRow(it) {
    if (!G.recipes[it.id]) {
      const right = G.equip[it.req] ? buy('buyRecipe|' + it.id, it.recipe, 'Rezept') : locked(`braucht ${EQUIP[it.req].emoji} ${EQUIP[it.req].name}`);
      return row(it.emoji, it.name, `Normalpreis ${fmt(it.price)}` + (it.time ? ` · ${it.time} Min. Kochzeit` : ''), right);
    }
    const tag = (G.trends.some(t => t.bad?.includes(it.id)) ? ' 👎 gerade unbeliebt' : '') + (G.trends.some(t => t.good?.includes(it.id)) ? ' 🔥 angesagt' : '');
    if (G.off[it.id]) return row(it.emoji, it.name, 'Nicht auf der Karte' + tag, `<button class="toggle" data-a="toggleOff|${it.id}" title="wieder auf die Karte">AUS</button>`);
    const lv = G.prices[it.id] ?? 1;
    const lvBtns = LEVELS.map((l, i) => `<button class="lv ${l.cls} ${lv === i ? 'on' : ''}" data-a="price|${it.id}|${i}" title="${l.name}">${l.name}</button>`).join('');
    const star = it.kind === 'food' ? `<button class="star ${G.special === it.id ? 'on' : ''}" data-a="special|${it.id}" title="Tagesangebot: 30 % billiger, lockt mehr Gäste an">⭐</button>` : '';
    const off = `<button class="lv" data-a="toggleOff|${it.id}" title="von der Karte nehmen (Rezept bleibt)">🚫</button>`;
    return row(it.emoji, it.name, `Preis: <b>${fmt(priceOf(G, it.id))}</b>${G.special === it.id ? ' ⭐ Angebot!' : ''}${tag}`, `<div class="lvs">${lvBtns}${star}${off}</div>`);
  }

  function shopKarte() {
    let h = `<p class="hint">🟢 günstig = mehr Gäste kommen · 🔴 teuer = mehr Geld, aber sparsame Gäste sind unzufrieden. ⭐ = Tagesangebot (30 % billiger, lockt Gäste an). 🚫 = von der Karte nehmen, z. B. wenn es gerade unbeliebt ist 👎.</p>`;
    if (G.trends.length) h += G.trends.map(t => `<p class="hint">📢 <b>${t.emoji} ${t.name}:</b> ${esc(trendTitle(t))}</p>`).join('');
    for (const [c, info] of Object.entries(CULTURES)) {
      h += `<h3>${info.flag} ${info.name}</h3>` + ITEMS.filter(i => i.c === c && i.kind === 'food').map(itemRow).join('');
    }
    h += `<h3>🥤 Getränke</h3>` + ITEMS.filter(i => i.kind === 'drink').map(itemRow).join('');
    return h;
  }

  function shopTeam(b) {
    let h = `<p class="hint">Köche kochen 🍳, Kellner bedienen 🍽️. Adrian kann beides, aber nur eins nach dem anderen. Lohn wird jeden Abend bezahlt.</p>`;
    for (const role of ['koch', 'kellner']) {
      const s = STAFF[role], n = b.staff.filter(w => w.role === role).length;
      h += row(s.emoji, `${s.name} (${n})`, `Lohn ${fmt(s.wage)} pro Tag`,
        `<div class="lvs">${n ? `<button class="lv" data-a="fire|${role}">Entlassen</button>` : ''}${buy('hire|' + role, s.wage, 'Einstellen')}</div>`);
    }
    const c = dailyCosts(b);
    h += `<h3>💸 Kosten pro Tag (diese Filiale)</h3>
      <table class="costs"><tr><td>🏠 Miete & Strom</td><td>${fmt(c.rent)}</td></tr><tr><td>👥 Löhne</td><td>${fmt(c.wages)}</td></tr>
      <tr><td>📣 Werbung</td><td>${fmt(c.ads)}</td></tr><tr><th>Summe</th><th>${fmt(c.rent + c.wages + c.ads)}</th></tr></table>
      <p class="hint">Dazu kommen die Zutaten für jedes Gericht (ca. 30 % vom Normalpreis).</p>`;
    return h;
  }

  function shopDeko(b) {
    let h = `<p class="hint">Deko macht das Restaurant gemütlich: Es kommen mehr Gäste und sie sind zufriedener. Gemütlichkeit: <b>${decorScore(b)}</b> Punkte · die anspruchsvollsten Gäste hier wünschen sich bis zu <b>${Math.round(12 * expectation(b))}</b>.</p>`;
    for (const [id, d] of Object.entries(DECOR)) h += row(d.emoji, d.name, `+${d.pts} Gemütlichkeit`, b.decor[id] ? done() : buy('buyDecor|' + id, at(b, d.cost)));
    return h;
  }

  function shopWerbung(b) {
    let h = `<p class="hint">Werbung lockt mehr Gäste an, kostet aber jeden Tag Geld. Lohnt sich nur, wenn genug Tische und Personal da sind!</p>`;
    for (const [id, a] of Object.entries(ADS)) {
      h += row(a.emoji, a.name, `+${Math.round(a.boost * 100)} % Gäste · ${fmt(a.cost)} pro Tag`,
        b.ads[id] ? `<button class="toggle on" data-a="toggleAd|${id}">AN</button>` : `<button class="toggle" data-a="toggleAd|${id}" data-cost="${a.cost}">AUS</button>`);
    }
    return h;
  }

  function shopFilialen() {
    let h = `<p class="hint">Eine neue Filiale startet mit 1 Tisch, 1 Koch und 1 Kellner. Speisekarte und Küchengeräte gelten überall. Alle Filialen verdienen gleichzeitig Geld! Aber: In besseren Lagen ist alles teurer und die Gäste sind anspruchsvoller.</p>`;
    SITES.forEach((s, i) => {
      const right = i < G.branches.length
        ? (i === view ? done('du bist hier') : `<button class="buy" data-a="view|${i}">Ansehen</button>`)
        : i === G.branches.length ? buy('buyBranch|' + i, s.cost, 'Eröffnen') : locked('🔒 erst die vorige');
      h += row(s.emoji, s.name, `${Math.round((s.f - 1) * 100) ? '+' + Math.round((s.f - 1) * 100) + ' % mehr Laufkundschaft' : 'Dein erstes Restaurant'}`, right);
    });
    return h;
  }

  function renderShop() {
    if (sec !== 'restaurant') {
      const tabs = UI().tabs(G);
      if (!tabs[tab]) tab = UI().defaultTab;
      patch($('tabs'), Object.entries(tabs).map(([k, l]) => `<button data-a="tab|${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join(''));
      const scroll = $('shop').scrollTop;
      patch($('shop'), UI().tab(G, view, tab, mkH()));
      $('shop').scrollTop = scroll;
      shopDirty = false;
      return;
    }
    const b = G.branches[view];
    patch($('tabs'), Object.entries(TABS).map(([k, l]) => `<button data-a="tab|${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join(''));
    const fn = { einrichtung: shopEinrichtung, karte: shopKarte, team: shopTeam, deko: shopDeko, werbung: shopWerbung, filialen: shopFilialen }[tab];
    const scroll = $('shop').scrollTop;
    patch($('shop'), fn(b));
    $('shop').scrollTop = scroll;
    shopDirty = false;
  }
  function updateAffordable() {
    document.querySelectorAll('[data-cost]').forEach(el => { el.disabled = wallet(G, sec) < +el.dataset.cost; });
  }

  // ----- Fenster -----
  function modal(html) { $('modal').innerHTML = `<div class="card">${html}</div>`; $('modal').hidden = false; calm(); }
  function closeModal() { $('modal').hidden = true; calm(); }
  // Pause, offenes Fenster oder Anmeldung: alle Animationen anhalten (spart Akku)
  function calm() { document.body.classList.toggle('still', !G || !G.speed || !$('modal').hidden); }

  function showSummary() {
    const s = G.summary, avg = s.happyN ? Math.round(s.happySum / s.happyN) : 0, w = WEATHER[s.weather];
    const line = (l, v, cls = '') => `<tr class="${cls}"><td>${l}</td><td>${v >= 0 ? '+' : '−'} ${fmt(Math.abs(v))}</td></tr>`;
    modal(`
      <h2>🌙 Tag ${s.day} ist vorbei!</h2>${Object.keys(s.sections || {}).length ? '<h3>🍽️ Restaurant</h3>' : ''}
      <p class="big-msg">${s.profit >= 0 ? '🎉 Super, du hast heute Gewinn gemacht!' : '😟 Heute hast du mehr ausgegeben als eingenommen.'}</p>
      <table class="costs">
        ${line('💶 Einnahmen von Gästen', s.revenue, 'plus')}
        ${line('🥕 Zutaten', -s.ingredients)}${line('🏠 Miete & Strom', -s.rent)}${line('👥 Löhne', -s.wages)}${line('📣 Werbung', -s.ads)}${s.tax ? line('🏛️ Steuern', -s.tax) : ''}
        <tr class="${s.profit >= 0 ? 'plus' : 'minus'} total"><th>${s.profit >= 0 ? 'Gewinn' : 'Verlust'}</th><th>${s.profit >= 0 ? '+' : '−'} ${fmt(Math.abs(s.profit))}</th></tr>
      </table>
      ${s.branches.length > 1 ? `<p class="hint">${s.branches.map(x => `${x.name}: ${x.profit >= 0 ? '+' : '−'}${money(Math.abs(x.profit))}`).join(' · ')}</p>` : ''}
      <div class="stats">
        <div class="stat"><span>Gäste</span><b>${s.guests}</b></div>
        <div class="stat"><span>Zufriedenheit</span><b>${moodEmoji(avg)} ${avg}%</b></div>
        <div class="stat"><span>Verpasst</span><b>${s.missed + s.left}</b></div>
      </div>
      ${Object.entries(s.sections || {}).map(([id, x]) => `<h3>${SECTIONS[id].emoji} ${x.title}</h3><table class="costs">
        ${line('💶 Einnahmen', x.revenue, 'plus')}${x.costs.map(([l, v]) => line(l, -v)).join('')}${x.tax ? line('🏛️ Steuern', -x.tax) : ''}
        <tr class="${x.profit >= 0 ? 'plus' : 'minus'} total"><th>${x.profit >= 0 ? 'Gewinn' : 'Verlust'}</th><th>${x.profit >= 0 ? '+' : '−'} ${fmt(Math.abs(x.profit))}</th></tr></table>
        ${(x.notes || []).map(n => `<p class="hint">${n}</p>`).join('')}`).join('')}
      ${s.unlocked === 'shop' ? '<p class="big-msg">🎉 Neu: Dein eigener Kiosk! Tipp oben auf 🛒 Laden.</p>' : ''}
      ${s.tax ? '<p class="hint">🏛️ Wer viel verdient, zahlt Steuern an die Stadt – für Schulen, Straßen und Spielplätze. Je mehr Gewinn, desto mehr Steuern.</p>' : ''}
      ${s.trendsNew.map(t => `<p>📢 <b>Neue Stimmung: ${t.emoji} ${t.name}</b><br><small>${esc(trendTitle(t))}</small></p>`).join('')}
      ${s.trendsEnded.map(t => `<p>👋 ${t.emoji} ${t.name} ist vorbei.</p>`).join('')}
      <p>Wetter morgen: <b>${w.emoji} ${w.name}</b>${s.weather === 'rain' ? ' – die Terrasse bleibt zu.' : ''}</p>
      <button class="go" data-a="nextDay">Nächster Tag ▶</button>`);
  }

  function showTransfer(msg = '') {
    const ids = secIds();
    if (!ids.includes(tf.from)) tf.from = 'restaurant';
    if (!ids.includes(tf.to) || tf.to === tf.from) tf.to = ids.find(id => id !== tf.from);
    const btns = k => ids.map(id => `<button class="kid ${tf[k] === id ? 'on' : ''}" data-a="${k === 'from' ? 'tfFrom' : 'tfTo'}|${id}">
      <span>${SECTIONS[id].emoji}</span>${SECTIONS[id].name}<small>${money(wallet(G, id))}</small></button>`).join('');
    modal(`<h2>💸 Geld umbuchen</h2><p class="hint">Jeder Bereich hat seine eigene Kasse. Hier schiebst du Geld von einer Kasse in die andere – das kostet nichts.</p>
      <h3>Von</h3><div class="kids tf">${btns('from')}</div><h3>An</h3><div class="kids tf">${btns('to')}</div>
      <div class="tfamt">${[50, 100, 500].map(n => `<button class="buy" data-a="transfer|${n}" ${wallet(G, tf.from) < n ? 'disabled' : ''}>${money(n)}</button>`).join('')}
        <button class="buy" data-a="transfer|all" ${wallet(G, tf.from) <= 0 ? 'disabled' : ''}>alles</button></div>
      <p class="big-msg tfmsg">${msg}</p><button class="go" data-a="close">Fertig ✅</button>`);
  }

  function showWelcome() {
    modal(`
      <h2>👨‍🍳 Willkommen in Adrians Restaurant!</h2>
      <p>Du hast ein kleines Restaurant mit <b>einem Tisch</b>. Mach daraus das beste Restaurant der Stadt!</p>
      <ol class="steps">
        <li>🚶 <b>Gäste kommen</b> und haben Wünsche 💭 – Essen aus einem Land, ein Getränk, schnelle Bedienung …</li>
        <li>💶 <b>Sie bezahlen</b> für Essen und Getränke.</li>
        <li>💸 <b>Am Abend</b> zahlst du Miete, Löhne und Werbung. Du musst mehr einnehmen als ausgeben!</li>
        <li>🛒 <b>Mit dem Gewinn</b> kaufst du Tische, Rezepte, Deko, stellst Personal ein und eröffnest Filialen.</li>
      </ol>
      <p>😊 Je mehr Wünsche du erfüllst, desto glücklicher sind die Gäste – und desto mehr kommen wieder!</p>
      <p>🎓 Oben stehen kleine <b>Aufgaben</b>, die dir alles Schritt für Schritt zeigen.</p>
      <button class="go" data-a="close">Los geht's! ▶</button>`);
  }

  // ----- Kinder-Profile & Login -----
  // Profile auf diesem Gerät: [{name, avatar, salt, hash}]. Der Geheimcode prüft der Server (Cloudflare),
  // lokal nur zur schnellen Anmeldung. Spielstand pro Kind lokal + in der Cloud, der neuere gewinnt.
  const AVATARS = ['🧒', '👦', '👧', '🧑', '👱', '👩‍🦰', '🦸', '🧙', '🧑‍🚀', '🐱', '🐶', '🦊', '🐼', '🐸', '🦄', '🐯'];
  let ME = null, L = { screen: 'pick', msg: '' }, cloudStatus = '', loopStarted = false;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* privat-Modus */ } },
  };
  const profiles = () => store.get(PROFILES_KEY, []);
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  async function pinHash(salt, pin) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  async function addProfile(name, avatar, pin) {
    const salt = crypto.randomUUID();
    const list = profiles().filter(p => nameKey(p.name) !== nameKey(name));
    list.push({ name, avatar, salt, hash: await pinHash(salt, pin) });
    store.set(PROFILES_KEY, list);
  }
  async function api(action, body) {
    const r = await fetch(API_URL + action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: r.status, data: await r.json().catch(() => null) };
  }
  function apiError(res) {
    if (res.status === 401) return `❌ Falscher Code. Noch ${res.data.triesLeft} Versuche.`;
    if (res.status === 423) return `🔒 Zu viele falsche Versuche. Warte ${res.data.retryMin} Minuten.`;
    if (res.status === 404) return '🤔 Kein Kind mit diesem Namen gefunden. Richtig geschrieben?';
    return '⚠️ Etwas ist schiefgegangen. Probier es nochmal.';
  }

  function save() { if (G && ME) store.set(SAVE_PREFIX + nameKey(ME.name), JSON.parse(serialize(G))); }
  async function cloudPush(keepalive = false) {
    if (!G || !ME) return;
    try {
      const r = await fetch(API_URL + 'save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive,
        body: JSON.stringify({ name: ME.name, pin: ME.pin, save: JSON.parse(serialize(G)) }) });
      cloudStatus = r.ok ? '☁️ gespeichert ' + new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '⚠️ Cloud-Fehler';
    } catch (e) { cloudStatus = '📴 offline'; }
    if ($('cloudStatus')) $('cloudStatus').textContent = cloudStatus;
  }
  function useNewer(remote) { // ersetzt G, wenn der Cloud-Stand neuer ist
    if (remote && remote.savedAt > (G.savedAt || 0)) { G = deserialize(JSON.stringify(remote)); resetUI(); save(); shopDirty = true; render(); }
  }

  function startGame(name, avatar, pin, remote) {
    ME = { name, avatar, pin };
    const local = store.get(SAVE_PREFIX + nameKey(name), null);
    const best = [local, remote].filter(Boolean).sort((a, b) => b.savedAt - a.savedAt)[0];
    G = best ? deserialize(JSON.stringify(best)) : newGame();
    resetUI(); shopDirty = true; cloudStatus = '';
    $('login').hidden = true;
    if (!best) showWelcome();
    save(); render();
    if (!loopStarted) { loopStarted = true; setInterval(tick, 250); }
  }
  function logout() {
    save(); cloudPush(true);
    G = null; ME = null; closeModal();
    L = { screen: 'pick', msg: '' }; renderLogin();
  }

  const pad = () => `
    <div class="dots">${[0, 1, 2, 3].map(i => `<span class="${i < (L.pin || '').length ? 'on' : ''}"></span>`).join('')}</div>
    <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-l="key|${n}">${n}</button>`).join('')}
      <button data-l="key|del" title="löschen">⌫</button><button data-l="key|0">0</button><span></span></div>`;
  const back = `<button class="link" data-l="back">← zurück</button>`;
  function renderLogin() {
    const el = $('login'); el.hidden = false;
    const msg = L.msg ? `<p class="lmsg">${L.msg}</p>` : '';
    const busy = L.busy ? '<p class="hint">⏳ einen Moment …</p>' : '';
    let h;
    if (L.screen === 'pick') {
      h = `<h1>🍽️ Adrians Restaurant</h1><h2>Wer spielt heute?</h2>
        <div class="kids">${profiles().map((p, i) => `<button class="kid" data-l="choose|${i}"><span>${p.avatar}</span>${esc(p.name)}</button>`).join('')}
          <button class="kid new" data-l="new"><span>➕</span>Neues Kind</button></div>
        <button class="link" data-l="remote">📲 Ich habe schon ein Restaurant auf einem anderen Gerät</button>`;
    } else if (L.screen === 'pin' || L.screen === 'remotePin') {
      h = `<div class="who"><span>${L.avatar || '🔑'}</span>${esc(L.name)}</div><h2>Gib deinen Geheimcode ein</h2>${pad()}${msg}${busy}${back}`;
    } else if (L.screen === 'new') {
      h = `<h2>👋 Wie heißt du?</h2>
        <input id="nameIn" maxlength="16" placeholder="Dein Name" value="${esc(L.name || '')}" autocomplete="off">
        <h3>Such dir ein Bild aus:</h3>
        <div class="avatars">${AVATARS.map(a => `<button class="${a === L.avatar ? 'on' : ''}" data-l="avatar|${a}">${a}</button>`).join('')}</div>
        ${msg}<button class="go" data-l="newNext">Weiter ▶</button>${back}`;
    } else if (L.screen === 'newPin' || L.screen === 'newPin2') {
      h = `<div class="who"><span>${L.avatar}</span>${esc(L.name)}</div>
        <h2>${L.screen === 'newPin' ? '🔑 Denk dir einen Geheimcode aus' : '🔁 Nochmal zur Kontrolle'}</h2>
        <p class="hint">${L.screen === 'newPin' ? '4 Zahlen. Merk sie dir gut – oder sag sie Mama oder Papa! Damit kommst du später wieder in dein Restaurant.' : 'Gib den gleichen Code nochmal ein.'}</p>
        ${pad()}${msg}${busy}${back}`;
    } else if (L.screen === 'remote') {
      h = `<h2>📲 Wie heißt dein Restaurant-Kind?</h2>
        <p class="hint">Genau so, wie du es auf dem anderen Gerät angelegt hast.</p>
        <input id="nameIn" maxlength="16" placeholder="Dein Name" value="${esc(L.name || '')}" autocomplete="off">
        ${msg}<button class="go" data-l="remoteNext">Weiter ▶</button>${back}`;
    }
    el.innerHTML = `<div class="lcard">${h}</div>`;
    const inp = $('nameIn'); if (inp) inp.focus();
  }

  async function pinComplete() {
    const pin = L.pin;
    if (L.screen === 'pin') {
      const p = profiles()[L.idx];
      if (await pinHash(p.salt, pin) !== p.hash) { L.pin = ''; L.msg = '❌ Falscher Code. Probier es nochmal!'; return renderLogin(); }
      startGame(p.name, p.avatar, pin, null);
      api('login', { name: p.name, pin }).then(r => { if (r.status === 200) useNewer(r.data.save); }).catch(() => {});
    } else if (L.screen === 'remotePin') {
      L.busy = true; renderLogin();
      try {
        const r = await api('login', { name: L.name, pin });
        L.busy = false;
        if (r.status !== 200) { L.pin = ''; L.msg = apiError(r); return renderLogin(); }
        await addProfile(r.data.name, r.data.avatar, pin);
        startGame(r.data.name, r.data.avatar, pin, r.data.save);
      } catch (e) { L.busy = false; L.pin = ''; L.msg = '📴 Keine Internetverbindung.'; renderLogin(); }
    } else if (L.screen === 'newPin') {
      L.first = pin; L.pin = ''; L.msg = ''; L.screen = 'newPin2'; renderLogin();
    } else if (L.screen === 'newPin2') {
      if (pin !== L.first) { L.pin = ''; L.first = ''; L.msg = '❌ Die Codes sind nicht gleich. Denk dir nochmal einen aus!'; L.screen = 'newPin'; return renderLogin(); }
      const first = !profiles().length;
      const legacy = first ? store.get(SAVE_KEY, null) : null; // alter Spielstand von vor den Profilen
      L.busy = true; renderLogin();
      try {
        const r = await api('create', { name: L.name, pin, avatar: L.avatar, save: legacy });
        L.busy = false;
        if (r.status === 409) { L.pin = ''; L.msg = `😮 „${esc(L.name)}“ gibt es schon. Nimm z. B. „${esc(L.name)} 2“ oder hänge deinen Nachnamen an.`; L.screen = 'new'; return renderLogin(); }
        if (r.status !== 201) { L.pin = ''; L.msg = '⚠️ Das hat nicht geklappt. Probier es nochmal.'; return renderLogin(); }
        await addProfile(r.data.name, r.data.avatar, pin);
        if (legacy) { store.set(SAVE_PREFIX + nameKey(r.data.name), legacy); try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem('adrians-restaurant-code'); } catch (e) { /* egal */ } }
        startGame(r.data.name, r.data.avatar, pin, null);
      } catch (e) { L.busy = false; L.pin = ''; L.msg = '📴 Keine Internetverbindung. Zum Anlegen braucht man Internet.'; renderLogin(); }
    }
  }

  function loginAction(act, arg) {
    if (L.busy) return;
    const inp = $('nameIn'); if (inp) L.name = inp.value.trim().replace(/\s+/g, ' ');
    if (act === 'choose') { const p = profiles()[+arg]; L = { screen: 'pin', idx: +arg, name: p.name, avatar: p.avatar, pin: '', msg: '' }; }
    else if (act === 'new') L = { screen: 'new', name: '', avatar: AVATARS[0], msg: '' };
    else if (act === 'remote') L = { screen: 'remote', name: '', msg: '' };
    else if (act === 'back') L = { screen: L.screen === 'newPin2' ? 'newPin' : L.screen === 'newPin' ? 'new' : L.screen === 'remotePin' ? 'remote' : 'pick', name: L.name, avatar: L.avatar, idx: L.idx, pin: '', msg: '' };
    else if (act === 'avatar') L.avatar = arg;
    else if (act === 'newNext' || act === 'remoteNext') {
      if (!NAME_RE.test(L.name)) { L.msg = '✏️ Der Name braucht 2 bis 16 Buchstaben oder Zahlen.'; return renderLogin(); }
      if (act === 'newNext' && profiles().some(p => nameKey(p.name) === nameKey(L.name))) { L.msg = '😮 Dieses Kind gibt es auf diesem Gerät schon. Geh zurück und tipp drauf!'; return renderLogin(); }
      Object.assign(L, { screen: act === 'newNext' ? 'newPin' : 'remotePin', pin: '', msg: '' });
    } else if (act === 'key') {
      L.pin = arg === 'del' ? (L.pin || '').slice(0, -1) : ((L.pin || '') + arg).slice(0, 4);
      if (L.pin.length === 4) { renderLogin(); return pinComplete(); }
    }
    renderLogin();
  }
  $('login').addEventListener('click', e => {
    const el = e.target.closest('[data-l]');
    if (el) { const [a, arg] = el.dataset.l.split('|'); loginAction(a, arg); }
  });
  document.addEventListener('keydown', e => {
    if ($('login').hidden || e.target.tagName === 'INPUT') {
      if (e.key === 'Enter' && e.target.id === 'nameIn') loginAction(L.screen === 'new' ? 'newNext' : 'remoteNext');
      return;
    }
    if (!/^(pin|remotePin|newPin|newPin2)$/.test(L.screen)) return;
    if (/^\d$/.test(e.key)) loginAction('key', e.key);
    else if (e.key === 'Backspace') loginAction('key', 'del');
  });

  // ----- Klicks -----
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]');
    if (!el || el.disabled || !G) return;
    const [act, ...args] = el.dataset.a.split('|');
    const b = G.branches[view];
    if (act === 'sec') switchSec(args[0]);
    else if (act === 'transferOpen') return showTransfer();
    else if (act === 'tfFrom' || act === 'tfTo') { // gleiche Kasse auf beiden Seiten → tauschen
      const k = act === 'tfFrom' ? 'from' : 'to', o = k === 'from' ? 'to' : 'from';
      if (tf[o] === args[0]) tf[o] = tf[k];
      tf[k] = args[0]; return showTransfer();
    }
    else if (act === 'transfer') { const n = transfer(G, tf.from, tf.to, args[0]); save(); render(); return showTransfer(n ? `✅ ${money(n)} von ${SECTIONS[tf.from].emoji} nach ${SECTIONS[tf.to].emoji} gebucht!` : ''); }
    else if (act === 'speed') G.speed = +args[0];
    else if (act === 'view') { view = +args[0]; }
    else if (act === 'tab') tab = args[0];
    else if (act === 'nextDay') { G.summary = null; closeModal(); }
    else if (act === 'close') closeModal();
    else if (act === 'guideOff' || act === 'guideOn') { G.guide[sec].off = act === 'guideOff'; save(); if (act === 'guideOn') { render(); $('guide').scrollIntoView({ block: 'nearest' }); } }
    else if (act === 'guideShow') { // Reiter öffnen und zum richtigen Knopf scrollen
      const q = guideCheck(G, sec); if (!q?.task) return;
      if (q.task.tab) tab = q.task.tab;
      shopDirty = true; render();
      const el = q.at && (document.querySelector(`:is(${q.at}):not(:disabled)`) || document.querySelector(q.at));
      return void (el || $('tabs')).scrollIntoView({ block: 'center' });
    }
    else if (act === 'music') MUSIC.toggle();
    else if (act === 'logout') return logout();
    else if (act === 'reset') { if (confirm('Wirklich ganz von vorne anfangen? Alles geht verloren!')) { G = newGame(); resetUI(); save(); cloudPush(); showWelcome(); } }
    else if (sec !== 'restaurant' && SECTIONS[sec].actions[act]) { SECTIONS[sec].actions[act](G, view, ...args); save(); if (act === 'buyStore') view = G.sections.shop.stores.length - 1; }
    else if (sec === 'restaurant' && ACTIONS[act]) { ACTIONS[act](G, b, ...args); save(); if (act === 'buyBranch') view = G.branches.length - 1; }
    shopDirty = true;
    render();
  });

  // ----- Aufgaben für Anfänger (guide.js) -----
  function renderGuide() {
    const q = guideCheck(G, sec), html = q ? guideHTML(q) : '', glow = q ? guideGlow(q) : '';
    $('guide').hidden = !html; patch($('guide'), html);
    $('guideOn').hidden = !q || !q.off || !q.task;
    if ($('guideGlow').textContent !== glow) $('guideGlow').textContent = glow;
  }

  // auto = vom Zeittakt: die große Straße dann nur alle 2 s neu malen (teuerstes Bild), nach Tippern sofort
  function render(auto = false) {
    const street = !auto || ticks % 8 === 0;
    calm(); renderTop();
    if (floorOf !== sec + view + G.day) { clearFloor(); floorOf = sec + view + G.day; }
    if (sec === 'restaurant') { const b = G.branches[view]; if (street) renderStreet(); renderFloor(); if (moveStaff(b)) renderFloor(); showFx(b); renderFeed(); }
    else { const H = mkH(); if (street) patch($('street'), UI().street(G, view, H)); setFloor(''); patch($('floor'), UI().floor(G, view, H)); patch($('feed'), UI().feed(G, view, H)); }
    if (shopDirty || (street && tab === 'waren')) renderShop(); // Waren: Bestand läuft mit, während Kunden einkaufen
    updateAffordable(); renderGuide();
  }

  function tick() {
    if (!G || document.hidden || !$('modal').hidden || !G.speed) return; // unsichtbar = Pause
    for (let i = 0; i < G.speed && !G.summary; i++) step(G);
    if (++ticks % 40 === 0) save();
    if (G.summary) { save(); cloudPush(); shopDirty = true; showSummary(); }
    render(!G.summary);
  }

  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); cloudPush(true); } });
  // Nicht im Bild (weggescrollt) → Animationen dort anhalten. Kein IntersectionObserver: der zwingt Chrome bei
  // laufenden Animationen zu 60 Durchläufen pro Sekunde (gemessen: 0,5 → 16 ms/s auf einer leeren Seite).
  let scrollEnd = 0;
  const checkSeen = () => { for (const id of ['street', 'floor']) { const r = $(id).getBoundingClientRect(); $(id).classList.toggle('asleep', r.bottom < 0 || r.top > innerHeight); } };
  const later = () => { clearTimeout(scrollEnd); scrollEnd = setTimeout(checkSeen, 150); };
  addEventListener('scroll', later, { passive: true, capture: true }); // capture: auch das Scrollen der Spalten
  addEventListener('resize', later);
  renderLogin();
}
