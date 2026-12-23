'use strict';
// Aufgaben für Anfänger, pro Spielbereich. Eine Aufgabe zählt, sobald done() einmal wahr war – die Reihenfolge ist egal.
// Fortschritt: game.guide[bereich] = { done: { id: true }, off, last }. off = ausgeblendet (unten per 🎓 zurückholbar).
// tab = Reiter rechts, at = Knöpfe, die leuchten sollen (CSS-Auswahl, beides optional).
const priceChanged = prices => Object.values(prices).some(lv => lv !== 1);
const GUIDES = {
  restaurant: {
    state: g => g,
    pro: g => g.branches.length > 1,
    tasks: [
      { id: 'gast', icon: '👀', name: 'Bediene deinen ersten Gast', done: g => g.day > 1 || g.branches.some(b => b.today.guests > 0),
        text: 'Gleich kommt jemand! Über dem Tisch siehst du 💭, was der Gast sich wünscht. Adrian kocht und serviert ganz allein. Nach dem Essen bezahlt der Gast.' },
      { id: 'tisch', icon: '🪑', name: 'Kauf einen zweiten Tisch', done: g => g.branches.some(b => b.tables.length > 1), tab: 'einrichtung', at: '#shop [data-a="buyTable|in"]',
        text: 'An jedem Tisch sitzt nur eine Gruppe. Ist alles voll, gehen Gäste wieder weg. Mehr Tische = mehr Gäste!' },
      { id: 'rezept', icon: '📖', name: 'Lerne ein neues Rezept', done: g => Object.keys(g.recipes).length > 2, tab: 'karte', at: '#shop [data-a^="buyRecipe|"]',
        text: 'Gäste wollen Verschiedenes essen und trinken. Findet jeder etwas, sind sie glücklich 😍 und kommen wieder. Tipp: Getränke sind am billigsten!' },
      { id: 'preis', icon: '💶', name: 'Ändere einen Preis', done: g => priceChanged(g.prices), tab: 'karte', at: '#shop .lv[data-a^="price|"]:not(.on)',
        text: '🟢 günstig lockt mehr Gäste an. 🔴 teuer bringt mehr Geld, aber sparsame Gäste ärgern sich. Probier es aus – du kannst es jederzeit zurückstellen.' },
      { id: 'koch', icon: '🧑‍🍳', name: 'Stell einen Helfer ein', done: g => g.branches[0].staff.some(w => w.role !== 'chef'), tab: 'team', at: '#shop [data-a^="hire|"]',
        text: 'Adrian kann nur eins nach dem anderen. Ein Koch 🧑‍🍳 kocht, ein Kellner 🤵 bedient – dann warten die Gäste kürzer. Achtung: Den Lohn zahlst du jeden Abend!' },
      { id: 'deko', icon: '🌸', name: 'Mach es gemütlich', done: g => g.branches.some(b => Object.keys(b.decor).length > 0), tab: 'deko', at: '#shop [data-a^="buyDecor|"]',
        text: 'Viele Gäste wünschen sich ein schönes Restaurant. Deko kaufst du nur einmal und sie wirkt für immer. Fang mit etwas Kleinem an, z. B. Kerzen 🕯️.' },
      { id: 'gewinn', icon: '🌙', name: 'Schaff einen Tag mit Gewinn', done: g => g.summary?.profit > 0,
        text: 'Um 22 Uhr ist Schluss und du siehst die Abrechnung. Gewinn heißt: Du hast mehr eingenommen, als Zutaten, Miete und Löhne gekostet haben. Spar heute lieber beim Personal, wenn wenig los ist!' },
    ],
  },
  shop: {
    state: g => g.sections.shop,
    pro: s => s.stores.length > 1 || s.stores[0].level > 0,
    tasks: [
      { id: 'kunde', icon: '👀', name: 'Verkaufe etwas an einen Kunden', done: s => s.stores.some(st => st.feed.some(f => f.bill > 0)),
        text: 'Kunden suchen etwas 💭 und nehmen es aus dem Regal. Dann bezahlen sie an der Kasse 🧾. Schau einfach zu – du kassierst automatisch.' },
      { id: 'bestellen', icon: '🚚', name: 'Bestell Nachschub', done: s => s.stores.some(st => st.orders.some(o => st.shelves.some(x => x.sku === o.sku))), tab: 'einkauf',
        at: '#shop :is([data-a^="order|apfel:normal|"], [data-a^="order|banane:normal|"], [data-a^="order|wasser:normal|"])',
        text: 'Die Regale werden langsam leer. Bestell Äpfel 🍎, Bananen 🍌 oder Wasser 💧. Du zahlst sofort, die Lieferung kommt morgen früh.' },
      { id: 'regal', icon: '👆', name: 'Füll ein Regal auf', done: s => !!s.filled,
        at: s => s.stores[0].shelves.map((x, i) => s.stores[0].stock[x.sku] ? `#floor [data-a="fill|${i}"]` : '').filter(Boolean).join(', '),
        text: 'Deine Lieferung kommt am nächsten Morgen in den Vorrat. Tipp dann auf das Regal mit dieser Ware! Leere Regale machen Kunden traurig. Obst verdirbt nach ein paar Tagen 🪰 – bestell also nicht zu viel.' },
      { id: 'preis', icon: '💶', name: 'Ändere einen Preis', done: s => priceChanged(s.prices), tab: 'waren', at: '#shop .lv[data-a^="price|"]:not(.on)',
        text: 'Du verdienst, weil du teurer verkaufst, als du einkaufst. 🟢 günstig macht Kunden froh, 🔴 teuer bringt mehr Geld pro Stück – aber manche meckern.' },
      { id: 'ware', icon: '➕', name: 'Stell eine neue Ware ins freie Regal', done: s => s.stores.some(st => st.shelves.length > 3), tab: 'waren', at: '#shop .mk-pick',
        text: 'Mehr Auswahl = mehr glückliche Kunden. Such dir eine Ware aus, z. B. Karotten 🥕. Das Regal ist zuerst leer: Bestell die Ware danach bei 🚚 Einkauf!' },
      { id: 'ausbau', icon: '🏬', name: 'Bau den Kiosk zum kleinen Laden aus', done: s => s.stores.some(st => st.level > 0), tab: 'ausbau', at: '#shop [data-a="upgrade"]',
        text: 'Dann hast du 8 Regale und es kommen mehr Kunden. Das kostet viel, also spar ein paar Tage. Mit 💸 oben kannst du auch Geld vom Restaurant holen.' },
      { id: 'gruppe', icon: '🍞', name: 'Schalte eine neue Warengruppe frei', done: s => Object.keys(s.cats).length > 2, tab: 'ausbau', at: '#shop [data-a^="buyCat|"]',
        text: 'Viele Kunden fragen nach Brot 🍞 oder Süßem 🍫. Danach die neue Ware bestellen und ins Regal stellen. Manche Gruppen brauchen erst ein Gerät, z. B. ein Kühlregal 🧊.' },
      { id: 'team', icon: '🧑‍💼', name: 'Stell jemanden ein', done: s => s.stores.some(st => st.staff.length > 0), tab: 'team', at: '#shop [data-a^="hire|"]',
        text: 'Ein Kassierer 🧑‍💼 macht die Schlange kürzer, ein Auffüller 📦 räumt die Regale für dich ein. Den Lohn zahlst du jeden Abend.' },
    ],
  },
};

// Hakt Erledigtes ab. Beim ersten Mal wird geprüft, ob das Kind den Bereich schon kann – dann bleiben die Aufgaben ausgeblendet.
function guideCheck(game, sec) {
  const guide = GUIDES[sec], s = guide?.state(game);
  if (!s) return null;
  const first = !game.guide[sec], p = game.guide[sec] ||= { done: {}, off: false };
  for (const t of guide.tasks) if (!p.done[t.id] && t.done(s)) { p.done[t.id] = true; p.last = t.id; }
  const n = guide.tasks.filter(t => p.done[t.id]).length;
  if (first) { delete p.last; p.off = n >= 5 || guide.pro(s); }
  const task = guide.tasks.find(t => !p.done[t.id]), at = (typeof task?.at === 'function' ? task.at(s) : task?.at) || '';
  return { ...p, n, tasks: guide.tasks, task, at, last: guide.tasks.find(t => t.id === p.last) };
}
function guideHTML(q) {
  if (q.off) return '';
  const dots = `<span class="gdots" role="img" aria-label="${q.n} von ${q.tasks.length} Aufgaben geschafft">${q.tasks.map(t => q.done[t.id] ? '⭐' : '<i></i>').join('')}</span>`;
  if (!q.task) return `<div class="ghead"><b>🎓 Alle Aufgaben geschafft!</b>${dots}</div><p>🎉 Super gemacht! Jetzt kennst du die wichtigsten Regeln. Adrian gibt dir weiter Tipps.</p><button class="buy" data-a="guideOff">Fertig ✅</button>`;
  const t = q.task;
  return `<div class="ghead"><b>🎓 Aufgabe</b>${dots}<button class="gx" data-a="guideOff" title="Aufgaben ausblenden">Ausblenden</button></div>
    ${q.last ? `<p class="gok">✅ Geschafft: ${q.last.name}</p>` : ''}
    <h3>${t.icon} ${t.name}</h3><p>${t.text}</p>${t.tab || q.at ? '<button class="buy" data-a="guideShow">👉 Zeig mir, wo</button>' : ''}`;
}
// Was gerade leuchten soll: erst der richtige Reiter, dann die Knöpfe darin.
function guideGlow(q) {
  if (q.off || !q.task) return '';
  const tab = q.task.tab && `#tabs [data-a="tab|${q.task.tab}"]:not(.on)`;
  const sel = [tab, q.at && `:is(${q.at}):not(:disabled)`].filter(Boolean).join(', ');
  return sel && `${sel} { outline: 4px solid #fab005; outline-offset: 2px; }`;
}

if (typeof module !== 'undefined') module.exports = { GUIDES, guideCheck, guideHTML, guideGlow };
