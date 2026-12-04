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

## Kinder-Profile & Cloud-Spielstand (Cloudflare Pages)
Beim Start: „Wer spielt heute?“ → Kind antippen → 4-stelliger Geheimcode. Neues Kind: Name, Bild, Code (2× eingeben).
Auf einem anderen Gerät: „Ich habe schon ein Restaurant …“ → Name + Code.

Ordner `cloud/`: Pages Function `POST /api/{create,login,save}`, Daten in Cloudflare KV (Binding `SAVES`, Schlüssel `p:<name>`).
Code wird serverseitig geprüft (gesalzener SHA-256), nach 5 Fehlversuchen 15 Min. gesperrt. Namen sind weltweit eindeutig.
Spielstand: lokal pro Kind + Cloud (jeden Spielabend, beim Verlassen, beim Abmelden); beim Anmelden gewinnt der neuere.
Deploy: `cd cloud && npx wrangler pages deploy --branch main`
