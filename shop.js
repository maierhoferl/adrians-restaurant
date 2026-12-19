'use strict';
// Adrians Markt – der Laden als eigener Spielbereich. Simulation oben, Darstellung unten (wie game.js).
// Alles steckt in einer Hülle, damit sich keine Namen mit game.js beißen.
(function (R) {
  const { SECTIONS, addMoney, taxOf, rnd, rint, pick, LAST_IN, SITES, CULTURES, LEVELS } = R;

  // ---------- Daten ----------
  const SHELF_CAP = 20, SPOIL = true;
  const CATS = {
    obst: { name: 'Obst & Gemüse', emoji: '🥦', cost: 0 },
    getraenke: { name: 'Getränke', emoji: '🧃', cost: 0 },
    brot: { name: 'Brot & Gebäck', emoji: '🍞', cost: 250 },
    milch: { name: 'Milchprodukte', emoji: '🥛', cost: 350, req: 'kuehl' },
    suess: { name: 'Süßes', emoji: '🍫', cost: 300 },
    kaese: { name: 'Käse & Wurst', emoji: '🧀', cost: 600, req: 'kuehl' },
    tk: { name: 'Tiefkühl', emoji: '❄️', cost: 900, req: 'truhe' },
    haushalt: { name: 'Haushalt', emoji: '🧴', cost: 500 },
    welt: { name: 'Spezialitäten der Welt', emoji: '🌍', cost: 1500 },
  };
  const FOOD = ['normal', 'bio', 'billig'], BRAND = ['normal', 'billig', 'marke'];
  // buy = Einkaufspreis beim Großhändler, price = Normalpreis im Laden, fresh = Tage haltbar, from = Herkunftsländer
  const GOODS = [
    { id: 'apfel', name: 'Äpfel', emoji: '🍎', cat: 'obst', buy: 0.5, price: 1, fresh: 7, vars: FOOD, from: ['it', 'at'] },
    { id: 'banane', name: 'Bananen', emoji: '🍌', cat: 'obst', buy: 0.4, price: 0.9, fresh: 4, vars: FOOD },
    { id: 'karotte', name: 'Karotten', emoji: '🥕', cat: 'obst', buy: 0.3, price: 0.7, fresh: 8, vars: FOOD },
    { id: 'tomate', name: 'Tomaten', emoji: '🍅', cat: 'obst', buy: 0.5, price: 1.1, fresh: 4, vars: FOOD, from: ['it', 'gr'] },
    { id: 'erdbeere', name: 'Erdbeeren', emoji: '🍓', cat: 'obst', buy: 1, price: 2.2, fresh: 3, vars: FOOD },
    { id: 'wasser', name: 'Wasser', emoji: '💧', cat: 'getraenke', buy: 0.3, price: 0.7, vars: BRAND, from: ['ch', 'fr'] },
    { id: 'saft', name: 'Apfelsaft', emoji: '🧃', cat: 'getraenke', buy: 0.6, price: 1.4, vars: ['normal', 'bio', 'marke'] },
    { id: 'limo', name: 'Limonade', emoji: '🥤', cat: 'getraenke', buy: 0.5, price: 1.2, vars: BRAND, from: ['us'] },
    { id: 'brot', name: 'Brot', emoji: '🍞', cat: 'brot', buy: 1, price: 2.4, fresh: 2, vars: FOOD },
    { id: 'semmel', name: 'Semmeln', emoji: '🥖', cat: 'brot', buy: 0.3, price: 0.7, fresh: 1, vars: FOOD, from: ['fr'] },
    { id: 'brezel', name: 'Brezeln', emoji: '🥨', cat: 'brot', buy: 0.3, price: 0.8, fresh: 2, vars: FOOD },
    { id: 'croissant', name: 'Croissants', emoji: '🥐', cat: 'brot', buy: 0.4, price: 1, fresh: 2, vars: FOOD, from: ['fr'] },
    { id: 'milch', name: 'Milch', emoji: '🥛', cat: 'milch', buy: 0.6, price: 1.3, fresh: 5, vars: FOOD, from: ['at', 'ch'] },
    { id: 'joghurt', name: 'Joghurt', emoji: '🥣', cat: 'milch', buy: 0.4, price: 0.9, fresh: 7, vars: FOOD, from: ['gr'] },
    { id: 'butter', name: 'Butter', emoji: '🧈', cat: 'milch', buy: 1, price: 2.2, fresh: 12, vars: FOOD },
    { id: 'eier', name: 'Eier', emoji: '🥚', cat: 'milch', buy: 1.2, price: 2.6, fresh: 12, vars: FOOD },
    { id: 'schoko', name: 'Schokolade', emoji: '🍫', cat: 'suess', buy: 0.6, price: 1.5, vars: BRAND, from: ['ch'] },
    { id: 'bonbon', name: 'Bonbons', emoji: '🍬', cat: 'suess', buy: 0.4, price: 1, vars: BRAND },
    { id: 'lolli', name: 'Lollis', emoji: '🍭', cat: 'suess', buy: 0.2, price: 0.6, vars: BRAND },
    { id: 'keks', name: 'Kekse', emoji: '🍪', cat: 'suess', buy: 0.7, price: 1.6, vars: BRAND },
    { id: 'donut', name: 'Donuts', emoji: '🍩', cat: 'suess', buy: 0.5, price: 1.3, fresh: 2, vars: ['normal'], from: ['us'] },
    { id: 'gouda', name: 'Käse', emoji: '🧀', cat: 'kaese', buy: 1.6, price: 3.6, fresh: 14, vars: FOOD, from: ['ch', 'fr'] },
    { id: 'wurst', name: 'Würstchen', emoji: '🌭', cat: 'kaese', buy: 1.2, price: 2.8, fresh: 6, vars: FOOD, from: ['at'] },
    { id: 'schinken', name: 'Schinken', emoji: '🥓', cat: 'kaese', buy: 1.5, price: 3.4, fresh: 6, vars: FOOD, from: ['it'] },
    { id: 'tkpizza', name: 'Tiefkühl-Pizza', emoji: '🍕', cat: 'tk', buy: 1.5, price: 3.5, vars: BRAND, from: ['it'] },
    { id: 'eis', name: 'Eis', emoji: '🍨', cat: 'tk', buy: 1.2, price: 3, vars: BRAND },
    { id: 'tkpommes', name: 'Tiefkühl-Pommes', emoji: '🍟', cat: 'tk', buy: 1, price: 2.4, vars: BRAND },
    { id: 'fisch', name: 'Fischstäbchen', emoji: '🐟', cat: 'tk', buy: 1.8, price: 4, vars: BRAND },
    { id: 'seife', name: 'Seife', emoji: '🧼', cat: 'haushalt', buy: 0.6, price: 1.6, vars: BRAND },
    { id: 'klopapier', name: 'Klopapier', emoji: '🧻', cat: 'haushalt', buy: 1.5, price: 3.5, vars: BRAND },
    { id: 'zahnpasta', name: 'Zahnpasta', emoji: '🪥', cat: 'haushalt', buy: 0.8, price: 2, vars: BRAND },
    { id: 'nudeln', name: 'Nudeln', emoji: '🍝', cat: 'welt', buy: 0.7, price: 1.8, vars: ['normal'], from: ['it'] },
    { id: 'tortilla', name: 'Tortillas', emoji: '🌮', cat: 'welt', buy: 1, price: 2.5, vars: ['normal'], from: ['mx'] },
    { id: 'reis', name: 'Sushi-Reis', emoji: '🍚', cat: 'welt', buy: 0.9, price: 2.2, vars: ['normal'], from: ['jp'] },
    { id: 'currypaste', name: 'Currypaste', emoji: '🍛', cat: 'welt', buy: 1.2, price: 3, vars: ['normal'], from: ['ind'] },
    { id: 'oliven', name: 'Oliven', emoji: '🫒', cat: 'welt', buy: 1, price: 2.6, vars: ['normal'], from: ['gr', 'tr'] },
  ];
  const GOOD = Object.fromEntries(GOODS.map(g => [g.id, g]));
  const VARIANTS = {
    normal: { name: '', mult: 1 },
    bio: { name: 'Bio', emoji: '🌱', mult: 1.5 },
    billig: { name: 'Billig', emoji: '🏷️', mult: 0.7 },
    marke: { name: 'Marke', emoji: '⭐', mult: 1.4 },
  };
  const ORIGIN_MULT = 1.2;
  const SHOP_LEVELS = [
    { name: 'Kiosk', emoji: '🏪', slots: 4, kassen: 1, rent: 10, pull: 1, cost: 0 },
    { name: 'kleiner Laden', emoji: '🏬', slots: 8, kassen: 2, rent: 25, pull: 1.6, cost: 600 },
    { name: 'Supermarkt', emoji: '🛒', slots: 14, kassen: 3, rent: 60, pull: 2.6, cost: 3000 },
    { name: 'Großmarkt', emoji: '🏢', slots: 20, kassen: 4, rent: 120, pull: 3.8, cost: 12000 },
  ];
  // Kunden pro Stunde: Spitze morgens und am späten Nachmittag
  const SHOP_CURVE = { 10: 1.3, 11: 1.2, 12: 0.9, 13: 0.7, 14: 0.6, 15: 0.8, 16: 1.3, 17: 1.6, 18: 1.4, 19: 0.9, 20: 0.5 };
  const BASE_ARRIVAL = 0.08;
  const SHOP_STAFF = {
    kassierer: { name: 'Kassierer', emoji: '🧑‍💼', wage: 30 },
    auffueller: { name: 'Regalauffüller', emoji: '📦', wage: 25 },
    fahrer: { name: 'Fahrer', emoji: '🚚', wage: 40 },
  };
  const PEOPLE = ['👩', '👨', '🧓', '👵', '👴', '🧒', '👧', '👦', '🧑', '👩‍🦱', '👨‍🦰', '👱‍♀️'];

  // SKU = "<ware>:<variante>", Variante ist normal/bio/billig/marke oder ein Land aus CULTURES.
  function skuInfo(sku) {
    const [id, v] = String(sku).split(':'), g = GOOD[id];
    if (!g) return null;
    const origin = g.from?.includes(v) ? CULTURES[v] : null;
    if (!origin && !g.vars.includes(v)) return null;
    const mult = origin ? ORIGIN_MULT : VARIANTS[v].mult;
    const tag = origin ? `aus ${origin.flag}` : VARIANTS[v].name ? `${VARIANTS[v].emoji} ${VARIANTS[v].name}` : '';
    return { good: g, variant: v, name: g.name + (tag ? ' ' + tag : ''), tag, emoji: g.emoji, buy: g.buy * mult, price: g.price * mult };
  }
  const skusOfGood = g => [...g.vars, ...(g.from || [])].map(v => g.id + ':' + v);
  const skusOf = shop => GOODS.filter(g => shop.cats[g.cat]).flatMap(skusOfGood);
  const owned = (shop, sku) => { const i = skuInfo(sku); return !!i && !!shop.cats[i.good.cat]; };
  const sellPrice = (shop, sku) => Math.round(skuInfo(sku).price * LEVELS[shop.prices[sku] ?? 1].m * 10) / 10;
  const spoiled = slot => SPOIL && slot.n > 0 && !!skuInfo(slot.sku)?.good.fresh && slot.age > skuInfo(slot.sku).good.fresh;
  const lageOf = st => 1 + 0.25 * st.site;
  const level = st => SHOP_LEVELS[st.level];
  const onShelves = (st, sku) => st.shelves.filter(s => s.sku === sku).reduce((a, s) => a + s.n, 0);
  const onOrder = (st, sku) => st.orders.filter(o => o.sku === sku).reduce((a, o) => a + o.n, 0);

  // ---------- Zustand ----------
  function newStore(site) {
    const st = {
      site, level: 0, stock: {}, orders: [], auto: {}, extras: {}, staff: [], rep: 0.6, feed: [],
      shelves: site === 0 ? ['apfel', 'banane', 'wasser'].map(id => ({ sku: id + ':normal', n: 12, age: 0 })) : [],
    };
    resetStoreDay(st);
    return st;
  }
  function resetStoreDay(st) {
    st.customers = []; st.lanes = [];
    st.today = { revenue: 0, buy: 0, customers: 0, sad: 0, happySum: 0, happyN: 0, missing: {}, delivered: false };
  }
  function newShop() {
    return { money: 100, cats: { obst: true, getraenke: true }, prices: {}, stores: [newStore(0)], boxes: 0, boxLeft: 0, autoBoxes: 0,
      lager: null, trucks: 0, trips: [], routes: [], introSeen: false };
  }
  const RUNTIME = ['customers', 'lanes', 'today'];
  function load(saved) {
    const shop = { ...newShop(), ...saved };
    const keep = sku => owned(shop, sku);
    const clean = obj => Object.fromEntries(Object.entries(obj || {}).filter(([k]) => keep(k)));
    shop.stores = (saved.stores || []).map(x => {
      const st = { ...newStore(x.site), ...x };
      st.shelves = (st.shelves || []).filter(s => keep(s.sku));
      st.stock = clean(st.stock); st.auto = clean(st.auto);
      st.orders = (st.orders || []).filter(o => keep(o.sku));
      resetStoreDay(st);
      return st;
    });
    if (!shop.stores.length) shop.stores = [newStore(0)];
    return shop;
  }
  const S = game => game.sections.shop;

  // ---------- Kunden ----------
  function makeWish(shop) {
    const ownedCats = Object.keys(CATS).filter(c => shop.cats[c]), other = Object.keys(CATS).filter(c => !shop.cats[c]);
    const cat = other.length && rnd() < 0.3 ? pick(other) : pick(ownedCats);
    const goods = GOODS.filter(g => g.cat === cat), r = rnd();
    if (r < 0.35) return { cat };
    const g = pick(goods);
    if (r < 0.8) return { good: g.id };
    return { good: g.id, variant: pick(skusOfGood(g)).split(':')[1] };
  }
  function wishLabel(w) {
    if (w.cat) return { icon: CATS[w.cat].emoji, text: 'Etwas aus ' + CATS[w.cat].name };
    const i = skuInfo(w.good + ':' + (w.variant || 'normal')) || skuInfo(w.good + ':' + GOOD[w.good].vars[0]);
    return { icon: GOOD[w.good].emoji + (w.variant && w.variant !== 'normal' ? (CULTURES[w.variant]?.flag || VARIANTS[w.variant].emoji) : ''), text: w.variant ? i.name : GOOD[w.good].name };
  }
  const matches = (w, sku) => { const i = skuInfo(sku); return w.cat ? i.good.cat === w.cat : i.good.id === w.good && (!w.variant || i.variant === w.variant); };

  function arrive(shop, st, game) {
    const extra = 1 + (st.extras.ofen ? 0.1 : 0) + (st.extras.parkplatz ? 0.15 : 0) + (st.extras.prospekt ? 0.2 : 0);
    const p = (SHOP_CURVE[Math.floor(game.t / 60)] || 0) * BASE_ARRIVAL * (0.5 + st.rep) * level(st).pull * SITES[st.site].f * extra;
    if (rnd() >= p) return;
    const n = rint(1, 2) + (st.extras.wagen ? rint(0, 2) : 0);
    st.customers.push({ people: pick(PEOPLE), wishes: Array.from({ length: n }, () => makeWish(shop)), state: 'shopping', t: rint(2, 5),
      patience: rint(20, 40), wait: 0, basket: [], tol: pick([0.8, 1, 1, 1.25]) });
  }

  function shopFor(shop, st, c) {
    for (const w of c.wishes) {
      const slots = st.shelves.filter(s => s.n > 0 && !spoiled(s) && matches(w, s.sku));
      w.ok = slots.length > 0;
      if (!w.ok) { const cat = w.cat || GOOD[w.good].cat; if (!shop.cats[cat]) st.today.missing[cat] = (st.today.missing[cat] || 0) + 1; continue; }
      const s = pick(slots); s.n--;
      c.basket.push({ sku: s.sku, price: sellPrice(shop, s.sku) });
    }
    if (!c.basket.length) return leave(shop, st, c, false);
    c.state = 'queue';
    const lanes = activeLanes(st);
    const lane = lanes.reduce((a, l) => (l.q.length < a.q.length ? l : a), lanes[0]);
    lane.q.push(c);
  }
  // Kasse 0 macht der Chef (langsam), jede Kasse mit Kassierer geht schneller.
  function activeLanes(st) {
    const k = st.staff.filter(w => w.role === 'kassierer').length, n = Math.max(1, Math.min(level(st).kassen, k));
    while (st.lanes.length < n) st.lanes.push({ q: [], left: 0 });
    return st.lanes.slice(0, n).map(l => Object.assign(l, { speed: k ? 2 : 3 }));
  }

  function happinessOf(c, paid) {
    const ws = c.wishes.map(w => ({ ...wishLabel(w), ok: !!w.ok }));
    ws.push({ icon: '⏱️', text: 'Schnell an der Kasse', ok: paid && c.wait <= c.patience });
    if (c.basket.length) {
      const avg = c.basket.reduce((a, b) => a + b.price / skuInfo(b.sku).price, 0) / c.basket.length;
      ws.push({ icon: '💶', text: c.tol < 1 ? 'Günstige Preise' : 'Faire Preise', ok: avg <= c.tol + 0.05 });
    }
    return { ws, h: Math.round(ws.filter(w => w.ok).length / ws.length * 100) };
  }
  function leave(shop, st, c, paid) {
    st.customers = st.customers.filter(x => x !== c);
    for (const l of st.lanes) l.q = l.q.filter(x => x !== c);
    if (!paid) for (const b of c.basket) { const s = st.shelves.find(x => x.sku === b.sku); if (s) s.n++; else st.stock[b.sku] = (st.stock[b.sku] || 0) + 1; }
    const { ws, h } = happinessOf(c, paid);
    const bill = paid ? Math.round(c.basket.reduce((a, b) => a + b.price, 0) * 10) / 10 : 0;
    if (paid) { addMoney(SHOP_GAME, 'shop', bill); st.today.revenue += bill; SHOP.onFx?.('pay', shop.stores.indexOf(st)); } else { st.today.sad++; SHOP.onFx?.('sad', shop.stores.indexOf(st)); }
    st.today.customers++;
    st.rep += (h / 100 - st.rep) * 0.04; st.today.happySum += h; st.today.happyN++;
    const miss = ws.find(w => !w.ok);
    const text = !paid && !c.basket.length ? `Keine ${miss ? miss.text : 'Ware'} da! 😞` : !paid ? 'Die Schlange war viel zu lang! 😤'
      : h >= 90 ? 'Alles gefunden! 😍' : h >= 70 ? 'Prima Laden!' : h >= 50 ? 'Ganz okay.' : `Schade, ${miss.text} fehlte.`;
    st.feed.unshift({ people: c.people, h, text, wishes: ws, bill });
    st.feed.length = Math.min(st.feed.length, 30);
  }
  let SHOP_GAME = null; // ponytail: Spiel für leave() während step/endDay – spart den Parameter durch alle Funktionen

  function stepStore(shop, st, game) {
    if (game.t < LAST_IN) arrive(shop, st, game);
    for (const c of [...st.customers]) if (c.state === 'shopping' && --c.t <= 0) shopFor(shop, st, c);
    for (const l of activeLanes(st)) {
      for (const c of l.q.slice(1)) if (++c.wait > c.patience) leave(shop, st, c, false);
      const c = l.q[0];
      if (!c) continue;
      if (!l.left) l.left = l.speed;
      if (--l.left <= 0) { l.left = 0; leave(shop, st, c, true); }
    }
  }

  // ---------- Tagesende ----------
  function endDay(game) {
    const shop = S(game);
    SHOP_GAME = game;
    let revenue = 0, buy = 0, rent = 0, wages = 0, missing = {};
    for (const st of shop.stores) {
      for (const c of [...st.customers]) { st.customers = st.customers.filter(x => x !== c); }
      revenue += st.today.revenue; buy += st.today.buy;
      rent += Math.round(level(st).rent * lageOf(st));
      wages += st.staff.reduce((a, w) => a + SHOP_STAFF[w.role].wage, 0);
      for (const [c, n] of Object.entries(st.today.missing)) missing[c] = (missing[c] || 0) + n;
      for (const o of st.orders) st.stock[o.sku] = (st.stock[o.sku] || 0) + o.n;
      const delivered = st.orders.length > 0;
      st.orders = [];
      resetStoreDay(st);
      st.today.delivered = delivered;
    }
    const before = revenue - buy - rent - wages, tax = taxOf(before);
    shop.money -= rent + wages + tax;
    const top = Object.entries(missing).sort((a, b) => b[1] - a[1])[0];
    return { title: 'Adrians Markt', revenue, costs: [['📦 Einkauf', buy], ['🏠 Miete & Strom', rent], ['👥 Löhne', wages]], tax, profit: before - tax,
      notes: top && top[1] >= 3 ? [`💡 ${top[1]} Kunden wollten ${CATS[top[0]].emoji} ${CATS[top[0]].name} – das hast du noch nicht!`] : [] };
  }

  // ---------- Aktionen ----------
  const spend = (shop, cost) => { if (shop.money < cost) return false; shop.money -= cost; return true; };
  const ACTIONS = {
    order(game, view, sku, n) {
      const shop = S(game), st = shop.stores[view];
      if (!st || !owned(shop, sku)) return;
      const want = n === 'fill' ? 2 * SHELF_CAP - (st.stock[sku] || 0) - onShelves(st, sku) - onOrder(st, sku) : +n;
      if (!(want > 0)) return;
      const cost = Math.round(skuInfo(sku).buy * want * 100) / 100;
      if (!spend(shop, cost)) return;
      st.orders.push({ sku, n: want }); st.today.buy += cost;
    },
    fill(game, view, i) {
      const st = S(game).stores[view], s = st?.shelves[+i];
      if (!s || spoiled(s)) return;
      const n = Math.min(SHELF_CAP - s.n, st.stock[s.sku] || 0);
      if (n <= 0) return;
      if (!s.n) s.age = 0; // ponytail: Alter pro Regal, nicht pro Stück – frisch nachgefüllt zählt erst, wenn es leer war
      s.n += n; st.stock[s.sku] -= n;
      if (!st.stock[s.sku]) delete st.stock[s.sku];
    },
    setShelf(game, view, i, sku) {
      const shop = S(game), st = shop.stores[view];
      i = +i;
      if (!st || !owned(shop, sku) || i < 0 || i > st.shelves.length || i >= level(st).slots) return;
      const old = st.shelves[i];
      if (old && old.n && !spoiled(old)) st.stock[old.sku] = (st.stock[old.sku] || 0) + old.n;
      st.shelves[i] = { sku, n: 0, age: 0 };
      ACTIONS.fill(game, view, i);
    },
    clearShelf(game, view, i) {
      const st = S(game).stores[view], s = st?.shelves[+i];
      if (!s) return;
      if (s.n && !spoiled(s)) st.stock[s.sku] = (st.stock[s.sku] || 0) + s.n;
      st.shelves.splice(+i, 1);
    },
    price(game, view, sku, lv) { if (owned(S(game), sku) && LEVELS[+lv]) S(game).prices[sku] = +lv; },
  };

  const SHOP = {
    id: 'shop', name: 'Laden', emoji: '🛒',
    create: () => newShop(),
    load: saved => load(saved || {}),
    step(game) { SHOP_GAME = game; const shop = S(game); for (const st of shop.stores) stepStore(shop, st, game); },
    busy: game => S(game).stores.some(st => st.customers.length > 0),
    endDay,
    actions: ACTIONS,
  };
  SECTIONS.shop = SHOP;

  const API = { SHOP, newShop, newStore, skuInfo, skusOf, skusOfGood, GOODS, GOOD, CATS, VARIANTS, SHOP_LEVELS, SHOP_STAFF, SHELF_CAP, spoiled, sellPrice, onShelves, onOrder, wishLabel };
  if (typeof module !== 'undefined') module.exports = API;

  // =====================================================================
  // ---------- Darstellung ----------
  // =====================================================================
  if (typeof document === 'undefined') return;
})(typeof module !== 'undefined' ? require('./game.js') : globalThis.GAME);
