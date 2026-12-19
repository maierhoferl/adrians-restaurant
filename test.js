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
