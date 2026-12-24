'use strict';
// Adrians Markt – der Laden als eigener Spielbereich. Simulation oben, Darstellung unten (wie game.js).
// Alles steckt in einer Hülle, damit sich keine Namen mit game.js beißen.
(function (R) {
  const { SECTIONS, addMoney, taxOf, rnd, rint, pick, LAST_IN, SITES, CULTURES, LEVELS } = R;

  // ---------- Daten ----------
  const SHELF_CAP = 30, SPOIL = true;
  const BUY_FACTOR = 0.8; // Balance: Großhandelspreise insgesamt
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
    { name: 'kleiner Laden', emoji: '🏬', slots: 8, kassen: 2, rent: 25, pull: 1.6, cost: 450 },
    { name: 'Supermarkt', emoji: '🛒', slots: 14, kassen: 3, rent: 60, pull: 2.6, cost: 3000 },
    { name: 'Großmarkt', emoji: '🏢', slots: 20, kassen: 4, rent: 120, pull: 3.8, cost: 12000 },
  ];
  // Kunden pro Stunde: Spitze morgens und am späten Nachmittag
  const SHOP_CURVE = { 10: 1.3, 11: 1.2, 12: 0.9, 13: 0.7, 14: 0.6, 15: 0.8, 16: 1.3, 17: 1.6, 18: 1.4, 19: 0.9, 20: 0.5 };
  const BASE_ARRIVAL = 0.16;
  const SHOP_STAFF = {
    kassierer: { name: 'Kassierer', emoji: '🧑‍💼', wage: 30 },
    auffueller: { name: 'Regalauffüller', emoji: '📦', wage: 25 },
    fahrer: { name: 'Fahrer', emoji: '🚚', wage: 40 },
  };
  const EXTRAS = {
    kuehl: { name: 'Kühlregal', emoji: '🧊', cost: 400, rent: 3, text: 'Für Milch, Käse und Wurst' },
    truhe: { name: 'Tiefkühltruhe', emoji: '❄️', cost: 700, rent: 5, text: 'Für Eis, Pizza und Fischstäbchen' },
    wagen: { name: 'Einkaufswagen', emoji: '🛒', cost: 300, text: 'Kunden kaufen mehr auf einmal' },
    ofen: { name: 'Backofen', emoji: '🥖', cost: 900, rent: 5, text: 'Frisches Brot duftet: +10 % Kunden' },
    spielecke: { name: 'Kinder-Spielecke', emoji: '🧸', cost: 600, text: 'Kinder sind zufriedener' },
    pfand: { name: 'Pfandautomat', emoji: '♻️', cost: 500, text: 'Gut für die Umwelt: der Ruf steigt jeden Tag ein bisschen' },
    auto: { name: 'Auto-Bestellung', emoji: '🤖', cost: 800, needsLevel: 1, text: 'Bestellt jeden Abend selbst nach' },
    parkplatz: { name: 'Parkplatz', emoji: '🅿️', cost: 2500, rent: 15, needsLevel: 2, text: '+15 % Kunden' },
    prospekt: { name: 'Prospekte', emoji: '📰', cost: 0, daily: 15, toggle: true, text: '+20 % Kunden · 15 € pro Tag' },
  };
  // Zutaten-Kisten fürs Restaurant: eine Kiste deckt BOX_VALUE € Zutaten und verbraucht BOX_UNITS Stück Lebensmittel aus dem Vorrat.
  const BOX_VALUE = 30, BOX_UNITS = 3, BOX_DISCOUNT = 0.8;
  const STORE_COST = site => Math.round(SITES[site].cost * 0.6);
  // Was die Leute an jedem Standort besonders gern kaufen
  const SITE_LIKES = { 0: [], 1: ['getraenke', 'suess'], 2: ['brot', 'welt'], 3: ['tk', 'getraenke'], 4: ['kaese', 'milch'], 5: ['suess', 'getraenke'], 6: ['welt', 'haushalt'] };
  // Logistik: Lager beim Hauptplatz, LKWs fahren zu den Läden. Fahrzeit in Minuten.
  const LAGER_COST = 8000, TRUCK_COST = 3000, LAGER_DISCOUNT = 0.85, SHIP_SIZES = [10, 20, 40];
  const tripTime = (shop, to) => 30 + 20 * shop.stores[to].site;
  const freeTrucks = shop => shop.trucks - shop.trips.length;
  const KIDS = new Set(['🧒', '👧', '👦']);
  const PEOPLE = ['👩', '👨', '🧓', '👵', '👴', '🧒', '👧', '👦', '🧑', '👩‍🦱', '👨‍🦰', '👱‍♀️'];

  // SKU = "<ware>:<variante>", Variante ist normal/bio/billig/marke oder ein Land aus CULTURES.
  function skuInfo(sku) {
    const [id, v] = String(sku).split(':'), g = GOOD[id];
    if (!g) return null;
    const origin = g.from?.includes(v) ? CULTURES[v] : null;
    if (!origin && !g.vars.includes(v)) return null;
    const mult = origin ? ORIGIN_MULT : VARIANTS[v].mult;
    const tag = origin ? `aus ${origin.flag}` : VARIANTS[v].name ? `${VARIANTS[v].emoji} ${VARIANTS[v].name}` : '';
    return { good: g, variant: v, name: g.name + (tag ? ' ' + tag : ''), tag, emoji: g.emoji, buy: g.buy * mult * BUY_FACTOR, price: g.price * mult };
  }
  const skusOfGood = g => [...g.vars, ...(g.from || [])].map(v => g.id + ':' + v);
  const skusOf = shop => GOODS.filter(g => shop.cats[g.cat]).flatMap(skusOfGood);
  const owned = (shop, sku) => { const i = skuInfo(sku); return !!i && !!shop.cats[i.good.cat]; };
  const sellPrice = (shop, sku) => Math.round(skuInfo(sku).price * LEVELS[shop.prices[sku] ?? 1].m * 10) / 10;
  const spoiled = slot => SPOIL && slot.n > 0 && !!skuInfo(slot.sku)?.good.fresh && slot.age > skuInfo(slot.sku).good.fresh;
  // Tage, die frische Ware noch gut ist (0 = heute letzter Tag), sonst null. Gerade eingeräumte Ware (age 0) warnt nie, sonst blinkt jede Semmel.
  const expiresIn = slot => {
    const f = skuInfo(slot.sku)?.good.fresh, left = f - slot.age;
    return SPOIL && f && slot.n > 0 && slot.age > 0 && left >= 0 && left <= 1 ? left : null;
  };
  const lageOf = st => 1 + 0.25 * st.site;
  const level = st => SHOP_LEVELS[st.level];
  const onShelves = (st, sku) => st.shelves.filter(s => s.sku === sku).reduce((a, s) => a + s.n, 0);
  const onOrder = (st, sku) => st.orders.filter(o => o.sku === sku).reduce((a, o) => a + o.n, 0);

  // Express-Gebühr für eine bestellte Ware, ohne sku für alles zusammen (Mindestgebühr dann nur einmal).
  // place = Laden oder zentrales Lager (dort zählt der Rabatt k mit), beide haben stock und orders
  const EXPRESS_RATE = 0.3, EXPRESS_MIN = 2;
  const expressFee = (place, sku, k = 1) => {
    const value = place.orders.filter(o => !sku || o.sku === sku).reduce((a, o) => a + skuInfo(o.sku).buy * k * o.n, 0);
    return value ? Math.max(EXPRESS_MIN, Math.round(value * EXPRESS_RATE * 100) / 100) : 0;
  };

  // ---------- Zustand ----------
  function newStore(site) {
    const st = {
      site, level: 0, stock: {}, orders: [], auto: {}, extras: {}, staff: [], rep: 0.6, feed: [],
      shelves: ['apfel', 'banane', 'wasser'].map(id => ({ sku: id + ':normal', n: 12, age: 0 })),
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
      // Unbekanntes aus neueren/kaputten Spielständen weglassen, sonst stürzt die Anzeige ab
      st.extras = Object.fromEntries(Object.entries(st.extras || {}).filter(([k]) => EXTRAS[k]));
      st.staff = (st.staff || []).filter(w => SHOP_STAFF[w.role]);
      st.level = Math.min(SHOP_LEVELS.length - 1, Math.max(0, Math.floor(+st.level) || 0));
      resetStoreDay(st);
      return st;
    });
    if (!shop.stores.length) shop.stores = [newStore(0)];
    shop.prices = Object.fromEntries(Object.entries(shop.prices || {}).filter(([k, v]) => keep(k) && LEVELS[v]));
    if (shop.lager) shop.lager = { stock: clean(shop.lager.stock), orders: (shop.lager.orders || []).filter(o => keep(o.sku)) };
    shop.trips = (shop.trips || []).filter(t => keep(t.sku) && shop.stores[t.to]);
    shop.routes = (shop.routes || []).filter(r => keep(r.sku) && shop.stores[r.to]);
    return shop;
  }
  const S = game => game.sections.shop;

  // ---------- Kunden ----------
  // Wünsche: meist etwas, das es im Laden gibt (sonst wäre der Kiosk ein Frust-Laden), manchmal Neues als Anreiz zum Ausbau.
  function makeWish(shop, st) {
    const ownedCats = Object.keys(CATS).filter(c => shop.cats[c]), other = Object.keys(CATS).filter(c => !shop.cats[c]);
    const onShelf = [...new Set(st.shelves.map(x => skuInfo(x.sku).good.id))];
    const likes = SITE_LIKES[st.site] || [];
    if (likes.length && rnd() < 0.2) return { cat: pick(likes) }; // Standort-Vorliebe, auch wenn es die Ware noch nicht gibt
    const r = rnd();
    if (onShelf.length && r < 0.45) return { good: pick(onShelf) };
    if (r < 0.65) return { cat: pick(ownedCats) };
    if (r < 0.8 || !other.length) { const g = pick(GOODS.filter(x => shop.cats[x.cat])); return rnd() < 0.5 ? { good: g.id } : { good: g.id, variant: pick(skusOfGood(g)).split(':')[1] }; }
    const c = pick(other);
    return rnd() < 0.5 ? { cat: c } : { good: pick(GOODS.filter(x => x.cat === c)).id };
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
    st.customers.push({ people: pick(PEOPLE), wishes: Array.from({ length: n }, () => makeWish(shop, st)), state: 'shopping', t: rint(2, 5),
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
    // Kasse zu (Kassierer entlassen)? Die Schlange stellt sich an den offenen Kassen an.
    for (const l of st.lanes.slice(n)) while (l.q.length) st.lanes[st.lanes.indexOf(l) % n].q.push(l.q.shift());
    st.lanes.length = n;
    return st.lanes.map(l => Object.assign(l, { speed: k ? 2 : 3 }));
  }

  function happinessOf(st, c, paid) {
    const ws = c.wishes.map(w => ({ ...wishLabel(w), ok: !!w.ok }));
    if (KIDS.has(c.people)) ws.push({ icon: '🧸', text: 'Spielecke für Kinder', ok: !!st.extras.spielecke });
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
    const { ws, h } = happinessOf(st, c, paid);
    const bill = paid ? Math.round(c.basket.reduce((a, b) => a + b.price, 0) * 10) / 10 : 0;
    if (paid) { addMoney(SHOP_GAME, 'shop', bill); st.today.revenue += bill; SHOP.onFx?.('pay', shop.stores.indexOf(st)); } else { st.today.sad++; SHOP.onFx?.('sad', shop.stores.indexOf(st)); }
    st.today.customers++;
    // ponytail: viele Kunden pro Tag → kleinerer Schritt als im Restaurant (0.04)
    st.rep += (h / 100 - st.rep) * 0.015; st.today.happySum += h; st.today.happyN++;
    const miss = ws.find(w => !w.ok);
    const text = !paid && !c.basket.length ? `Keine ${miss ? miss.text : 'Ware'} da! 😞` : !paid ? 'Die Schlange war viel zu lang! 😤'
      : h >= 90 ? 'Alles gefunden! 😍' : h >= 70 ? 'Prima Laden!' : h >= 50 ? 'Ganz okay.' : `Schade, ${miss.text} fehlte.`;
    st.feed.unshift({ people: c.people, h, text, wishes: ws, bill });
    st.feed.length = Math.min(st.feed.length, 30);
  }
  let SHOP_GAME = null; // ponytail: Spiel für leave() während step/endDay – spart den Parameter durch alle Funktionen

  function stepStore(shop, st, game) {
    if (game.t < LAST_IN) arrive(shop, st, game);
    // Jeder Auffüller räumt pro Minute ein fast leeres Regal aus dem Vorrat nach
    for (const w of st.staff) if (w.role === 'auffueller') {
      const i = st.shelves.findIndex(x => x.n < 5 && !spoiled(x) && st.stock[x.sku] > 0);
      if (i >= 0) fillShelf(st, i);
    }
    for (const c of [...st.customers]) if (c.state === 'shopping' && --c.t <= 0) shopFor(shop, st, c);
    for (const l of activeLanes(st)) {
      for (const c of l.q.slice(1)) if (++c.wait > c.patience) leave(shop, st, c, false);
      const c = l.q[0];
      if (!c) continue;
      if (!l.left) l.left = l.speed;
      if (--l.left <= 0) { l.left = 0; leave(shop, st, c, true); }
    }
  }

  // ---------- Logistik ----------
  function ship(shop, to, sku, n) {
    const have = shop.lager?.stock[sku] || 0;
    n = Math.min(n, have);
    if (!shop.stores[to] || n <= 0 || freeTrucks(shop) <= 0) return false;
    shop.lager.stock[sku] -= n;
    if (!shop.lager.stock[sku]) delete shop.lager.stock[sku];
    const t = tripTime(shop, to);
    shop.trips.push({ to, sku, n, left: t, total: t });
    return true;
  }
  function stepTrucks(shop, game) {
    for (const tr of [...shop.trips]) if (--tr.left <= 0) {
      const st = shop.stores[tr.to];
      st.stock[tr.sku] = (st.stock[tr.sku] || 0) + tr.n;
      shop.trips = shop.trips.filter(x => x !== tr);
      SHOP.onFx?.('arrive', tr.to);
    }
    if (game.t % 60 === 0) for (const r of shop.routes) { // Daueraufträge einmal pro Stunde
      const st = shop.stores[r.to], inTruck = shop.trips.filter(x => x.to === r.to && x.sku === r.sku).reduce((a, x) => a + x.n, 0);
      if (st && (st.stock[r.sku] || 0) + onShelves(st, r.sku) + inTruck < r.min) ship(shop, r.to, r.sku, 20);
    }
  }

  // ---------- Tagesende ----------
  function endDay(game) {
    const shop = S(game);
    SHOP_GAME = game;
    let revenue = 0, buy = 0, rent = 0, wages = 0, missing = {}, spoil = 0;
    for (const st of shop.stores) {
      for (const c of [...st.customers]) { st.customers = st.customers.filter(x => x !== c); }
      revenue += st.today.revenue; buy += st.today.buy;
      rent += Math.round((level(st).rent + Object.keys(st.extras).reduce((a, k) => a + (EXTRAS[k].rent || 0) + (EXTRAS[k].daily || 0), 0)) * lageOf(st));
      for (const x of st.shelves) {
        if (spoiled(x)) { st.rep -= 0.03; spoil++; }
        if (skuInfo(x.sku).good.fresh && x.n) x.age++;
      }
      if (st.extras.pfand) st.rep += 0.01;
      st.rep = Math.min(1, Math.max(0, st.rep));
      if (st.extras.auto) for (const [sku, min] of Object.entries(st.auto)) {
        const want = min - (st.stock[sku] || 0) - onShelves(st, sku) - onOrder(st, sku), cost = Math.round(skuInfo(sku).buy * want * 100) / 100;
        if (want > 0 && spend(shop, cost)) { st.orders.push({ sku, n: want }); buy += cost; }
      }
      wages += st.staff.reduce((a, w) => a + SHOP_STAFF[w.role].wage, 0);
      for (const [c, n] of Object.entries(st.today.missing)) missing[c] = (missing[c] || 0) + n;
      for (const o of st.orders) st.stock[o.sku] = (st.stock[o.sku] || 0) + o.n;
      const delivered = st.orders.length > 0;
      st.orders = [];
      resetStoreDay(st);
      st.today.delivered = delivered;
    }
    wages += shop.trucks * SHOP_STAFF.fahrer.wage;
    if (shop.lager) { for (const o of shop.lager.orders) shop.lager.stock[o.sku] = (shop.lager.stock[o.sku] || 0) + o.n; shop.lager.orders = []; }
    buy += shop.lagerBuy || 0; shop.lagerBuy = 0;
    while (shop.boxes < shop.autoBoxes && packBox(shop));
    const boxRevenue = shop.boxRevenue || 0; shop.boxRevenue = 0;
    revenue += boxRevenue;
    const before = revenue - buy - rent - wages, tax = taxOf(before);
    shop.money -= rent + wages + tax;
    const top = Object.entries(missing).sort((a, b) => b[1] - a[1])[0];
    return { title: 'Adrians Markt', revenue, costs: [['📦 Einkauf', buy], ['🏠 Miete & Strom', rent], ['👥 Löhne', wages]], tax, profit: before - tax,
      notes: [top && top[1] >= 3 ? `💡 ${top[1]} Kunden wollten ${CATS[top[0]].emoji} ${CATS[top[0]].name} – das hast du noch nicht!` : '',
        boxRevenue ? `🍽️ Das Restaurant hat heute für ${Math.round(boxRevenue)} € Zutaten bei dir gekauft.` : '',
        spoil ? `🪰 ${spoil} ${spoil === 1 ? 'Regal ist' : 'Regale sind'} verdorben – das kostet Ruf! Räum sie leer.` : ''].filter(Boolean) };
  }

  // ---------- Großkunde Restaurant ----------
  function packBox(shop) {
    const st = shop.stores[0], food = Object.entries(st.stock).filter(([sku, n]) => n > 0 && skuInfo(sku).good.cat !== 'haushalt');
    if (food.reduce((a, [, n]) => a + n, 0) < BOX_UNITS) return false;
    for (let left = BOX_UNITS; left > 0;) { // größte Bestände zuerst
      const [sku] = Object.entries(st.stock).filter(([k, n]) => n > 0 && skuInfo(k).good.cat !== 'haushalt').sort((a, b) => b[1] - a[1])[0];
      st.stock[sku]--; left--;
      if (!st.stock[sku]) delete st.stock[sku];
    }
    shop.boxes++;
    return true;
  }
  function supply(game, base) {
    const shop = S(game);
    if (shop.boxLeft <= 0) { if (!shop.boxes) return base; shop.boxes--; shop.boxLeft = BOX_VALUE; }
    const cost = base * BOX_DISCOUNT;
    shop.boxLeft -= base;
    addMoney(game, 'shop', cost);
    shop.boxRevenue = (shop.boxRevenue || 0) + cost;
    return cost;
  }

  // ---------- Aktionen ----------
  function fillShelf(st, i) {
    const s = st.shelves[i];
    if (!s || spoiled(s)) return;
    const n = Math.min(SHELF_CAP - s.n, st.stock[s.sku] || 0);
    if (n <= 0) return;
    if (!s.n) s.age = 0; // ponytail: Alter pro Regal, nicht pro Stück – frisch nachgefüllt zählt erst, wenn es leer war
    s.n += n; st.stock[s.sku] -= n;
    if (!st.stock[s.sku]) delete st.stock[s.sku];
    return true;
  }
  const spend = (shop, cost) => { if (shop.money < cost) return false; shop.money -= cost; return true; };
  const ACTIONS = {
    order(game, view, sku, n, where) {
      const shop = S(game), st = shop.stores[view];
      if (!st || !owned(shop, sku)) return;
      if (where === 'lager') {
        if (!shop.lager || !(+n > 0)) return;
        const cost = Math.round(skuInfo(sku).buy * LAGER_DISCOUNT * +n * 100) / 100;
        if (spend(shop, cost)) { shop.lager.orders.push({ sku, n: +n }); shop.lagerBuy = (shop.lagerBuy || 0) + cost; }
        return;
      }
      const want = n === 'fill' ? 2 * SHELF_CAP - (st.stock[sku] || 0) - onShelves(st, sku) - onOrder(st, sku) : +n;
      if (!(want > 0)) return;
      const cost = Math.round(skuInfo(sku).buy * want * 100) / 100;
      if (!spend(shop, cost)) return;
      st.orders.push({ sku, n: want }); st.today.buy += cost;
    },
    express(game, view, sku, where) { // bestellte Ware sofort in den Vorrat (oder ins Lager), ohne sku alles
      const shop = S(game), lager = where === 'lager', place = lager ? shop.lager : shop.stores[view];
      const fee = place ? expressFee(place, sku, lager ? LAGER_DISCOUNT : 1) : 0;
      if (!fee || !spend(shop, fee)) return;
      if (lager) shop.lagerBuy = (shop.lagerBuy || 0) + fee;
      else { place.today.buy += fee; place.today.express = game.t; }
      for (const o of place.orders) if (!sku || o.sku === sku) place.stock[o.sku] = (place.stock[o.sku] || 0) + o.n;
      place.orders = sku ? place.orders.filter(o => o.sku !== sku) : [];
    },
    fill(game, view, i) { const shop = S(game), st = shop.stores[view]; if (st && fillShelf(st, +i)) shop.filled = true; } /* filled: Aufgabe in guide.js */,
    buyCat(game, view, c) {
      const shop = S(game), st = shop.stores[view], cat = CATS[c];
      if (!cat || shop.cats[c] || (cat.req && !st?.extras[cat.req])) return;
      if (spend(shop, cat.cost)) shop.cats[c] = true;
    },
    buyExtra(game, view, id) {
      const shop = S(game), st = shop.stores[view], e = EXTRAS[id];
      if (!st || !e || st.extras[id] || e.toggle || st.level < (e.needsLevel || 0)) return;
      if (spend(shop, Math.round(e.cost * lageOf(st)))) st.extras[id] = true;
    },
    toggleExtra(game, view, id) { const st = S(game).stores[view]; if (st && EXTRAS[id]?.toggle) { if (st.extras[id]) delete st.extras[id]; else st.extras[id] = true; } },
    upgrade(game, view) {
      const shop = S(game), st = shop.stores[view], next = st && SHOP_LEVELS[st.level + 1];
      if (next && spend(shop, Math.round(next.cost * lageOf(st)))) st.level++;
    },
    hire(game, view, role) { const shop = S(game), st = shop.stores[view]; if (st && SHOP_STAFF[role] && spend(shop, SHOP_STAFF[role].wage)) st.staff.push({ role }); },
    fire(game, view, role) { const st = S(game).stores[view], i = st ? st.staff.findIndex(w => w.role === role) : -1; if (i >= 0) st.staff.splice(i, 1); },
    setAuto(game, view, sku, min) {
      const shop = S(game), st = shop.stores[view];
      if (!st?.extras.auto || !owned(shop, sku)) return;
      if (+min > 0) st.auto[sku] = +min; else delete st.auto[sku];
    },
    setShelf(game, view, i, sku) {
      const shop = S(game), st = shop.stores[view];
      i = +i;
      if (!st || !owned(shop, sku) || i < 0 || i > st.shelves.length || i >= level(st).slots) return;
      const old = st.shelves[i];
      if (old && old.n && !spoiled(old)) st.stock[old.sku] = (st.stock[old.sku] || 0) + old.n;
      st.shelves[i] = { sku, n: 0, age: 0 };
      fillShelf(st, i);
    },
    clearShelf(game, view, i) {
      const st = S(game).stores[view], s = st?.shelves[+i];
      if (!s) return;
      if (s.n && !spoiled(s)) st.stock[s.sku] = (st.stock[s.sku] || 0) + s.n;
      st.shelves.splice(+i, 1);
    },
    buyStore(game, view, site) {
      const shop = S(game);
      site = +site;
      if (site !== shop.stores.length || !SITES[site] || !spend(shop, STORE_COST(site))) return;
      shop.stores.push(newStore(site));
    },
    buyLager(game) { const shop = S(game); if (!shop.lager && shop.stores.length >= 2 && spend(shop, LAGER_COST)) shop.lager = { stock: {}, orders: [] }; },
    buyTruck(game) { const shop = S(game); if (shop.lager && spend(shop, TRUCK_COST)) shop.trucks++; },
    ship(game, view, to, sku, n) { const shop = S(game); if (owned(shop, sku) && SHIP_SIZES.includes(+n)) ship(shop, +to, sku, +n); },
    setRoute(game, view, to, sku, min) {
      const shop = S(game);
      if (!shop.lager || !shop.stores[+to] || !owned(shop, sku)) return;
      shop.routes = shop.routes.filter(r => !(r.to === +to && r.sku === sku));
      if (+min > 0) shop.routes.push({ to: +to, sku, min: +min });
    },
    packBoxes(game, view, n) { const shop = S(game); for (let i = 0; i < +n && packBox(shop); i++); },
    setAutoBoxes(game, view, n) { if ([0, 3, 5, 10].includes(+n)) S(game).autoBoxes = +n; },
    price(game, view, sku, lv) { if (owned(S(game), sku) && LEVELS[+lv]) S(game).prices[sku] = +lv; },
  };

  const SHOP = {
    id: 'shop', name: 'Laden', emoji: '🛒',
    create: () => newShop(),
    load: saved => load(saved || {}),
    step(game) {
      SHOP_GAME = game; const shop = S(game);
      for (const st of shop.stores) stepStore(shop, st, game);
      stepTrucks(shop, game);
    },
    busy: game => S(game).stores.some(st => st.customers.length > 0),
    endDay,
    supply,
    actions: ACTIONS,
  };
  SECTIONS.shop = SHOP;

  const API = { LAGER_COST, TRUCK_COST, tripTime, STORE_COST, SITE_LIKES, BOX_VALUE, BOX_UNITS, EXTRAS, SHOP, newShop, newStore, skuInfo, skusOf, skusOfGood, GOODS, GOOD, CATS, VARIANTS, SHOP_LEVELS, SHOP_STAFF, SHELF_CAP, spoiled, expiresIn, expressFee, sellPrice, onShelves, onOrder, wishLabel };
  if (typeof module !== 'undefined') module.exports = API;

  // =====================================================================
  // ---------- Darstellung ----------
  // =====================================================================
  if (typeof document === 'undefined') return;

  // Effekte (nur Optik): Simulation meldet Ereignisse, die Darstellung zeigt sie ein paar Sekunden lang.
  const fx = [];
  SHOP.onFx = (kind, si) => { fx.push({ kind, si, at: performance.now() }); if (fx.length > 30) fx.shift(); };
  const recentFx = (si, kind, ms = 1600) => fx.filter(f => f.si === si && f.kind === kind && performance.now() - f.at < ms);
  const ADDR = site => ADDRESS[site].replace(/\d+$/, n => +n + 2);
  const mood = h => h >= 90 ? '😍' : h >= 70 ? '😊' : h >= 50 ? '🙂' : h >= 30 ? '😐' : '😞';
  const avgMood = st => st.today.happyN ? st.today.happySum / st.today.happyN : null;

  // ----- Straßenansicht -----
  function facade(shop, st, k) {
    const { R, T, dark, WIN } = k, lv = st.level;
    const goods = st.shelves.filter(x => x.n > 0).map(x => skuInfo(x.sku).emoji);
    const signGlow = dark ? ' style="filter:drop-shadow(0 0 6px #ffd86b)"' : '';
    const sign = (x, y, w, h, size) => R(x, y, w, h, '#2b8a3e', `rx="7" stroke="#ffe066" stroke-width="3"${signGlow}`)
      + T(x + w / 2, y + h * 0.7, size, 'Adrians Markt', 'text-anchor="middle" fill="#fff" font-weight="700" font-family="Fredoka, sans-serif"')
      + T(x + 6, y + h * 0.7, size * 0.75, '🛒') + T(x + w - 6 - size * 0.75, y + h * 0.7, size * 0.75, '🥕');
    const awn = (x, y, n) => `<path d="M${x} ${y} h${n * 18} v12 ${Array(n).fill('a9 7 0 0 1 -18 0').join(' ')}Z" fill="url(#awg)"/>${R(x, y + 12, n * 18, 5, '#0002')}`;
    const pane = (x, y, w, h) => R(x - 3, y - 3, w + 6, h + 6, '#fff', 'rx="2"') + R(x, y, w, h, dark ? '#ffe9a8' : '#cdeaf9')
      + goods.slice(0, Math.floor(w / 17)).map((e, i) => T(x + 4 + i * 17, y + h - 4, 14, e)).join('')
      + (dark ? '' : `<path d="M${x + 8} ${y + h} l${h * 0.8} ${-h}" stroke="#fff" stroke-width="5" opacity=".45"/>`);
    let s = '<defs><pattern id="awg" width="24" height="10" patternUnits="userSpaceOnUse"><rect width="12" height="10" fill="#2f9e44"/><rect x="12" width="12" height="10" fill="#fff8ef"/></pattern></defs>';
    if (lv === 0) { // Holzbude mit Klappladen
      s += R(300, 118, 200, 87, '#c98d4f') + [0, 1, 2, 3, 4, 5, 6].map(i => R(300, 124 + i * 12, 200, 1.5, '#a8733d')).join('')
        + `<polygon points="286,122 400,92 514,122" fill="#2b8a3e"/>` + R(286, 120, 228, 6, '#1e6b2f')
        + R(322, 146, 156, 40, dark ? '#ffe9a8' : '#5a3a20') + goods.slice(0, 8).map((e, i) => T(330 + i * 18, 172, 15, e)).join('')
        + person('🧑', { seed: 1, hat: 'market', attrs: 'x="386" y="148" width="28" height="38"' }) + R(316, 184, 168, 8, '#8d5a2b')
        + `<path d="M318 146 L330 128 H470 L482 146Z" fill="#2f9e44" opacity=".95"/>` + sign(318, 98, 164, 22, 13);
      s += [[320, 0], [370, 1], [430, 2]].map(([x, i]) => R(x, 214, 40, 22, '#b07040', 'rx="2"') + R(x, 220, 40, 2, '#8d5a2b') + (goods[i] ? T(x + 4, 216, 15, goods[i]) + T(x + 20, 216, 15, goods[i]) : '')).join('');
    } else if (lv === 1) { // kleine Ladenzeile mit Schaufenster
      s += R(250, 100, 310, 105, '#fff3e0') + R(242, 94, 326, 8, '#8d5a2b') + R(250, 196, 310, 9, '#c79b6f')
        + `<polygon points="238,96 405,58 572,96" fill="url(#tile)"/>` + sign(300, 104, 210, 28, 17)
        + awn(258, 140, 6) + awn(444, 140, 6) + pane(262, 160, 100, 32) + pane(448, 160, 100, 32)
        + R(378, 140, 52, 65, '#fff8ef') + R(383, 146, 42, 59, '#2b8a3e', 'rx="3"') + R(388, 152, 32, 30, WIN, 'rx="2"') + `<circle cx="418" cy="188" r="2.5" fill="#ffd43b"/>`;
    } else { // Supermarkt / Großmarkt: Glasfront mit Schiebetür
      const x0 = lv === 2 ? 200 : 150, w = lv === 2 ? 400 : 500, y0 = lv === 2 ? 92 : 70;
      s += R(x0, y0, w, 205 - y0, '#f1f3f5') + R(x0 - 6, y0 - 6, w + 12, 10, '#adb5bd') + R(x0, 196, w, 9, '#868e96')
        + R(x0, y0 + 8, w, 34, '#fff') + sign(400 - 130, y0 + 10, 260, 30, 19) + R(x0, y0 + 42, w, 6, '#2f9e44');
      for (let x = x0 + 12; x < x0 + w - 60; x += 70) if (Math.abs(x + 30 - 400) > 50) s += pane(x, y0 + 60, 58, 196 - y0 - 66);
      s += R(354, 136, 92, 69, '#868e96') + gap(['doorL', 'doorR'].map((c, i) => mv(c, 0, 358 + i * 42, 140, 42, 65, R(358 + i * 42, 140, 42, 65, dark ? '#ffe9a8' : '#bfe1f5', 'opacity=".9" stroke="#868e96" stroke-width="2"'))).join(''));
      s += Array.from({ length: lv === 2 ? 3 : 6 }, (_, i) => T(x0 + w - 30 - i * 13, 236, 22, '🛒')).join('');
      if (lv === 3) s += R(20, 210, 120, 34, '#6c757d') + [30, 60, 90].map(x => R(x, 210, 2, 34, '#fff')).join('') + T(28, 240, 22, '🚙') + T(88, 240, 22, '🚗');
    }
    return s;
  }
  function street(game, view, H) {
    const shop = S(game), st = shop.stores[view], k = sceneKit(game);
    const { T } = k;
    let s = sceneBack(st.site, game) + facade(shop, st, k);
    st.customers.filter(c => c.state === 'queue').slice(0, 4).forEach((c, i) => { s += person(c.people, { seed: idOf(c), legs: true, attrs: `x="${556 + i * 26}" y="200" width="26" height="43"` }); });
    if (view === 0 && shop.boxes > 0) s += Array.from({ length: Math.min(shop.boxes, 6) }, (_, i) => k.R(612 + (i % 3) * 20, 222 - Math.floor(i / 3) * 16, 18, 15, '#c08552', 'rx="1" stroke="#8d5a2b"')).join('')
      + T(670, 236, 14, '🍽️');
    if (shop.cats.brot) s += gap(mv('pigeon', 0, -42, 220, 34, 28, T(-40, 238, 18, '🕊️') + T(-28, 244, 10, '🥖'))); // Taube klaut ein Brötchen
    if (st.extras.ofen) s += st.level === 0 ? smokeAt(470, 112, '#f8f9fa') : smokeAt(520, 90, '#f8f9fa');
    if (Object.entries(shop.prices).some(([sku, lv]) => lv === 0 && st.shelves.some(x => x.sku === sku && x.n > 0)))
      { const x = [522, 566, 606, 606][st.level]; // Aufsteller neben dem Eingang
        s += gap(mv('wob', 0, x - 2, 194, 64, 26, `${k.R(x, 196, 60, 22, '#ffe066', 'rx="4" stroke="#e03131" stroke-width="2"')}${T(x + 30, 212, 11, 'ANGEBOT!', 'text-anchor="middle" fill="#e03131" font-weight="700"')}`)); }
    if (st.extras.wagen && Math.floor(game.t / 40) % 6 === 0) s += `<text x="700" y="240" font-size="22" transform="rotate(75 712 232)">🛒</text>`; // umgekippter Einkaufswagen
    if (st.today.revenue > 0) s += gap(mv('walk', 5, 830, 200, 44, 46, person('👩‍🦰', { seed: 9, legs: true, mood: 'yum', attrs: 'x="830" y="200" width="28" height="46"' }) + T(850, 240, 16, '🛍️')));
    if ((st.today.delivered && game.t < R.OPEN + 45) || game.t < st.today.express + 45) s += gap(mv('truckIn', 0, 600, 258, 56, 50, T(602, 300, 44, '🚚')));
    s += sceneStreetLife(st.site, game) + sceneFront(game);
    const label = `Adrians Markt – ${SITES[st.site].name}, ${ADDR(st.site)}`;
    return sceneSvg(label, s) + `<div class="addr mk"><b>📍 ${SITES[st.site].emoji} ${SITES[st.site].name}</b><span>${ADDR(st.site)} – ${SITE_TEXT[st.site]}</span>
      <span>${level(st).emoji} ${level(st).name}</span>${shop.stores.length > 1 ? `<span>Laden ${view + 1} von ${shop.stores.length}</span>` : ''}
      <span>⏰ ${H.clock(R.OPEN)}–${H.clock(R.CLOSE)} Uhr</span></div>`;
  }

  // ----- Innenraum -----
  function advice(shop, st) {
    if (shop.money < 0) return 'Oje, die Laden-Kasse ist im Minus! 😟 Buch Geld vom Restaurant um (💸 oben) oder spar bei Personal.';
    const i = st.shelves.findIndex(x => x.n === 0 && (st.stock[x.sku] || 0) > 0);
    if (i >= 0) return `Das Regal mit ${skuInfo(st.shelves[i].sku).emoji} ist leer, aber hinten ist noch Ware. Tipp aufs Regal zum Auffüllen! 👆`;
    const sp = st.shelves.find(spoiled);
    if (sp) return `Igitt, die ${skuInfo(sp.sku).name} sind verdorben! 🪰 Räum das Regal leer (📦 Waren → 🧹).`;
    const e = st.shelves.find(x => x.n === 0 && !onOrder(st, x.sku));
    if (e) return `${skuInfo(e.sku).emoji} ${skuInfo(e.sku).name} sind ausverkauft! Bestell beim Großhändler nach (🚚 Einkauf). Die Lieferung kommt morgen früh – oder sofort mit ⚡ Express.`;
    const old = st.shelves.find(x => expiresIn(x) === 0);
    if (old) return `⏰ ${skuInfo(old.sku).emoji} ${skuInfo(old.sku).name}: nur noch heute gut! Mach sie 🟢 günstig (📦 Waren) und füll nichts nach – neue Ware verdirbt sonst mit.`;
    if (st.lanes.some(l => l.q.length >= 4)) return 'Die Schlange an der Kasse ist lang! 🧾 Stell einen Kassierer ein (👥 Team), dann geht es schneller.';
    if (st.shelves.length < level(st).slots) return 'Du hast noch ein freies Regal! Stell neue Ware hinein (📦 Waren). Mehr Auswahl = mehr glückliche Kunden.';
    const top = Object.entries(st.today.missing).sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] >= 2) return `Viele Kunden fragen nach ${CATS[top[0]].emoji} ${CATS[top[0]].name}! Schalte die Warengruppe frei (🏗️ Ausbau).`;
    return 'Schau, was die Kunden suchen 💭 – und halte die Regale schön voll!';
  }
  function floor(game, view, H) {
    const shop = S(game), st = shop.stores[view], lv = level(st);
    const shelf = (x, i) => {
      const info = skuInfo(x.sku), bad = spoiled(x), p = x.n / SHELF_CAP * 100;
      const back = st.stock[x.sku] || 0, coming = onOrder(st, x.sku), left = expiresIn(x);
      return `<button class="mk-shelf ${x.n ? '' : 'empty'} ${bad ? 'spoiled' : ''}" data-a="fill|${i}" title="${H.esc(info.name)} – Klick: aus dem Vorrat auffüllen (Vorrat: ${back})${left === null ? '' : left ? ' – nur noch bis morgen gut' : ' – nur noch heute gut'}">
        <div class="mk-goods">${`<s>${info.emoji}</s>`.repeat(Math.min(Math.ceil(x.n / 3), 10))}</div>${x.n ? '' : '<i class="mk-stamp">AUSVERKAUFT!</i>'}${bad ? '<i class="mk-flies">🪰</i>' : ''}${left === null ? '' : `<i class="mk-old ${left ? '' : 'now'}">⏰ ${left ? 'bis morgen' : 'nur heute!'}</i>`}
        <div class="mk-tag"><span>${info.emoji} ${H.esc(info.name)}</span><b>${H.fmt(sellPrice(shop, x.sku))}</b></div>
        <div class="mk-back ${back && x.n < SHELF_CAP && !bad && left === null ? 'can' : ''}">📦 Vorrat: ${back}${coming ? ` · 🚚 +${coming}` : ''}</div>${H.bar(p, p > 40 ? 'var(--good)' : p > 0 ? 'var(--warn)' : 'var(--bad)')}</button>`;
    };
    const nFree = lv.slots - st.shelves.length;
    const free = nFree ? `<div class="mk-shelf free">➕ ${nFree === 1 ? 'freies Regal' : nFree + ' freie Regale'}<small>bei 📦 Waren belegen</small></div>` : '';
    const kass = st.staff.filter(w => w.role === 'kassierer').length;
    const lanes = Array.from({ length: lv.kassen }, (_, i) => {
      const l = st.lanes[i], on = i < Math.max(1, kass);
      const coins = i === 0 ? recentFx(view, 'pay').slice(-4).map(f => `<i class="mk-coin coin" data-k="c${idOf(f)}" style="left:${30 + idOf(f) % 4 * 14}px"></i>`).join('') + (recentFx(view, 'pay', 700).length ? '<i class="mk-beep" data-k="beep">Piep!</i>' : '') : '';
      return `<div class="mk-lane ${on ? '' : 'off'}">${coins}<span class="mk-reg ${on && l?.q.length ? 'scan' : ''}">${on ? person('🧑', { seed: 1 + i * 5, hat: 'market', mood: l?.q.length ? 'yum' : 'ok' }) : '<b>💤</b>'}<em></em></span>
        <div class="mk-belt">${on && l?.q[0] ? `<span data-k="b${idOf(l.q[0])}">${l.q[0].basket.slice(0, 3).map(x => `<s>${skuInfo(x.sku).emoji}</s>`).join('')}</span>` : ''}</div>
        <div class="mk-q">${on ? (l?.q || []).slice(0, 6).map((c, j) => `<span data-k="${idOf(c)}" class="${j ? '' : 'pay'}" title="${c.basket.length} Sachen im Korb">${person(c.people, { seed: idOf(c), mood: moodOf(c.wait / c.patience * 100) })}<small>🧺${c.basket.length}</small></span>`).join('') || '<em>frei</em>' : '<em>zu – kein Kassierer</em>'}</div></div>`;
    }).join('');
    const shopping = st.customers.filter(c => c.state === 'shopping').slice(0, 10)
      .map(c => `<span class="mk-c" data-k="${idOf(c)}" title="${H.esc(c.wishes.map(w => wishLabel(w).text).join(', '))}"><i>💭${wishLabel(c.wishes[0]).icon}</i>${person(c.people, { seed: idOf(c), legs: true })}<b>🧺</b></span>`).join('');
    const candy = shop.cats.suess && st.shelves.some(x => x.n > 0 && skuInfo(x.sku).good.cat === 'suess') ? `<span class="mk-c mk-kid" data-k="kid" title="Darf ich? Bitte bitte!"><i>🍭❓</i>${person('🧒', { seed: 3, legs: true })}</span>` : '';
    const tears = recentFx(view, 'sad', 1500).slice(-3).map(f => `<i class="mk-tear" data-k="t${idOf(f)}">😢</i>`).join('');
    return `<div class="tip"><span class="adrian">${person('🧑', { seed: 8, hat: 'market', mood: 'yum' })}</span><p><b>Adrian sagt:</b> ${advice(shop, st)}</p></div>
      <div class="area mk-room lv${st.level}"><h3>${lv.emoji} ${lv.name} <small>· ${st.shelves.length} von ${lv.slots} Regalen</small></h3>
        <div class="mk-shelves">${st.shelves.map(shelf).join('')}${free}</div>
        <div class="mk-aisle">${tears}${candy}${shopping || (candy ? '' : '<em>Gerade keine Kunden im Laden …</em>')}</div></div>
      ${shop.lager ? `<div class="area mk-mapbox"><h3>🗺️ Lieferkarte <small>· ${shop.trips.length ? `${shop.trips.length} 🚚 unterwegs` : 'alle LKWs im Lager'}</small></h3>${lagerMap(shop, game)}${recentFx(view, 'arrive', 2500).length ? '<i class="mk-toot">🎺 Tüt-tüt! Lieferung da!</i>' : ''}</div>` : ''}
      <div class="area mk-checkout"><h3>🧾 Kasse <small>· ${kass ? `${kass} Kassierer` : 'du kassierst selbst (langsam)'}</small></h3>${lanes}</div>`;
  }
  function feed(game, view, H) {
    const st = S(game).stores[view], d = st.today, avg = avgMood(st);
    return `<h2>😊 Wie zufrieden sind die Kunden?</h2>
      <div class="stats">
        <div class="stat"><span>Zufriedenheit heute</span><b>${avg === null ? '–' : mood(avg) + ' ' + Math.round(avg) + '%'}</b>${H.bar(avg ?? 0, avg >= 70 ? 'var(--good)' : avg >= 40 ? 'var(--warn)' : 'var(--bad)')}</div>
        <div class="stat"><span>Ruf</span><b class="stars">${H.stars(st.rep)}</b></div>
        <div class="stat"><span>Kunden heute</span><b>${d.customers}</b></div>
        <div class="stat"><span>Einnahmen heute</span><b>${H.money(d.revenue)}</b></div>
        <div class="stat ${d.sad ? 'warnbox' : ''}"><span>Traurig gegangen</span><b>${d.sad}</b></div>
      </div>
      <ul class="fb">${st.feed.slice(0, 12).map(f => `<li data-k="${idOf(f)}"><span class="face">${mood(f.h)}</span>
        <div><b>${f.people}</b> <small>${f.h}%${f.bill ? ' · bezahlt ' + H.fmt(f.bill) : ''}</small><br><i>„${H.esc(f.text)}“</i></div>
        <div class="wishes">${f.wishes.map(w => `<span class="w ${w.ok ? 'ok' : 'no'}" title="${H.esc(w.text)}">${w.icon}${w.ok ? '✅' : '❌'}</span>`).join('')}</div></li>`).join('')
        || '<li class="empty">Noch keine Kunden heute. Gleich geht die Tür auf! 🚪</li>'}</ul>`;
  }

  // ----- Reiter rechts -----
  // Oben in 📦 Waren: was hinten liegt, mit dem passenden Knopf; leere Regale zuerst
  const soonText = x => `nur noch ${expiresIn(x) ? 'bis morgen' : 'heute'} gut`;
  function stockList(st, H) {
    const soon = st.shelves.filter(x => expiresIn(x) !== null).sort((a, b) => expiresIn(a) - expiresIn(b));
    let h = soon.length ? `<p class="hint mk-soon">⏰ <b>Läuft bald ab:</b> ${soon.map(x => `${skuInfo(x.sku).emoji} ${x.n} ${H.esc(skuInfo(x.sku).name)} (${soonText(x)})`).join(' · ')}</p>` : '';
    const rank = r => !r.x ? 2 : r.x.n ? 1 : 0; // nicht nach Füllstand, sonst springen Zeilen beim Tippen weg
    const rows = Object.keys(st.stock).filter(sku => st.stock[sku] > 0).map(sku => {
      const own = st.shelves.map((x, i) => ({ x, i })).filter(o => o.x.sku === sku).sort((a, b) => spoiled(a.x) - spoiled(b.x) || a.x.n - b.x.n)[0];
      return { sku, x: own?.x, i: own?.i };
    }).sort((a, b) => rank(a) - rank(b) || (a.i ?? 0) - (b.i ?? 0));
    h += '<h3>📦 Auf Lager – zum Einräumen</h3>';
    if (!rows.length) return h + '<p class="hint">Hinten im Vorrat ist nichts mehr. Bestell bei 🚚 Einkauf nach!</p>';
    for (const { sku, x, i } of rows) {
      const info = skuInfo(sku), n = st.stock[sku], free = st.shelves.length < level(st).slots;
      const put = Math.min(n, SHELF_CAP - (x ? x.n : 0)), old = x && expiresIn(x) !== null;
      const where = !x ? 'noch in keinem Regal' : spoiled(x) ? '🪰 Ware im Regal ist verdorben – erst leeren!' : `${x.n}/${SHELF_CAP} im Regal`;
      const right = x && spoiled(x) ? `<button class="lv" data-a="clearShelf|${i}">🧹 leeren</button>`
        : x ? (put ? `<button class="${old ? 'lv' : 'buy'}" data-a="fill|${i}">👆 +${put} einräumen</button>` : H.done('✅ voll'))
        : free ? `<button class="buy" data-a="setShelf|${st.shelves.length}|${sku}">➕ ins freie Regal</button>` : H.locked('kein Regal frei');
      h += H.row(info.emoji, H.esc(info.name), `<b>${n} hinten</b> · ${where}${old ? ` · <b class="mk-soon">⏰ ${soonText(x)} – neue Ware verdirbt mit!</b>` : ''}`, right);
    }
    return h;
  }
  function tabWaren(shop, st, view, H) {
    let h = stockList(st, H) + `<h3>🗄️ Deine Regale</h3><p class="hint">Jedes Regal hat Platz für ${SHELF_CAP} Stück. 🟢 günstig = Kunden freuen sich · 🔴 teuer = mehr Geld pro Stück, aber sparsame Kunden meckern.</p>`;
    st.shelves.forEach((x, i) => {
      const info = skuInfo(x.sku), lv = shop.prices[x.sku] ?? 1;
      h += H.row(info.emoji, H.esc(info.name), `${x.n}/${SHELF_CAP} im Regal · ${st.stock[x.sku] || 0} hinten im Vorrat · Preis <b>${H.fmt(sellPrice(shop, x.sku))}</b>${spoiled(x) ? ' · 🪰 verdorben!' : expiresIn(x) === null ? '' : ` · <b class="mk-soon">⏰ ${soonText(x)}</b>`}`,
        `<div class="lvs">${LEVELS.map((l, j) => `<button class="lv ${l.cls} ${lv === j ? 'on' : ''}" data-a="price|${x.sku}|${j}">${l.name}</button>`).join('')}<button class="lv" data-a="clearShelf|${i}" title="Regal leer räumen">🧹</button></div>`);
    });
    if (st.shelves.length < level(st).slots) {
      h += `<h3>➕ Freies Regal belegen</h3><p class="hint">Tipp auf eine Ware – sie kommt ins nächste freie Regal (aus dem Vorrat, falls da). 📦 = so viel hast du hinten.</p>`;
      for (const [c, cat] of Object.entries(CATS)) if (shop.cats[c]) {
        h += `<h3>${cat.emoji} ${cat.name}</h3><div class="mk-picks">` + GOODS.filter(g => g.cat === c).flatMap(skusOfGood).filter(sku => !st.shelves.some(x => x.sku === sku))
          .map(sku => { const i = skuInfo(sku); return `<button class="mk-pick" data-a="setShelf|${st.shelves.length}|${sku}" title="${H.esc(i.name)}">${i.emoji}<small>${H.esc(i.tag || 'normal')}</small>${st.stock[sku] ? `<small class="mk-have">📦 ${st.stock[sku]}</small>` : ''}</button>`; }).join('') + '</div>';
      }
    }
    return h;
  }
  // Zeile steht immer da, sonst rutschen die Knöpfe beim Bestellen weg
  function expressRow(place, H, where = '', k = 1) {
    const all = expressFee(place, '', k), pieces = place.orders.reduce((a, o) => a + o.n, 0);
    return H.row('⚡', 'Express-Lieferung', pieces ? `${pieces} Stück unterwegs – gegen Gebühr sofort da` : `Bestellte Ware sofort bekommen. Gebühr: ${EXPRESS_RATE * 100} % vom Einkauf, mindestens ${H.fmt(EXPRESS_MIN)}`,
      all ? H.buy('express||' + where, all, '⚡ Alles sofort') : H.locked('nichts bestellt'));
  }
  const expressBtn = (place, sku, H, where = '', k = 1) => {
    const fee = expressFee(place, sku, k);
    return fee ? `<button class="lv mk-express" data-a="express|${sku}|${where}" data-cost="${fee}">⚡ sofort da: ${H.fmt(fee)}</button>` : '';
  };
  function tabEinkauf(shop, st, view, H) {
    let h = `<p class="hint">🚚 Der Großhändler liefert <b>morgen früh</b>. Bezahlt wird sofort. Ware kommt erst in den Vorrat – von dort ins Regal (Regal antippen).</p>`;
    h += expressRow(st, H);
    for (const [c, cat] of Object.entries(CATS)) if (shop.cats[c]) {
      h += `<h3>${cat.emoji} ${cat.name}</h3>`;
      for (const sku of GOODS.filter(g => g.cat === c).flatMap(skusOfGood)) {
        const i = skuInfo(sku), fill = Math.max(0, 2 * SHELF_CAP - (st.stock[sku] || 0) - onShelves(st, sku) - onOrder(st, sku));
        const btn = (n, label) => `<button class="lv" data-a="order|${sku}|${n}" data-cost="${(i.buy * (n === 'fill' ? fill : n)).toFixed(2)}" ${n === 'fill' && !fill ? 'disabled' : ''}>${label}</button>`;
        h += H.row(i.emoji, H.esc(i.name), `${H.fmt(i.buy)} pro Stück · Vorrat ${st.stock[sku] || 0} · im Regal ${onShelves(st, sku)}${onOrder(st, sku) ? ` · 🚚 ${onOrder(st, sku)} kommen morgen` : ''}`,
          `<div><div class="lvs">${btn(10, '+10')}${btn(20, '+20')}${btn('fill', 'auffüllen')}</div>${expressBtn(st, sku, H)}</div>`);
      }
    }
    return h;
  }
  function tabAusbau(shop, st, view, H) {
    const next = SHOP_LEVELS[st.level + 1], k = lageOf(st);
    let h = `<h3>🏗️ Ausbaustufe</h3><p class="hint">Größer = mehr Regale, mehr Kassen, mehr Kunden – aber mehr Miete.${st.site ? ` In dieser Lage kostet alles ${Math.round((k - 1) * 100)} % mehr.` : ''}</p>`;
    SHOP_LEVELS.forEach((l, i) => {
      const right = i <= st.level ? H.done(i === st.level ? 'jetzt' : '✅') : i === st.level + 1 ? H.buy('upgrade', Math.round(next.cost * k), 'Ausbauen') : H.locked('🔒 erst die Stufe davor');
      h += H.row(l.emoji, l.name, `${l.slots} Regale · ${l.kassen} ${l.kassen === 1 ? 'Kasse' : 'Kassen'} · ${H.fmt(Math.round(l.rent * k))} Miete pro Tag`, right);
    });
    h += `<h3>🗂️ Warengruppen</h3><p class="hint">Neue Warengruppen gelten in allen Läden. Manche brauchen erst ein Gerät.</p>`;
    for (const [c, cat] of Object.entries(CATS)) {
      const goods = GOODS.filter(g => g.cat === c).map(g => g.emoji).join('');
      const right = shop.cats[c] ? H.done() : cat.req && !st.extras[cat.req] ? H.locked(`braucht ${EXTRAS[cat.req].emoji} ${EXTRAS[cat.req].name}`) : H.buy('buyCat|' + c, cat.cost, 'Freischalten');
      h += H.row(cat.emoji, cat.name, goods, right);
    }
    h += `<h3>🧰 Ausstattung</h3><p class="hint">Gilt nur für diesen Laden.</p>`;
    for (const [id, e] of Object.entries(EXTRAS)) {
      const right = e.toggle ? `<button class="toggle ${st.extras[id] ? 'on' : ''}" data-a="toggleExtra|${id}" ${st.extras[id] ? '' : `data-cost="${e.daily}"`}>${st.extras[id] ? 'AN' : 'AUS'}</button>`
        : st.extras[id] ? H.done() : st.level < (e.needsLevel || 0) ? H.locked(`🔒 ab ${SHOP_LEVELS[e.needsLevel].name}`) : H.buy('buyExtra|' + id, Math.round(e.cost * k));
      h += H.row(e.emoji, e.name, e.text + (e.rent ? ` · +${H.fmt(Math.round(e.rent * k))} Strom pro Tag` : ''), right);
    }
    if (st.extras.auto) {
      h += `<h3>🤖 Auto-Bestellung</h3><p class="hint">Jeden Abend bestellt der Laden selbst nach, bis so viele Stück da sind (Vorrat + Regal + unterwegs).</p>`;
      for (const x of st.shelves) {
        const i = skuInfo(x.sku), cur = st.auto[x.sku] || 0;
        h += H.row(i.emoji, H.esc(i.name), cur ? `hält ${cur} Stück da` : 'aus', `<div class="lvs">${[0, 10, 20, 40].map(n => `<button class="lv ${cur === n ? 'on mid' : ''}" data-a="setAuto|${x.sku}|${n}">${n || 'aus'}</button>`).join('')}</div>`);
      }
    }
    return h;
  }
  function tabTeam(shop, st, view, H) {
    let h = `<p class="hint">Ohne Personal kassierst du selbst – das dauert. Kassierer machen mehr Kassen auf, Auffüller räumen Ware aus dem Vorrat ins Regal. Lohn jeden Abend.</p>`;
    for (const role of ['kassierer', 'auffueller']) {
      const r = SHOP_STAFF[role], n = st.staff.filter(w => w.role === role).length;
      const full = role === 'kassierer' && n >= level(st).kassen;
      h += H.row(r.emoji, `${r.name} (${n})`, `Lohn ${H.fmt(r.wage)} pro Tag${full ? ' · alle Kassen besetzt' : ''}`,
        `<div class="lvs">${n ? `<button class="lv" data-a="fire|${role}">Entlassen</button>` : ''}${full ? '' : H.buy('hire|' + role, r.wage, 'Einstellen')}</div>`);
    }
    const k = lageOf(st), rent = Math.round((level(st).rent + Object.keys(st.extras).reduce((a, x) => a + (EXTRAS[x].rent || 0) + (EXTRAS[x].daily || 0), 0)) * k);
    const wages = st.staff.reduce((a, w) => a + SHOP_STAFF[w.role].wage, 0);
    h += `<h3>💸 Kosten pro Tag (dieser Laden)</h3><table class="costs"><tr><td>🏠 Miete, Strom & Prospekte</td><td>${H.fmt(rent)}</td></tr>
      <tr><td>👥 Löhne</td><td>${H.fmt(wages)}</td></tr><tr><th>Summe</th><th>${H.fmt(rent + wages)}</th></tr></table>
      <p class="hint">Dazu kommt der Einkauf beim Großhändler.</p>`;
    return h;
  }
  function tabKunde(shop, st, view, H) {
    const stockFood = Object.entries(shop.stores[0].stock).filter(([sku]) => skuInfo(sku).good.cat !== 'haushalt').reduce((a, [, n]) => a + n, 0);
    let h = `<p class="hint">🍽️ <b>Adrians Restaurant</b> ist dein Großkunde! Pack Zutaten-Kisten 📦 aus dem Vorrat${shop.stores.length > 1 ? ' des ersten Ladens' : ''}.
      Solange Kisten da sind, kosten die Zutaten im Restaurant <b>20 % weniger</b> – und das Geld dafür bekommt <b>dein Laden</b>.</p>
      <div class="stats"><div class="stat"><span>Kisten beim Restaurant</span><b>📦 ${shop.boxes}${shop.boxLeft > 0 ? ' + ½' : ''}</b></div>
      <div class="stat"><span>Lebensmittel im Vorrat</span><b>${stockFood}</b></div></div>`;
    h += H.row('📦', 'Zutaten-Kiste packen', `Eine Kiste = ${BOX_UNITS} Stück aus dem Vorrat, reicht für ${BOX_VALUE} € Zutaten`,
      `<div class="lvs"><button class="lv" data-a="packBoxes|1" ${stockFood < BOX_UNITS ? 'disabled' : ''}>1 Kiste</button><button class="lv" data-a="packBoxes|5" ${stockFood < BOX_UNITS ? 'disabled' : ''}>5 Kisten</button></div>`);
    h += H.row('🤖', 'Jeden Abend automatisch packen', shop.autoBoxes ? `bis ${shop.autoBoxes} Kisten da sind` : 'aus',
      `<div class="lvs">${[0, 3, 5, 10].map(n => `<button class="lv ${shop.autoBoxes === n ? 'on mid' : ''}" data-a="setAutoBoxes|${n}">${n || 'aus'}</button>`).join('')}</div>`);
    if (stockFood < BOX_UNITS) h += '<p class="hint">💡 Für Kisten brauchst du Lebensmittel im Vorrat – bestell bei 🚚 Einkauf etwas mehr als ins Regal passt.</p>';
    return h;
  }
  function tabLaeden(shop, st, view, H) {
    let h = `<p class="hint">Ein neuer Laden startet als Kiosk mit ein bisschen Obst und Wasser. Warengruppen und Preise gelten überall – Regale, Vorrat, Ausstattung und Personal hat jeder Laden selbst. Jeder Standort hat seine Lieblingswaren!</p>`;
    SITES.forEach((site, i) => {
      const likes = (SITE_LIKES[i] || []).map(c => CATS[c].emoji).join('');
      const right = i < shop.stores.length ? (i === view ? H.done('du bist hier') : `<button class="buy" data-a="view|${i}">Ansehen</button>`)
        : i === shop.stores.length ? H.buy('buyStore|' + i, STORE_COST(i), 'Eröffnen') : H.locked('🔒 erst der vorige');
      h += H.row(site.emoji, site.name, `${i ? `+${Math.round((site.f - 1) * 100)} % mehr Kunden` : 'Dein erster Laden'}${likes ? ' · mag ' + likes : ''}`, right);
    });
    return h;
  }
  // Übersichtskarte: Standorte, Lager, Straßen, fahrende LKWs
  const MAP_POS = [[300, 130], [170, 80], [430, 70], [505, 185], [80, 45], [90, 200], [540, 45]], LAGER_POS = [300, 215];
  function lagerMap(shop, game) {
    const k = sceneKit(game);
    let s = `<rect width="600" height="250" rx="14" fill="#cfe9b8"/><path d="M0 170 Q150 140 300 180 T600 160 V250 H0Z" fill="#b5dc98"/>
      <ellipse cx="520" cy="215" rx="90" ry="28" fill="#74c0fc"/>`;
    shop.stores.forEach((st, i) => { const [x, y] = MAP_POS[st.site]; s += `<line x1="${LAGER_POS[0]}" y1="${LAGER_POS[1]}" x2="${x}" y2="${y}" stroke="#868e96" stroke-width="8" stroke-linecap="round"/><line x1="${LAGER_POS[0]}" y1="${LAGER_POS[1]}" x2="${x}" y2="${y}" stroke="#fff" stroke-width="1.5" stroke-dasharray="8 8"/>`; });
    SITES.forEach((site, i) => {
      const [x, y] = MAP_POS[i], mine = shop.stores.find(st => st.site === i);
      s += `<g opacity="${mine ? 1 : 0.35}"><circle cx="${x}" cy="${y}" r="20" fill="${mine ? '#fff' : '#e9ecef'}" stroke="${mine ? '#2f9e44' : '#adb5bd'}" stroke-width="3"/>
        ${k.T(x, y + 7, 20, site.emoji, 'text-anchor="middle"')}${k.T(x, y + 34, 11, site.name, 'text-anchor="middle" font-weight="700" fill="#343a40"')}</g>`;
    });
    if (shop.lager) s += `<g>${k.R(LAGER_POS[0] - 26, LAGER_POS[1] - 20, 52, 30, '#8d5a2b', 'rx="4"')}<polygon points="${LAGER_POS[0] - 30},${LAGER_POS[1] - 18} ${LAGER_POS[0]},${LAGER_POS[1] - 34} ${LAGER_POS[0] + 30},${LAGER_POS[1] - 18}" fill="#a3402c"/>
      ${k.T(LAGER_POS[0], LAGER_POS[1] + 4, 16, '🏭', 'text-anchor="middle"')}${k.T(LAGER_POS[0], LAGER_POS[1] + 24, 11, 'LAGER', 'text-anchor="middle" font-weight="700" fill="#343a40"')}</g>`;
    for (const tr of shop.trips) {
      const p = 1 - tr.left / tr.total, [x, y] = MAP_POS[shop.stores[tr.to].site];
      const tx = LAGER_POS[0] + (x - LAGER_POS[0]) * p, ty = LAGER_POS[1] + (y - LAGER_POS[1]) * p;
      s += `<g class="mk-truck">${k.T(tx, ty + 6, 22, '🚚', `text-anchor="middle"${x > LAGER_POS[0] ? ' transform="scale(-1 1)" style="transform-box:fill-box;transform-origin:center"' : ''}`)}${k.T(tx, ty - 12, 11, skuInfo(tr.sku).emoji + tr.n, 'text-anchor="middle"')}</g>`;
    }
    return `<svg class="mk-map" viewBox="0 0 600 250" role="img" aria-label="Karte mit Läden, Lager und LKWs">${s}</svg>`;
  }
  function tabLager(shop, st, view, H) {
    let h = '';
    if (!shop.lager) return h + `<p class="hint">🏭 Mit einem <b>Lager</b> kaufst du beim Großhändler 15 % billiger ein. 🚚 LKWs bringen die Ware dann zu deinen Läden.</p>`
      + H.row('🏭', 'Lager bauen', 'Großes Lager beim Hauptplatz', H.buy('buyLager', LAGER_COST, 'Bauen'));
    const free = freeTrucks(shop);
    h += H.row('🚚', `LKWs (${shop.trucks})`, `${free} frei · Fahrer-Lohn ${H.fmt(SHOP_STAFF.fahrer.wage)} pro LKW und Tag`, H.buy('buyTruck', TRUCK_COST, 'Kaufen'));
    h += `<h3>🏭 Lager-Vorrat</h3><p class="hint">Einkauf ins Lager kommt morgen früh – 15 % billiger als direkt in den Laden.</p>` + expressRow(shop.lager, H, 'lager', LAGER_DISCOUNT);
    for (const [c, cat] of Object.entries(CATS)) if (shop.cats[c]) for (const sku of GOODS.filter(g => g.cat === c).flatMap(skusOfGood)) {
      const i = skuInfo(sku), have = shop.lager.stock[sku] || 0, coming = shop.lager.orders.filter(o => o.sku === sku).reduce((a, o) => a + o.n, 0);
      if (!have && !coming && !['normal'].includes(i.variant)) continue; // ponytail: Varianten erst zeigen, wenn sie im Lager sind – sonst endlose Liste
      const ord = n => `<button class="lv" data-a="order|${sku}|${n}|lager" data-cost="${(i.buy * LAGER_DISCOUNT * n).toFixed(2)}">+${n}</button>`;
      const shipBtn = n => `<button class="lv" data-a="ship|${view}|${sku}|${n}" ${!free || have < 1 ? 'disabled' : ''}>🚚 ${n}</button>`;
      const route = shop.routes.find(r => r.to === view && r.sku === sku);
      h += H.row(i.emoji, H.esc(i.name), `Lager ${have}${coming ? ` · 🚚 ${coming} kommen morgen` : ''} · ${SITES[st.site].name}: ${(st.stock[sku] || 0) + onShelves(st, sku)}${route ? ` · 🔁 hält ${route.min}` : ''}`,
        `<div><div class="lvs">${ord(20)}${ord(40)}${view ? shipBtn(10) + shipBtn(20) : ''}${view ? `<button class="lv ${route ? 'on mid' : ''}" data-a="setRoute|${view}|${sku}|${route ? 0 : 30}" title="Dauerauftrag: immer 30 Stück im Laden halten">🔁</button>` : ''}</div>${expressBtn(shop.lager, sku, H, 'lager', LAGER_DISCOUNT)}</div>`);
    }
    if (!view) h += '<p class="hint">💡 Wähl oben einen anderen Laden aus, um Ware vom Lager dorthin zu schicken (🚚) oder einen Dauerauftrag (🔁) einzurichten.</p>';
    if (shop.trips.length) h += `<h3>🛣️ Unterwegs</h3>` + shop.trips.map(t => H.row('🚚', `${skuInfo(t.sku).emoji} ${t.n} × ${H.esc(skuInfo(t.sku).name)}`, `nach ${SITES[shop.stores[t.to].site].name} · Fahrzeit ${t.total} Min. (siehe 🗺️ Karte)`, '')).join('');
    return h;
  }
  const TABS = { waren: ['📦 Waren', tabWaren], einkauf: ['🚚 Einkauf', tabEinkauf], ausbau: ['🏗️ Ausbau', tabAusbau], team: ['👥 Team', tabTeam], laeden: ['🏙️ Läden', tabLaeden], lager: ['🏭 Lager', tabLager, shop => shop.stores.length >= 2], kunde: ['🍽️ Großkunde', tabKunde] };

  SHOP.ui = {
    defaultTab: 'waren',
    tabs: game => Object.fromEntries(Object.entries(TABS).filter(([, t]) => !t[2] || t[2](S(game))).map(([k, t]) => [k, t[0]])),
    places: game => S(game).stores.map(st => ({ label: `${SITES[st.site].emoji} ${SITES[st.site].name} ${avgMood(st) === null ? '😶' : mood(avgMood(st))}` })),
    street, floor, feed,
    tab: (game, view, key, H) => { const shop = S(game); return TABS[key][1](shop, shop.stores[view], view, H, game); },
    intro: `<h2>🛒 Dein eigener Kiosk!</h2>
      <p>Neben dem Restaurant hast du jetzt einen kleinen <b>Kiosk</b> – <b>Adrians Markt</b>. Er hat eine eigene Kasse mit 100 € und ein bisschen Obst und Wasser.</p>
      <ol class="steps"><li>🧍 <b>Kunden kommen</b> und suchen etwas 💭 – z. B. 🍎 Äpfel oder etwas Süßes.</li>
        <li>🗄️ Sie nehmen die Ware aus dem <b>Regal</b> und zahlen an der <b>Kasse</b> 🧾.</li>
        <li>🚚 Ist ein Regal leer, <b>bestellst du nach</b> (🚚 Einkauf). Die Lieferung kommt am nächsten Morgen in den Vorrat – tipp aufs Regal, dann räumst du sie ein.</li>
        <li>🏗️ Mit dem Gewinn baust du den Kiosk zum <b>Supermarkt</b> aus!</li></ol>
      <p>💸 <b>Geld umbuchen:</b> Oben neben den Kassen ist ein 💸-Knopf. Damit schiebst du Geld vom Restaurant in den Laden – oder zurück.</p>
      <p>🎓 Oben stehen kleine <b>Aufgaben</b>, die dir den Laden Schritt für Schritt zeigen.</p>`,
  };
})(typeof module !== 'undefined' ? require('./game.js') : globalThis.GAME);
