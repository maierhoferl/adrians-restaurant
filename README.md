# 🍽️ Adrians Restaurant

Browser-Aufbauspiel: vom ersten Tisch zur Restaurantkette. Reines HTML/CSS/JS, kein Build, kein Server.
Spielstand liegt im `localStorage` des Browsers.

## Lokal spielen
`index.html` im Browser öffnen (oder `python3 -m http.server` und http://localhost:8000).

## Test
`node test.js` – prüft Kernlogik und spielt 30 Tage mit einem Bot (zeigt Wirtschaftsbalance).

## Veröffentlichen
**GitHub Pages:** Repo pushen → Settings → Pages → „Deploy from a branch“ → `main` / root.
**Cloudflare Pages:** Repo verbinden, Build-Befehl leer lassen, Ausgabeordner `/`.

## Balancing
Alle Zahlen (Preise, Löhne, Geduld, Gästeandrang) stehen als Konstanten oben in `game.js`.
Gegen Langeweile im Late-Game: `TRENDS` (wechselnde Gäste-Stimmungen, oft gegen Angebotenes), `TAX` (Steuer-Stufen),
`lage()` (bessere Filiale = alles teurer) und `expectation()` (gute Lage + guter Ruf = anspruchsvollere Gäste).

## 🎓 Aufgaben für Anfänger
`guide.js`: kurze Aufgaben erklären Restaurant und Laden Schritt für Schritt, der passende Knopf leuchtet. Wer beim ersten Prüfen
schon mindestens 5 Aufgaben erfüllt oder den Bereich ausgebaut hat, sieht sie nicht; offene lassen sich unten mit „🎓 Aufgaben“ einblenden.

## Kinder-Profile & Cloud-Spielstand (Cloudflare Pages)
Beim Start: „Wer spielt heute?“ → Kind antippen → 4-stelliger Geheimcode. Neues Kind: Name, Bild, Code (2× eingeben).
Auf einem anderen Gerät: „Ich habe schon ein Restaurant …“ → Name + Code.

Ordner `cloud/`: Pages Function `POST /api/{create,login,save}`, Daten in Cloudflare KV (Binding `SAVES`, Schlüssel `p:<name>`).
Code wird serverseitig geprüft (gesalzener SHA-256), nach 5 Fehlversuchen 15 Min. gesperrt. Namen sind weltweit eindeutig.
Spielstand: lokal pro Kind + Cloud (jeden Spielabend, beim Verlassen, beim Abmelden); beim Anmelden gewinnt der neuere.
Deploy: `cd cloud && npx wrangler pages deploy --branch main`

## 🛒 Laden (Adrians Markt)
Zweiter Spielbereich mit eigener Kasse. Wird am Abend von Tag 5 freigeschaltet (oder sobald das Restaurant 1.000 € hat):
ein geschenkter Kiosk mit 100 € und etwas Obst und Wasser. Oben wechselt man per Reiter zwischen 🍽️ und 🛒;
💸 bucht Geld zwischen den Kassen um.

- Kunden kommen mit Wünschen (Ware, Variante wie 🌱 Bio oder Herkunft 🇮🇹, oder eine Warengruppe), nehmen Ware aus dem Regal und zahlen an der Kasse.
- Nachschub beim Großhändler (kommt am nächsten Morgen in den Vorrat, mit ⚡ Express gegen Gebühr sofort), Regal antippen = einräumen. Ab „kleiner Laden“ gibt es 🤖 Auto-Bestellung.
- Ausbau: Kiosk → kleiner Laden → Supermarkt → Großmarkt; Warengruppen, Ausstattung (Kühlregal, Tiefkühltruhe …), Personal. Frische Ware verdirbt (`SPOIL` in `shop.js`).
- 🍽️ Großkunde: Zutaten-Kisten machen die Restaurant-Zutaten 20 % billiger, das Geld geht an den Laden.
- Ab 2 Läden: 🏭 Lager (15 % billiger einkaufen) und 🚚 LKWs mit Lieferkarte und Daueraufträgen.

Balancing: Konstanten oben in `shop.js` (`BASE_ARRIVAL`, `BUY_FACTOR`, `SHELF_CAP`, `SHOP_LEVELS`, `EXTRAS`, `BOX_VALUE` …).
Neue Spielbereiche: Objekt in `SECTIONS` registrieren (siehe Kopf von `shop.js` und `SECTIONS` in `game.js`).
