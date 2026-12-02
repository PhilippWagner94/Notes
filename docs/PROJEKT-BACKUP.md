# Notizen – Projekt-Backup für Claude

Stand, Entscheidungen und Konventionen, damit ein neuer Chat nahtlos weitermachen kann. Konzept: `docs/KONZEPT.md`.

## Eckdaten
- Repo: https://github.com/PhilippWagner94/Notes · App: https://philippwagner94.github.io/Notes/
- Nutzer: Philipp (iPhone, Farbe grün) und Franzi (Android, Farbe blau)
- Stack: React 18, TypeScript strict, Vite 5, vite-plugin-pwa, Vitest, HashRouter, GitHub Pages über Actions (`.github/workflows/deploy.yml`)
- Speicher: `localStorage` `notizen:daten:v1` (Zustand), `notizen:einstellungen:v1` (Ich bin, Token, PIN-Frage beantwortet)
- Abgleich: `Apps_privat/notizen/notizen.json` über die GitHub-API (`lib/githubSync.ts`, aus Weltreise übernommen)
- Inhalte mit persönlichen Daten (Karibik-Checklisten, Hochzeit) **nie** ins Repo, nur als `*.notizen.json` direkt an Philipp (steht in `.gitignore`)

## Aufbau des Codes
```
app/src/
  core/typen.ts        Datenmodell, Personen, Farben, Listentypen
  data/einkauf.ts      feste Einkaufsgruppen (Phase 2)
  lib/listen.ts        reine Fachlogik: Abfragen, Punkte, Abschnitte, Sortieren, Wiederverwenden, Suche
  lib/merge.ts         Zusammenführen (Punkte einzeln, Grabsteine, PIN je Person)
  lib/pin.ts           PIN-Hash (PBKDF2, Web Crypto)
  lib/githubSync.ts    lesen → zusammenführen → schreiben mit sha
  lib/datei.ts         Dateiformat *.notizen.json
  lib/weltreise.ts     Token und Person aus Weltreise übernehmen
  lib/datum.ts         Countdown, Datumsformate
  store/store.ts       Zustand, Aktionen, Entsperren
  store/sync.ts        automatischer Abgleich (Start, nach Änderung 2 s, sichtbar alle 30 s)
  components/          ui.tsx (aus Weltreise), Pin.tsx, Eintraege.tsx, Fehlergrenze.tsx
  features/            start, bereich (Bereich + Kategorie), liste, suche, archiv, mehr
```

## Konventionen
- Neue Logik zuerst als reine Funktion in `lib/` mit Test, Oberfläche dünn halten.
- Jede Änderung an Listen über `listeAendern(id, (l, a) => reineFunktion(l, a, …))`, damit Zeitstempel und Person stimmen.
- Löschen immer als Grabstein (`geloescht: true`), aufgeräumt nach 90 Tagen.
- Punkte haben eigene Zeitstempel → gleichzeitiges Bearbeiten auf zwei Handys verliert nichts.
- Sortieren mit ▲▼, kein Ziehen (iOS).
- Browser-Test: mit `BASE_PATH=/` bauen, zwei Browser-Kontexte gegen eine nachgebaute GitHub-API (Skript lag außerhalb des Repos, Muster siehe app-learnings).

## Versionen

### 0.1.0 – Phase 1 (02.12.2026)
- Einrichtung: „Ich bin“ oder Übernahme aus Weltreise (Person + Token), danach einmalige PIN-Frage (mit „Später“). Die Frage kommt erst nach dem ersten Abgleich, damit eine vorhandene PIN nicht überschrieben wird.
- PIN als Sichtschutz: Hash im gemeinsamen Stand, gilt auf beiden Handys, Sperre nach 5 Min. im Hintergrund, ändern, entfernen, für die andere Person zurücksetzen (mit Hinweis).
- Bereiche Gemeinsam / Privat (nur eigener), Kategorien mit einer Unterebene, Stichtag mit Countdown auf der Startseite.
- Listentypen Checkliste (Abschnitte, Notiz pro Punkt, Farben für angelegt/erledigt, Erledigte ausblenden) und Notiz (Autosave).
- Anheften, Archiv (Listen und Kategorien), „Als neue Liste wiederverwenden“, Verschieben zwischen Kategorien und Bereichen.
- Suche über Titel, Text und Punkte inklusive Archiv, ohne fremden und ohne gesperrten eigenen privaten Bereich.
- Abgleich über `Apps_privat`, Datei teilen/einlesen mit Vorschau.
- 34 Tests (Merge „beide Handys gleichzeitig“, Listenlogik, PIN, Sync mit nachgebauter API, Datum).

### Offen / nächste Schritte
- Phase 2: Einkaufsliste mit Gruppen und Vorschlägen, Vorlagen, Import-Format (`docs/IMPORT-FORMAT.md`).
- Phase 3 (vor 05.02.2027): Karibik-Checklisten als private Importdatei, Deep-Links, Prompt für den Weltreise-Chat. Vorher auf dem iPhone prüfen, wie sich Links zwischen zwei Home-Bildschirm-Apps verhalten.
