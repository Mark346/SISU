# Zoofi – regels voor wijzigingen

## Beveiliging (niet breken)
- **CSP in elke pagina.** Elke HTML-pagina heeft direct na `<meta charset="utf-8">` dezelfde `Content-Security-Policy`-metatag en `<script src="shared/kader.js"></script>` (vanuit `shared/`: `kader.js`). Een nieuwe pagina krijgt die ook: kopieer ze uit `index.html`.
- **Geen inline code.** Dus geen `<script>…</script>` met code erin, en geen `onclick="…"` of andere `on…=`-attributen, ook niet in HTML die via `innerHTML` wordt gemaakt. De code van een pagina staat in `js/<pagina>.js`; koppel events met `addEventListener` of `.onclick = …`.
- **Geen code uit tekst.** Gebruik geen `eval`, `new Function`, `setTimeout('tekst')` of `javascript:`-links.
- **Niets van andere sites laden.** Geen scripts, CSS of lettertypen van CDN's of Google Fonts. Bibliotheken komen in `shared/vendor/`, lettertypen in `fonts/`. Is een nieuwe externe API nodig, voeg de host dan toe aan `connect-src` (en zo nodig `img-src`) in de CSP van álle pagina's.
- **Alles escapen.** Alles uit schouwdata, Supabase of invoer dat in HTML terechtkomt, gaat via `esc()`. Kleuren in `style=` gaan via `kl()`.
- **Database.** Wijzigingen alleen via een nieuw genummerd bestand in `supabase/`. Nooit de `service_role`-sleutel in de code; alleen de publieke sleutel in `shared/online.js`.

## Elke wijziging
- Nieuwe bestanden komen in `FILES` in `sw.js`.
- Verhoog de versie: de cachenaam in `sw.js`, de `?v=`-nummers en `shared/versie.js`.
- Verander niets aan het logo en de rij gekleurde bolletjes.
