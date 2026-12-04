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
