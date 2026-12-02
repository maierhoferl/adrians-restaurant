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

## Cloud-Spielstand (Cloudflare Pages)
Ordner `cloud/`: Pages Function `GET/PUT /api/save/<SPIELCODE>`, Speicher in Cloudflare KV (Binding `SAVES`).
Im Spiel: „☁️ Cloud-Spielstand“ → Code (z. B. `KIWI-PASTA-2071`) aufschreiben → auf anderem Gerät eingeben.
Automatisch hochgeladen jeden Spielabend und beim Verlassen der Seite; beim Start gewinnt der neuere Stand.
Deploy: `cd cloud && npx wrangler pages deploy --branch main`
