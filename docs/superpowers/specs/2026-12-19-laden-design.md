# Design: Spielbereich „Laden“ (Adrians Markt)

Stand: 2026-12-19 · Status: Entwurf, wartet auf Freigabe

## Warum

Adrians Restaurant ist ein Browser-Aufbauspiel für Kinder. Das Kind soll einen zweiten Spielbereich bekommen: Es leitet als Manager ein Lebensmittelgeschäft. Der Laden startet als kleiner Kiosk und wächst über die Zeit zu einer Ladenkette mit Lagern und Lieferungen. Später sollen weitere Spielbereiche dazukommen. Darum braucht das Spiel jetzt einen allgemeinen Rahmen für Bereiche und nicht nur einen Sonderfall „Laden“.

## Ziele

- Neuer Bereich 🛒 **Laden**, im selben Spiel und mit demselben Spielstand und Login wie das Restaurant.
- **Getrennte Kassen** pro Bereich. Das Kind kann **Geld von Hand umbuchen** (💸).
- Das Restaurant läuft ohne Laden genau wie heute. Der Laden ist ein Zusatz.
- Das Restaurant **kann** Zutaten im eigenen Laden kaufen: von Hand oder automatisch. Dann sind die Zutaten 20 % billiger, und der Laden verbucht den Umsatz.
- Fortschritt: Kiosk → kleiner Laden → Supermarkt → Großmarkt. Neue Warenkategorien, weitere Läden an den bekannten Standorten. Ab fortgeschrittenem Stand Lager und LKW-Logistik.
- Grafik im Stil der Restaurant-Straßenansicht (`street.js`): lustig, kindgerecht, möglichst realistisch, mit Gimmicks und Effekten.
- Neue Bereiche sollen sich später mit wenig Aufwand ergänzen lassen.

## Nicht-Ziele

- Kein eigener Spielstand oder eigenes Spiel für den Laden.
- Kein Umbau der Restaurant-Wirtschaft: Gerichte, Preise und Balance bleiben, wie sie sind.
- Keine Pflicht-Verknüpfung: Fehlende Ladenware blockiert nie ein Gericht im Restaurant.
- Kein Mehrspieler und kein Handel zwischen Kindern.
- Keine neuen Abhängigkeiten und kein Build-Schritt. Es bleibt reines HTML/CSS/JS.

## Anti-Ziele (wäre ein Fehlschlag, auch wenn es technisch läuft)

- Alte Spielstände gehen kaputt oder verlieren Geld bzw. Fortschritt.
- Das Restaurant wird schwerer oder spielt sich anders, wenn man den Laden ignoriert.
- Der Laden ist so kompliziert (Tabellen, Zahlenwüsten), dass ein Kind ihn nicht ohne Erklärung spielen kann.
- Nachschub per Hand wird zur lästigen Pflicht ohne Ausweg. Automatik muss früh genug erreichbar sein.

## Rahmenbedingungen

- Bestehende Struktur: `game.js` (Simulation oben, Darstellung unten, ~1100 Zeilen), `street.js` (SVG-Straßenansicht), `music.js`, `style.css`, `index.html`, `test.js` (Node, `assert`, Bot spielt 30 Tage). Cloud-Sync über `cloud/` (Cloudflare KV, speichert das ganze Spielstand-JSON).
- Die Darstellung baut alle 250 ms neu per `innerHTML`. Animationen nutzen den `--t`-Trick (negative Verzögerung = Echtzeit), damit sie beim Neuzeichnen nicht springen.
- Spielstand: `serialize`/`deserialize`. Das Feld `money` ist heute die einzige Kasse und gehört künftig dem Restaurant.
- Zutatenkosten im Restaurant entstehen heute pro Bestellung: Preis × 0,25 (Getränke) bzw. × 0,3 (Essen) × `ingredientMult(b, game)` (Zeilen ~331 und ~396).
- Der Tag endet heute, wenn das Restaurant nach `CLOSE` leer ist oder `HARD_CLOSE` erreicht ist (`step` → `endDay`).
- Sprache im Spiel: Deutsch, kindgerecht, mit Emojis. Tipps von einer Figur (Restaurant: „Adrian sagt“).

## Lösungswege (gewählt: 1)

1. **Bereiche als Bausteine (gewählt).** Eine Liste `SECTIONS`. Jeder Bereich hat eigenen Zustand, eigene Kasse, eigene Schritt-Funktion für Tag und Tagesende, eigene Darstellung und eigene Laden-Reiter. Kopfzeile, Uhr, Wetter, Tag, Spielstand und Cloud sind gemeinsam. Der Laden kommt in eine eigene Datei `shop.js`. Dafür muss das Restaurant einmal in diesen Rahmen umziehen, danach sind neue Bereiche billig. Gewählt, weil weitere Bereiche geplant sind.
2. Laden direkt in `game.js` einbauen. Am Anfang am schnellsten, wird mit jedem weiteren Bereich aber unübersichtlicher. Verworfen.
3. Eigene Seite `laden.html`. Saubere Trennung, aber Geld umbuchen, gemeinsame Uhr und Cloud-Spielstand werden umständlich. Verworfen.

## Entschieden (mit dem Auftraggeber)

- Zusammenspiel Variante **B**: Ein Spiel mit getrennten Kassen und manuellem Umbuchen zwischen den Bereichen.
- Weg **1** (Bausteine).
- Spielablauf des Ladens wie im Folgenden beschrieben (vorgeschlagen und mit „ok“ bestätigt).

## Spielrahmen (Bereiche)

- Kopfzeile: ein Reiter pro Bereich mit Kassenstand (`🍽️ Restaurant 1.240 €`, `🛒 Laden 380 €`), ein Knopf 💸 **Geld umbuchen**, und die gemeinsamen Anzeigen (Tag, Wetter, Uhr, Tempo, Musik).
- Umbuchen: Fenster „Von [Bereich] → an [Bereich]: Betrag“ mit Schnellknöpfen (50 / 100 / 500 / alles). Man kann nur vorhandenes Geld buchen, nie ins Minus. Das Umbuchen kostet nichts.
- Spielzeit: Alle Bereiche laufen gleichzeitig mit derselben Uhr, auch der Bereich, den man gerade nicht sieht. Der Tag endet erst, wenn alle Bereiche fertig sind (jeder Bereich meldet „fertig“: das Restaurant wie bisher, der Laden, wenn er nach Ladenschluss leer ist).
- Tagesabschluss: ein gemeinsames Fenster mit je einem Block pro Bereich (Einnahmen, Kosten, Gewinn).
- Steuern: getrennt pro Bereich mit derselben Stufen-Tabelle `TAX`. *(Entscheidung des Bauenden: so verhindert Umbuchen keine Steuern, und die Bereiche bleiben unabhängig.)*
- Ein Bereich läuft erst, wenn er eröffnet ist. Vorher wird seine Schritt-Funktion gar nicht aufgerufen. So liefert der Restaurant-Bot ohne Laden genau dieselben Ergebnisse wie heute.
- Der Laden hat ein eigenes `HARD_CLOSE` wie das Restaurant. Kunden, die dann noch im Laden sind, gehen ohne Wertung. Der Tag kann also nicht hängen bleiben.
- Kassen dürfen ins Minus gehen, wie heute beim Restaurant (Tipp: „Schulden! Buch Geld um oder spar“). Die Bereiche sind finanziell unabhängig. Verluste verrechnen sich nicht.
- Das Restaurant behält seine bisherigen Felder auf oberster Ebene im Spielstand (`money`, `branches`, …). Ein kleiner Adapter macht daraus den Bereich „restaurant“. Es gibt keine Umwandlung alter Spielstände. Neue Bereiche speichern unter `sections.<id>`.
- Die Darstellung nutzt dasselbe Muster wie heute: Seitenteil und Reiter werden nur neu gebaut, wenn sich etwas geändert hat (`shopDirty`). Im Spielfeld gibt es keine Eingabefelder, Mengen wählt man per Knopf (+10 / +20 / auffüllen). Das Umbuchen-Fenster liegt im `#modal`, und die Uhr pausiert, solange es offen ist (wie heute).
- Der Laden wird freigeschaltet, sobald das Restaurant einmal 1.000 € Kasse hatte oder ab Tag 5. Der Kiosk ist geschenkt: Er startet mit 100 € in der Kasse und einem kleinen Startvorrat (Äpfel, Bananen, Wasser). Das Kind kann also sofort spielen, auch wenn das Restaurant gerade pleite ist. Ein Erklärtext zeigt beim ersten Öffnen, wie Umbuchen geht. *(Entscheidung des Bauenden, Zahlen sind Balance.)*

## Der Laden

### Tagesablauf
- Öffnungszeit wie beim Restaurant (10–22 Uhr), Andrang über den Tag nach einer eigenen Kurve (Spitze morgens und am späten Nachmittag).
- Kunden kommen mit einem Wunsch, z. B. „🍎 Äpfel“, „🍎 Äpfel aus 🇮🇹“, „🥛 Bio-Milch“ oder „irgendwas Süßes 🍫“. Sie nehmen die Ware aus dem Regal, stellen sich an die Kasse, zahlen und gehen. Manche haben mehrere Wünsche auf einem Einkaufszettel.
- Ist das Regal leer, die Kasse zu lang oder die Geduld weg, geht der Kunde traurig. Ein Feed zeigt wie im Restaurant, was die Kunden denken („😞 Keine Bananen da!“).
- Der Ruf (Sterne) bestimmt den Andrang, wie im Restaurant.

### Waren
- Kategorien (freischaltbar, mit Preis): 🥦 Obst & Gemüse (Start), 🧃 Getränke (Start), 🍞 Brot & Gebäck, 🥛 Milchprodukte, 🍫 Süßes, 🧀 Käse & Wurst, ❄️ Tiefkühl, 🧴 Haushalt, 🌍 Spezialitäten der Welt (nutzt die Länder aus `CULTURES`).
- Jede Kategorie hat mehrere Waren (z. B. 🍎 Äpfel, 🍌 Bananen, 🥕 Karotten). Jede Ware hat Varianten: Herkunft (Flagge), Bio 🌱 und Billig- oder Markenware. Varianten unterscheiden sich in Einkaufspreis, Verkaufspreis und darin, welche Kunden sie wollen.
- Manche Kategorien brauchen Ausstattung: 🧊 Kühlregal (Milch, Käse), ❄️ Tiefkühltruhe, 🥖 Backofen (frisches Brot duftet → mehr Kunden).
- Frische Waren (Obst, Brot, Milch) verderben nach einigen Tagen. Verdorbenes zeigt lustige Effekte (🪰 fliegt) und kostet Ruf, bis es weg ist. *(Vorschlag des Bauenden; abschaltbar per Konstante, falls zu schwer.)*
- Preisstufen günstig / normal / teuer wie im Restaurant (`LEVELS`).

### Regale und Bestand
- Jede Ware im Sortiment belegt einen Regalplatz mit Füllstand (z. B. 0–20 Stück). Die Regalplätze hängen an der Ausbaustufe.
- Der Laden hat einen kleinen Vorrat im Hinterzimmer. Ein Regalauffüller (oder das Kind per Klick auf ein Regal) räumt aus dem Vorrat nach.

### Nachschub
- Beim Großhändler bestellen: Ware und Menge wählen. Die Lieferung kommt am nächsten Morgen. 🚚 Animation am Laden.
- Von Hand: Das Kind tippt auf „Bestellen“. Für Kinder einfach: „+10 / +20 / auffüllen“.
- Später freischaltbar: 🤖 **Auto-Bestellung** pro Ware („halte immer mindestens N da“). Muss früh genug kommen (Anti-Ziel), etwa ab der Stufe „kleiner Laden“.
- Personal: 🧑‍💼 Kassierer (eine Kasse ohne Kassierer bedient das Kind bzw. der Chef langsamer), 📦 Regalauffüller, später 🚚 Fahrer (Logistik). Lohn pro Tag wie im Restaurant.

### Ausbau
- Stufen: 🏪 Kiosk (2 Regale, 1 Kasse) → kleiner Laden → Supermarkt → Großmarkt. Jede Stufe bringt mehr Regalplätze, mehr Kassen, mehr Kunden und höhere Miete. Jede Stufe sieht von außen anders aus.
- Extras (wie beim Restaurant): Einkaufswagen 🛒 (Kunden kaufen mehr), Parkplatz, Bäckerecke, Pfandautomat, Kinder-Spielecke, Werbung (Prospekte, Plakat …).
- Weitere Läden an den Standorten aus `SITES` (andere Kunden-Wünsche je Standort: Bergdorf will Käse, Seeufer Eis, Bahnhof Snacks und Getränke). Teurere Lage = mehr Kunden, höhere Kosten (`lage()` wie beim Restaurant).

### Logistik (ab fortgeschrittenem Stand)
- Freigeschaltet ab zwei Läden.
- 🏭 **Lager** kaufen: Dorthin liefert der Großhändler günstiger (Mengenrabatt) und mit großem Vorrat.
- 🚚 **LKWs** fahren vom Lager zu den Läden. Die Fahrzeit hängt von der Entfernung ab (Standort-Index als Entfernung). Eine Übersichtskarte zeigt Läden, Lager und fahrende LKWs.
- Lieferaufträge: von Hand („Bring 40 🍎 vom Lager nach 🏰 Altstadt“) oder als Dauerauftrag (nachfüllen, wenn der Laden unter N fällt).
- Mehr LKWs = mehr gleichzeitige Fahrten. Ein LKW kostet einmalig plus Lohn für den Fahrer.

### Großkunde Restaurant
- Im Laden gibt es einen Großkunden „🍽️ Adrians Restaurant“. Das Kind liefert ihm **Zutaten-Kisten** 📦: per Knopf „Zutaten liefern“ (Menge wählen) oder mit dem Schalter „automatisch“ (jeden Morgen auffüllen auf N Kisten). Eine Kiste wird aus dem Ladenvorrat gepackt und verbraucht z. B. 1 Gemüse + 1 Milchprodukt oder Getränk, je nach Sortiment.
- Die Kisten liegen in einem gemeinsamen Restaurant-Vorrat für **alle** Restaurant-Filialen. *(Entscheidung des Bauenden: kein Zuordnen „welcher Laden beliefert welche Filiale“. Geliefert wird aus dem ersten Laden bzw. später aus dem Lager.)*
- Abrechnung **pro Bestellung**, genau an den heutigen Stellen (`placeOrder` ~331, `finishJob` ~396). Ist eine Kiste angebrochen, kostet die Zutat nur 80 % (Faktor `0.8` zusätzlich in `ingredientMult`). Dieses Geld geht an die **Laden-Kasse** statt ins Nichts. Jede Kiste reicht für eine feste Zutaten-Summe (z. B. 30 €). Ist der Vorrat leer, gilt der normale Preis wie heute.
- Es gibt keine Vorkasse. Deshalb blockiert der Laden nie ein Gericht und bringt das Restaurant nie wegen einer Lieferung ins Minus. Ohne Laden ist der Faktor 1 und alles bleibt wie bisher.

### Darstellung
- Straßenansicht wie beim Restaurant, eigene Funktion in `shop.js`: Fassade je Ausbaustufe (Kiosk-Bude mit Klappladen → Ladenzeile → Supermarkt mit Glasfront und Schiebetür → Großmarkt mit Parkplatz), Schild „Adrians Markt“, Standort-Hintergrund und Adresse aus `street.js` wiederverwenden. Tageszeit, Wetter, Kunden mit Einkaufstüten, Lieferwagen am Morgen.
- Innenansicht: Regale mit Waren als Emojis und Füllstand-Balken, Kasse mit Warteschlange, Kunden mit Gedankenblase für ihren Wunsch. Fliesenboden und Preisschilder.
- Gimmicks (Auswahl, mehr erwünscht): Kasse macht „Piep“ mit fliegenden Münzen 🪙, ein umgekippter Einkaufswagen, ein Kind am Süßigkeitenregal, eine Taube klaut ein Brötchen, Sonderangebot-Blinkschild, Schiebetür geht auf und zu, frisches Brot dampft, „Ausverkauft!“-Stempel.
- Rechte Spalte mit Reitern: 📦 Waren · 🚚 Einkauf · 🏗️ Ausbau · 👥 Team · 🏙️ Läden · 🏭 Lager (erst wenn freigeschaltet).
- Tipps von einer Figur („Adrian sagt“), wie im Restaurant.

```
[🍽️ Restaurant 1.240 €] [🛒 Laden 380 €] [💸]   Tag 5 ☀️ 14:20
┌ Straßenansicht: Kiosk mit Markise, Kunden laufen rein ┐
│ 🥕🍎🥛 Regale (Füllstand-Balken)   🧾 Kasse: 🧑🧒👵   │
└──────────────────────────────────────────────────────┘
Rechts: Waren · Einkauf · Ausbau · Team · Läden · Lager
```

## Spielstand und Kompatibilität

- Alte Spielstände ohne Laden-Teil laden fehlerfrei. Das bisherige `money` bleibt die Restaurant-Kasse, der Laden startet „noch nicht eröffnet“.
- Der Laden-Zustand kommt als eigenes Feld ins Spielstand-JSON (z. B. `sections.shop`), damit der Cloud-Server nichts ändern muss.
- `savedAt`-Vergleich und Cloud-Sync bleiben unverändert.

## Tests

- `test.js` wird erweitert: Speichern und Laden mit und ohne Laden-Teil (auch ein alter Spielstand), Umbuchen (kein Minus, Summe bleibt gleich), Kunde kauft und Bestand sinkt, leeres Regal macht traurige Kunden, Lieferung kommt am nächsten Morgen, Auto-Bestellung, Großkunde Restaurant senkt die Zutatenkosten um 20 %, und ein Bot spielt den Laden 30 Tage (Balance-Ausgabe wie beim Restaurant).
- Das bestehende Restaurant-Verhalten bleibt gleich: Der Restaurant-Bot liefert ohne Laden dieselben Ergebnisse wie vorher.

## Dem Bauenden überlassen

- Alle Zahlen und die Balance (Preise, Margen, Andrang, Löhne, Haltbarkeit, Kosten der Stufen).
- Genaue Warenliste und Varianten pro Kategorie.
- Aufteilung der Dateien über `shop.js` hinaus (z. B. `sections.js` für den Rahmen) und die genaue Schnittstelle eines Bereichs.
- Welche Gimmicks zuerst kommen. Gimmicks dürfen nichts am Spiel verändern.
- Reihenfolge der Umsetzung. Vorschlag: Rahmen und Umbuchen → Kiosk mit Hand-Nachschub → Ausbau, Kategorien, Personal, Automatik → Großkunde Restaurant → mehrere Läden → Lager und LKWs.
