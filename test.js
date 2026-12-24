// node test.js – prüft Kernlogik und spielt 30 Tage mit einem einfachen Bot.
const assert = require('assert');
const R = require('./game.js');

assert.strictEqual(R.happiness([]), 0);
assert.strictEqual(R.happiness([{ ok: true }, { ok: false }]), 50);
assert.strictEqual(R.happiness([{ ok: true }, { ok: true }, { ok: true }]), 100);

// Speichern/Laden behält Fortschritt
const g0 = R.newGame();
g0.money = 999; R.ACTIONS.buyTable(g0, g0.branches[0], 'in');
const g1 = R.deserialize(R.serialize(g0));
assert.strictEqual(g1.branches[0].tables.length, 2);
assert.ok(Math.abs(g1.money - (999 - 120)) < 1e-9);

// Ausbau + Festtafel: bleiben nach Speichern, Anbau erlaubt mehr Tische
const g2 = R.newGame(); g2.money = 1e6; const b2 = g2.branches[0];
for (let i = 0; i < 20; i++) R.ACTIONS.buyTable(g2, b2, 'in');
assert.strictEqual(b2.tables.length, 8);
R.ACTIONS.buyUpgrade(g2, b2, 'anbau2'); assert.ok(!b2.up.anbau2); // braucht erst anbau1
R.ACTIONS.buyUpgrade(g2, b2, 'anbau1'); R.ACTIONS.buyUpgrade(g2, b2, 'anbau2');
for (let i = 0; i < 20; i++) R.ACTIONS.buyTable(g2, b2, 'in');
for (let i = 0; i < 5; i++) R.ACTIONS.buyTable(g2, b2, 'big');
const b3 = R.deserialize(R.serialize(g2)).branches[0];
assert.strictEqual(b3.tables.filter(t => t.area === 'in').length, 16);
assert.strictEqual(b3.tables.filter(t => t.area === 'big').length, 2);
assert.ok(b3.up.anbau1 && b3.up.anbau2);

// Steuern: progressiv
assert.strictEqual(R.taxOf(-50), 0);
assert.strictEqual(R.taxOf(300), 0);
assert.strictEqual(R.taxOf(1300), 200);
assert.strictEqual(R.taxOf(3000), 340 + 400);

// Von der Karte nehmen: nie das letzte Gericht, bleibt nach Speichern
const g4 = R.newGame();
R.ACTIONS.toggleOff(g4, null, 'spaghetti'); assert.ok(!g4.off.spaghetti); // einziges Essen
g4.recipes.pizza = true; R.ACTIONS.toggleOff(g4, null, 'spaghetti'); assert.ok(g4.off.spaghetti);
assert.ok(R.deserialize(R.serialize(g4)).off.spaghetti);

// Trend gegen etwas Angebotenes: Trend-Gast ohne Ausweg ist unzufrieden, mit Ausweg nicht
const g5 = R.newGame(); const b5 = g5.branches[0];
g5.recipes = { burger: true, wasser: true };
g5.trends = [{ id: 'veggie', ...R.TRENDS.veggie, days: 3 }];
const guest = () => { const g = R.makeGroup(g5, b5); g.trendy = true; g.food = null; g.table = { area: 'in' }; R.placeOrder(g, b5, g5); return g; };
assert.strictEqual(guest().trend.ok, false);
g5.recipes.salat = true;
assert.strictEqual(guest().trend.ok, true);
assert.ok(R.wishes(guest(), b5).some(w => w.key === 'trend' && w.ok));
// Trends werden gewürfelt, ohne sich zu widersprechen
const g6 = R.newGame();
for (let i = 0; i < 200; i++) { g6.trends = []; const a = R.rollTrend(g6); g6.trends.push(a); const c = R.rollTrend(g6); assert.ok(a && c && a.id !== c.id && !(a.tol && c.tol)); }

// Bereiche: Umbuchen, Speichern, Tageslauf mit Test-Bereich
const fake = { id: 'fake', name: 'Test', emoji: '🧪', create: () => ({ money: 0, open: 0 }), load: s => ({ ...s, open: 0 }),
  step: g => { g.sections.fake.open++; }, busy: g => g.sections.fake.open < 1000, endDay: () => ({ title: 'T', revenue: 0, costs: [], tax: 0, profit: 0 }), actions: {} };
R.SECTIONS.fake = fake;
const gs = R.newGame(); gs.sections.fake = fake.create(gs); gs.money = 300;
assert.strictEqual(R.transfer(gs, 'restaurant', 'fake', 100), 100);
assert.strictEqual(R.transfer(gs, 'restaurant', 'fake', 'all'), 200);
assert.strictEqual(R.transfer(gs, 'fake', 'restaurant', 9999), 300);
for (const bad of [-5, 0, 'abc', NaN]) assert.strictEqual(R.transfer(gs, 'restaurant', 'fake', bad), 0);
assert.strictEqual(R.transfer(gs, 'restaurant', 'nope', 50), 0);
assert.strictEqual(gs.money + gs.sections.fake.money, 300);
gs.money = -20; assert.strictEqual(R.transfer(gs, 'restaurant', 'fake', 'all'), 0);
const gl = R.deserialize(R.serialize(gs)); assert.strictEqual(gl.sections.fake.money, 0);
const old = JSON.parse(R.serialize(R.newGame())); delete old.sections;
assert.deepStrictEqual(R.deserialize(JSON.stringify(old)).sections, {});
const ghost = JSON.parse(R.serialize(R.newGame())); ghost.sections = { weg: { money: 5 } };
assert.deepStrictEqual(R.deserialize(JSON.stringify(ghost)).sections, {});
// busy-Bereich hält den Tag offen, aber nie über HARD_CLOSE
const gb = R.newGame(); gb.sections.fake = fake.create(gb);
while (!gb.summary) R.step(gb);
assert.ok(gb.summary.sections.fake && gb.t === R.OPEN && gb.summary.day === 1);
assert.ok(gb.sections.fake.open >= R.HARD_CLOSE - R.OPEN && gb.sections.fake.open <= R.HARD_CLOSE - R.OPEN + 1);
delete R.SECTIONS.fake;
// Zutaten ohne Laden: unverändert
assert.strictEqual(R.supplyCost(R.newGame(), 2.5), 2.5);

// ---------- Laden ----------
const S = require('./shop.js');
const runDay = g => { while (!g.summary) R.step(g); const s = g.summary; g.summary = null; return s; };
const gk = R.newGame(); gk.sections.shop = S.SHOP.create(gk); const shop = gk.sections.shop, st = shop.stores[0];
assert.strictEqual(shop.money, 100);
assert.deepStrictEqual(st.shelves.map(s => s.sku), ['apfel:normal', 'banane:normal', 'wasser:normal']);
assert.strictEqual(S.skuInfo('gibtsnicht:normal'), null);
assert.strictEqual(S.skuInfo('apfel:quatsch'), null);
assert.ok(S.skuInfo('apfel:bio').price > S.skuInfo('apfel:normal').price);
// Bestellen: Geld sofort weg, Ware erst nach Tagesende im Vorrat
S.SHOP.actions.order(gk, 0, 'apfel:normal', '10');
assert.ok(shop.money < 100 && !st.stock['apfel:normal'] && st.orders.length === 1);
const s1 = runDay(gk);
assert.ok(s1.sections.shop && typeof s1.sections.shop.profit === 'number' && s1.sections.shop.revenue > 0);
assert.strictEqual(st.stock['apfel:normal'], 10); assert.strictEqual(st.orders.length, 0);
assert.ok(st.customers.length === 0 && st.today.customers === 0);
// leere Regale → traurige Kunden, kein Umsatz
st.shelves.forEach(s => { s.n = 0; }); shop.money = 0;
const s2 = runDay(gk); assert.ok(s2.sections.shop.revenue === 0 && st.feed.some(f => f.h < 50));
// Regal aus dem Vorrat auffüllen
S.SHOP.actions.fill(gk, 0, '0'); assert.strictEqual(st.shelves[0].n, 10); assert.ok(!st.stock['apfel:normal']);
// Speichern mitten am Tag: Kunden weg, Bestand/Regale/Bestellungen bleiben; Unbekanntes fliegt raus
st.shelves[0] = { sku: 'apfel:normal', n: 7, age: 1 }; st.orders.push({ sku: 'banane:normal', n: 10 });
st.customers.push({ people: '🧒', wishes: [], state: 'queue', t: 0, patience: 10, basket: [] });
const raw = JSON.parse(R.serialize(gk)); raw.sections.shop.stores[0].shelves.push({ sku: 'weg:normal', n: 3, age: 0 });
raw.sections.shop.stores[0].shelves.push({ sku: 'gouda:normal', n: 3, age: 0 }); // Kategorie kaese nicht freigeschaltet
raw.sections.shop.stores[0].stock['weg:normal'] = 4;
const st2 = R.deserialize(JSON.stringify(raw)).sections.shop.stores[0];
assert.strictEqual(st2.customers.length, 0); assert.strictEqual(st2.shelves[0].n, 7); assert.strictEqual(st2.orders.length, 1);
assert.ok(st2.shelves.every(s => S.skuInfo(s.sku)) && !st2.shelves.some(s => s.sku === 'gouda:normal') && !st2.stock['weg:normal']);
// Volle Kasse um HARD_CLOSE: Tag endet trotzdem
const gh = R.newGame(); gh.sections.shop = S.SHOP.create(gh);
for (let i = 0; i < 400; i++) gh.sections.shop.stores[0].customers.push({ people: '🧒', wishes: [{ good: 'apfel' }], state: 'shopping', t: 1, patience: 1e9, wait: 0, basket: [] });
let guard = 0; while (!gh.summary && guard++ < 2000) R.step(gh); assert.ok(gh.summary && gh.sections.shop.stores[0].customers.length === 0);
// Freischaltung ab Tag 5
const gu = R.newGame(); for (let d = 0; d < 4; d++) runDay(gu); assert.ok(!gu.sections.shop);
gu.money = 0; runDay(gu); assert.ok(gu.sections.shop);

// Laden: Ausbau, Kategorien, Auto-Bestellung, Verderben, Personal
const gx = R.newGame(); gx.sections.shop = S.SHOP.create(gx); const sx = gx.sections.shop, tx = sx.stores[0]; sx.money = 1e6;
S.SHOP.actions.buyCat(gx, 0, 'milch'); assert.ok(!sx.cats.milch); // braucht Kühlregal
S.SHOP.actions.buyExtra(gx, 0, 'kuehl'); S.SHOP.actions.buyCat(gx, 0, 'milch'); assert.ok(sx.cats.milch && tx.extras.kuehl);
S.SHOP.actions.buyExtra(gx, 0, 'auto'); assert.ok(!tx.extras.auto); // erst ab Stufe 1
S.SHOP.actions.upgrade(gx, 0); assert.strictEqual(tx.level, 1); S.SHOP.actions.buyExtra(gx, 0, 'auto'); assert.ok(tx.extras.auto);
for (let i = 0; i < 9; i++) S.SHOP.actions.upgrade(gx, 0); assert.strictEqual(tx.level, 3); // nie über Großmarkt
S.SHOP.actions.setAuto(gx, 0, 'apfel:normal', '40'); runDay(gx);
assert.ok((tx.stock['apfel:normal'] || 0) + S.onShelves(tx, 'apfel:normal') >= 30);
S.SHOP.actions.setAuto(gx, 0, 'apfel:normal', '0'); assert.ok(!tx.auto['apfel:normal']);
// Verderben: kostet Ruf, bis das Regal geräumt ist
tx.shelves[0] = { sku: 'banane:normal', n: 5, age: 99 }; assert.ok(S.spoiled(tx.shelves[0]));
tx.rep = 0.6; const rep0 = tx.rep; S.SHOP.endDay(gx); assert.ok(Math.abs(tx.rep - (rep0 - 0.03)) < 1e-9);
S.SHOP.actions.fill(gx, 0, '0'); assert.strictEqual(tx.shelves[0].n, 5); // verdorben: nicht auffüllbar
S.SHOP.actions.clearShelf(gx, 0, '0'); assert.ok(!tx.shelves.some(S.spoiled));
const fresh = { sku: 'banane:normal', n: 5, age: 0 }; tx.shelves[0] = fresh; S.SHOP.endDay(gx); assert.strictEqual(fresh.age, 1);
// Express: Gebühr weg, Ware sofort da, Rest bleibt unterwegs; ohne Geld oder Bestellung passiert nichts
const ge = R.newGame(); ge.sections.shop = S.SHOP.create(ge); const se = ge.sections.shop, te = se.stores[0], X = S.SHOP.actions; se.money = 100;
X.express(ge, 0); assert.strictEqual(se.money, 100);
X.order(ge, 0, 'apfel:normal', '20'); X.order(ge, 0, 'wasser:normal', '10');
const feeA = S.expressFee(te, 'apfel:normal'), mE = se.money, bE = te.today.buy; assert.ok(feeA >= 2);
se.money = feeA - 0.01; X.express(ge, 0, 'apfel:normal'); assert.strictEqual(te.orders.length, 2); se.money = mE;
X.express(ge, 0, 'apfel:normal'); assert.strictEqual(te.stock['apfel:normal'], 20); assert.deepStrictEqual(te.orders, [{ sku: 'wasser:normal', n: 10 }]);
assert.ok(Math.abs(mE - feeA - se.money) < 1e-9 && Math.abs(te.today.buy - bE - feeA) < 1e-9);
X.express(ge, 0); assert.strictEqual(te.stock['wasser:normal'], 10); assert.strictEqual(te.orders.length, 0);
runDay(ge); assert.strictEqual(te.stock['wasser:normal'], 10); // kommt nicht doppelt
// Express ins zentrale Lager: Gebühr auf den Lagerpreis, Laden bleibt unberührt
X.express(ge, 0, '', 'lager'); // ohne Lager passiert nichts
se.lager = { stock: {}, orders: [] }; se.money = 1000; const teStock = JSON.stringify(te.stock);
X.order(ge, 0, 'apfel:normal', '40', 'lager'); X.order(ge, 0, 'wasser:normal', '40', 'lager');
const mL = se.money, lb = se.lagerBuy, feeL = S.expressFee(se.lager, 'apfel:normal', 0.85);
assert.ok(Math.abs(feeL - 40 * S.skuInfo('apfel:normal').buy * 0.85 * 0.3) < 0.01);
X.express(ge, 0, 'apfel:normal', 'lager'); assert.strictEqual(se.lager.stock['apfel:normal'], 40); assert.strictEqual(se.lager.orders.length, 1);
assert.ok(Math.abs(mL - feeL - se.money) < 1e-9 && Math.abs(se.lagerBuy - lb - feeL) < 1e-9);
X.express(ge, 0, '', 'lager'); assert.strictEqual(se.lager.stock['wasser:normal'], 40); assert.strictEqual(se.lager.orders.length, 0);
assert.strictEqual(JSON.stringify(te.stock), teStock); runDay(ge); assert.strictEqual(se.lager.stock['wasser:normal'], 40);
// Warnung vor dem Verderben: Bananen halten 4 Tage
const left = (age, n = 5, sku = 'banane:normal') => S.expiresIn({ sku, n, age });
assert.deepStrictEqual([left(2), left(3), left(4), left(5), left(4, 0), left(9, 5, 'wasser:normal')], [null, 1, 0, null, null, null]);
assert.strictEqual(left(0, 5, 'semmel:normal'), null); assert.strictEqual(left(1, 5, 'semmel:normal'), 0);
// Auffüller räumt aus dem Vorrat nach
S.SHOP.actions.hire(gx, 0, 'auffueller'); tx.shelves[1] = { sku: 'apfel:normal', n: 0, age: 0 }; tx.stock['apfel:normal'] = 30;
for (let i = 0; i < 5; i++) R.step(gx); assert.ok(tx.shelves[1].n > 0);
S.SHOP.actions.fire(gx, 0, 'auffueller'); assert.ok(!tx.staff.length);
// Zufriedenheit wird mitgezählt
const gq = R.newGame(); gq.sections.shop = S.SHOP.create(gq); for (let i = 0; i < 300; i++) R.step(gq);
assert.ok(gq.sections.shop.stores[0].today.happyN > 0 && gq.sections.shop.stores[0].today.happyN === gq.sections.shop.stores[0].today.customers);

// Laden beliefert das Restaurant mit Zutaten-Kisten
const gz = R.newGame(); gz.sections.shop = S.SHOP.create(gz); const sz = gz.sections.shop;
assert.strictEqual(R.supplyCost(gz, 10), 10); // keine Kisten
sz.stores[0].stock = { 'apfel:normal': 3, 'seife:normal': 9 }; S.SHOP.actions.packBoxes(gz, 0, '5');
assert.strictEqual(sz.boxes, 1); assert.strictEqual(sz.stores[0].stock['apfel:normal'] || 0, 0); assert.strictEqual(sz.stores[0].stock['seife:normal'], 9);
const m0 = sz.money; assert.strictEqual(R.supplyCost(gz, 10), 8); assert.strictEqual(sz.money, m0 + 8);
for (let i = 0; i < 5; i++) R.supplyCost(gz, 10); // Kiste (30 €) ist jetzt leer
assert.strictEqual(R.supplyCost(gz, 10), 10);
gz.money = -500; assert.strictEqual(R.supplyCost(gz, 10), 10); // pleite: normaler Preis, kein Fehler
// Restaurant-Tag mit Kisten verbraucht Kisten; Auto-Packen am Abend
sz.boxes = 50; runDay(gz); assert.ok(sz.boxes < 50);
sz.boxes = 0; sz.boxLeft = 0; sz.stores[0].stock = { 'karotte:normal': 30 }; S.SHOP.actions.setAutoBoxes(gz, 0, '5'); S.SHOP.endDay(gz);
assert.strictEqual(sz.boxes, 5); assert.strictEqual(sz.stores[0].stock['karotte:normal'], 15);
assert.strictEqual(R.deserialize(R.serialize(gz)).sections.shop.autoBoxes, 5);

// Laden: weitere Läden der Reihe nach
const gm = R.newGame(); gm.sections.shop = S.SHOP.create(gm); const sm = gm.sections.shop; sm.money = 1e6;
S.SHOP.actions.buyStore(gm, 0, '2'); assert.strictEqual(sm.stores.length, 1); // erst Laden 1
S.SHOP.actions.buyStore(gm, 0, '1'); assert.strictEqual(sm.stores[1].site, 1);
assert.strictEqual(sm.money, 1e6 - Math.round(R.SITES[1].cost * 0.6));
assert.ok(sm.stores[1].shelves.length > 0);
sm.money = 10; S.SHOP.actions.buyStore(gm, 0, '2'); assert.strictEqual(sm.stores.length, 2); // zu wenig Geld
const sl = R.deserialize(R.serialize(gm)).sections.shop; assert.strictEqual(sl.stores.length, 2);
runDay(gm); assert.ok(sm.stores.every(s => s.customers.length === 0) && sm.stores[1].feed.length > 0);

// Laden: Lager, LKW, Lieferaufträge
const gt = R.newGame(); gt.sections.shop = S.SHOP.create(gt); const sg = gt.sections.shop; sg.money = 1e6;
S.SHOP.actions.buyLager(gt, 0); assert.strictEqual(sg.lager, null); // braucht 2 Läden
S.SHOP.actions.buyStore(gt, 0, '1'); S.SHOP.actions.buyLager(gt, 0); S.SHOP.actions.buyTruck(gt, 0);
assert.ok(sg.lager && sg.trucks === 1);
const mBefore = sg.money; S.SHOP.actions.order(gt, 0, 'apfel:normal', '20', 'lager');
assert.ok(Math.abs(mBefore - sg.money - 20 * S.skuInfo('apfel:normal').buy * 0.85) < 1e-9); // Lager kauft 15 % billiger
runDay(gt); assert.strictEqual(sg.lager.stock['apfel:normal'], 20);
S.SHOP.actions.ship(gt, 1, 1, 'apfel:normal', '10'); assert.strictEqual(sg.trips.length, 1); assert.strictEqual(sg.lager.stock['apfel:normal'], 10);
S.SHOP.actions.ship(gt, 1, 1, 'apfel:normal', '10'); assert.strictEqual(sg.trips.length, 1); // nur 1 LKW
const st1 = sg.stores[1].stock['apfel:normal'] || 0;
for (let i = 0; i < 50; i++) R.step(gt);
assert.strictEqual(sg.trips.length, 0); assert.strictEqual(sg.stores[1].stock['apfel:normal'], st1 + 10);
assert.strictEqual(R.deserialize(R.serialize(gt)).sections.shop.lager.stock['apfel:normal'], 10);
// Dauerauftrag: füllt nach, wenn der Laden zu wenig hat
S.SHOP.actions.setRoute(gt, 0, 1, 'apfel:normal', '30'); sg.stores[1].stock = {};
while (gt.t % 60) R.step(gt); R.step(gt); assert.strictEqual(sg.trips.length, 1);
S.SHOP.actions.setRoute(gt, 0, 1, 'apfel:normal', '0'); assert.strictEqual(sg.routes.length, 0);

// Review-Fixes: Kassierer entlassen lässt keine Kunden in einer geschlossenen Kasse stehen
const gf = R.newGame(); gf.sections.shop = S.SHOP.create(gf); const sf = gf.sections.shop, tf0 = sf.stores[0]; sf.money = 1e4;
S.SHOP.actions.upgrade(gf, 0); S.SHOP.actions.hire(gf, 0, 'kassierer'); S.SHOP.actions.hire(gf, 0, 'kassierer');
while (gf.t < R.CLOSE - 5) R.step(gf);
tf0.lanes[1].q.push(...[1, 2, 3].map(() => { const c = { people: '🧒', wishes: [{ good: 'apfel', ok: true }], state: 'queue', t: 0, patience: 1e9, wait: 0, tol: 1, basket: [{ sku: 'apfel:normal', price: 1 }] }; tf0.customers.push(c); return c; }));
S.SHOP.actions.fire(gf, 0, 'kassierer');
let fsteps = 0; while (S.SHOP.busy(gf) && !gf.summary) { R.step(gf); fsteps++; } assert.ok(fsteps < 55, 'Laden hängt: ' + fsteps); // mit Fehler: erst HARD_CLOSE räumt
// Review-Fixes: kaputter/neuerer Spielstand crasht nicht
const bad = JSON.parse(R.serialize(gf)); const bs = bad.sections.shop;
bs.stores[0].extras = { kuehl: true, zukunft: true }; bs.stores[0].staff = [{ role: 'kassierer' }, { role: 'roboter' }]; bs.stores[0].level = 9;
bs.prices = { 'apfel:normal': 7, 'banane:normal': 0 };
const gbad = R.deserialize(JSON.stringify(bad)), sbad = gbad.sections.shop.stores[0];
assert.deepStrictEqual(Object.keys(sbad.extras), ['kuehl']); assert.strictEqual(sbad.staff.length, 1); assert.strictEqual(sbad.level, 3);
assert.ok(!('apfel:normal' in gbad.sections.shop.prices) && gbad.sections.shop.prices['banane:normal'] === 0);
assert.ok(Number.isFinite(S.sellPrice(gbad.sections.shop, 'apfel:normal'))); runDay(gbad);

// Aufgaben für Anfänger: neu = sichtbar, Aktionen haken ab, Fortgeschrittene (auch alte Spielstände ohne guide) sehen sie nicht
const { GUIDES, guideCheck, guideHTML } = require('./guide.js');
const ga = R.newGame(), ba = ga.branches[0];
assert.strictEqual(guideCheck(ga, 'shop'), null); // Laden noch zu
assert.strictEqual(guideCheck(ga, 'restaurant').task.id, 'gast');
ga.money = 1e4; R.ACTIONS.buyDecor(ga, ba, 'kerzen'); // außer der Reihe zählt auch
runDay(ga); let qa = guideCheck(ga, 'restaurant'); assert.ok(qa.task.id === 'tisch' && qa.done.deko && !qa.off);
R.ACTIONS.buyTable(ga, ba, 'in'); R.ACTIONS.buyRecipe(ga, ba, 'limo'); R.ACTIONS.price(ga, ba, 'limo', '1');
assert.strictEqual(guideCheck(ga, 'restaurant').task.id, 'preis'); // „normal“ antippen ist keine Änderung
R.ACTIONS.price(ga, ba, 'limo', '0'); R.ACTIONS.hire(ga, ba, 'koch'); ga.summary = { profit: 5 };
qa = guideCheck(ga, 'restaurant'); assert.ok(!qa.task && !qa.off && guideHTML(qa).includes('geschafft')); ga.summary = null;
R.ACTIONS.price(ga, ba, 'limo', '1'); assert.ok(!guideCheck(R.deserialize(R.serialize(ga)), 'restaurant').task); // bleibt erledigt, auch gespeichert
const veteran = JSON.parse(R.serialize(ga)); delete veteran.guide;
assert.ok(guideCheck(R.deserialize(JSON.stringify(veteran)), 'restaurant').off);
ga.sections.shop = S.SHOP.create(ga); const sa = ga.sections.shop, SA = S.SHOP.actions; sa.money = 1e4;
assert.strictEqual(guideCheck(ga, 'shop').task.id, 'kunde'); // Restaurant-Profi, aber neu im Laden
SA.fill(ga, 0, '0'); assert.ok(!sa.filled); // ohne Vorrat zählt Tippen nicht
SA.order(ga, 0, 'apfel:normal', '10'); assert.ok(guideCheck(ga, 'shop').done.bestellen);
while (!ga.summary) { R.step(ga); guideCheck(ga, 'shop'); } ga.summary = null; // wie im Spiel: nach jedem Takt prüfen
assert.strictEqual(guideCheck(ga, 'shop').task.id, 'regal');
SA.fill(ga, 0, '0'); SA.price(ga, 0, 'apfel:normal', '0'); SA.setShelf(ga, 0, 3, 'karotte:normal');
SA.upgrade(ga, 0); SA.buyCat(ga, 0, 'brot'); SA.hire(ga, 0, 'kassierer');
assert.ok(!guideCheck(ga, 'shop').task); delete ga.guide.shop; assert.ok(guideCheck(ga, 'shop').off);

// Bot spielt: kauft der Reihe nach, was er sich leisten kann
const game = R.newGame();
const A = R.ACTIONS, b = () => game.branches[0];
const plan = [
  () => A.buyTable(game, b(), 'in'), () => A.hire(game, b(), 'koch'), () => A.buyRecipe(game, b(), 'kaiserschmarrn'),
  () => A.buyRecipe(game, b(), 'limo'), () => A.buyTable(game, b(), 'in'), () => A.hire(game, b(), 'kellner'),
  () => A.buyDecor(game, b(), 'blumen'), () => A.buyEquip(game, b(), 'ofen'), () => A.buyRecipe(game, b(), 'pizza'),
  () => A.buyTable(game, b(), 'in'), () => A.buyRecipe(game, b(), 'tacos'), () => A.buyRecipe(game, b(), 'curry'),
  () => A.hire(game, b(), 'koch'), () => A.buyTerrace(game, b()), () => A.buyDecor(game, b(), 'pflanzen'),
  () => A.buyBranch(game, b(), 1),
];
let p = 0;
for (let day = 1; day <= 30; day++) {
  while (!game.summary) step();
  const s = game.summary; game.summary = null;
  const avg = s.happyN ? Math.round(s.happySum / s.happyN) : 0;
  console.log(`Tag ${String(s.day).padStart(2)} | Gäste ${String(s.guests).padStart(3)} verpasst ${String(s.missed + s.left).padStart(3)} | Umsatz ${s.revenue.toFixed(0).padStart(5)} Gewinn ${s.profit.toFixed(0).padStart(5)} | 😊 ${avg}% | Geld ${game.money.toFixed(0)} | Filialen ${game.branches.length}`);
  for (let tries = 0; tries < 3 && p < plan.length; tries++) {
    const before = JSON.stringify(R.serialize(game)); plan[p](); if (before !== JSON.stringify(R.serialize(game))) p++; else break;
  }
}
function step() { R.step(game); }
assert.ok(game.day === 31);
console.log('OK');

// Laden-Bot: räumt morgens ein, bestellt nach, baut aus
const gb2 = R.newGame(); gb2.sections.shop = S.SHOP.create(gb2);
const L = gb2.sections.shop, LA = S.SHOP.actions, st0 = () => L.stores[0];
const shopPlan = [
  () => LA.setShelf(gb2, 0, st0().shelves.length, 'karotte:normal'), () => LA.buyCat(gb2, 0, 'brot'), () => LA.upgrade(gb2, 0),
  () => LA.setShelf(gb2, 0, st0().shelves.length, 'brot:normal'), () => LA.setShelf(gb2, 0, st0().shelves.length, 'saft:normal'),
  () => LA.hire(gb2, 0, 'kassierer'), () => LA.buyExtra(gb2, 0, 'auto'), () => LA.buyCat(gb2, 0, 'suess'),
  () => LA.setShelf(gb2, 0, st0().shelves.length, 'schoko:normal'), () => LA.buyExtra(gb2, 0, 'kuehl'), () => LA.buyCat(gb2, 0, 'milch'),
  () => LA.setShelf(gb2, 0, st0().shelves.length, 'milch:normal'),
];
let sp = 0;
for (let day = 1; day <= 30; day++) {
  if (L.money < 80) R.transfer(gb2, 'restaurant', 'shop', 150); // Kind bucht um, wenn die Laden-Kasse knapp wird
  for (const x of st0().shelves) { if (S.spoiled(x)) LA.clearShelf(gb2, 0, st0().shelves.indexOf(x)); }
  st0().shelves.forEach((x, i) => { LA.fill(gb2, 0, i); if (st0().extras.auto) LA.setAuto(gb2, 0, x.sku, '40'); else LA.order(gb2, 0, x.sku, 'fill'); });
  for (let k = 0; k < 2; k++) { while (gb2.t < R.OPEN + 300 * (k + 1) && !gb2.summary) R.step(gb2); st0().shelves.forEach((x, i) => LA.fill(gb2, 0, i)); } // mittags nachräumen
  const sd = runDay(gb2), b0 = sd.sections.shop, tt = st0();
  console.log(`Laden Tag ${String(sd.day).padStart(2)} | Umsatz ${b0.revenue.toFixed(0).padStart(5)} Gewinn ${b0.profit.toFixed(0).padStart(5)} | Ruf ${(tt.rep * 100).toFixed(0)}% | Kasse ${L.money.toFixed(0)} | ${S.SHOP_LEVELS[tt.level].name}`);
  for (let tries = 0; tries < 3 && sp < shopPlan.length; tries++) {
    const before = JSON.stringify(L); shopPlan[sp](); if (before !== JSON.stringify(L)) sp++; else break;
  }
}
assert.strictEqual(gb2.day, 31); assert.ok(L.money > 0);
// Darstellung: jede Figur und jedes Gericht lässt sich zeichnen, Kochstationen verweisen auf echte Gerichte
const V = require('./view.js');
for (const e of ['👩', '👨‍🦱', '👱‍♀️', '👶', '👵', '🥳', '👩‍💼']) for (let seed = 0; seed < 64; seed++) assert.ok(!/undefined|NaN/.test(V.person(e, { seed, legs: true })));
for (const i of R.ITEMS.filter(x => x.kind === 'food')) assert.ok(V.station(i).includes(i.emoji));
for (const id of Object.keys(V.COOKING)) assert.ok(R.ITEMS.some(i => i.id === id), id);
console.log('OK');
