# Notizen – Projekt-Backup für Claude

Stand, Entscheidungen und Konventionen, damit ein neuer Chat nahtlos weitermachen kann. Konzept: `docs/KONZEPT.md`.

## Eckdaten
- Repo: https://github.com/PhilippWagner94/Notes · App: https://philippwagner94.github.io/Notes/
- Nutzer: Philipp (Android, Farbe grün) und Franzi (iPhone, Farbe blau)
- Stack: React 18, TypeScript strict, Vite 5, vite-plugin-pwa, Vitest, HashRouter, GitHub Pages über Actions (`.github/workflows/deploy.yml`)
- Speicher: `localStorage` `notizen:daten:v1` (Zustand), `notizen:einstellungen:v1` (Ich bin, Token)
- Abgleich: `Apps_privat/notizen/notizen.json` über die GitHub-API (`lib/githubSync.ts`, aus Weltreise übernommen)
- Inhalte mit persönlichen Daten (Karibik-Checklisten, Hochzeit) **nie** ins Repo, nur als `*.notizen.json` direkt an Philipp (steht in `.gitignore`)

## Aufbau des Codes
```
app/src/
  core/typen.ts        Datenmodell, Personen, Farben, Listentypen
  data/einkauf.ts      feste Einkaufsgruppen (Phase 2)
  data/vorlagen.ts     allgemeine Listen- und Kategorie-Vorlagen (IDs nie ändern)
  lib/listen.ts        reine Fachlogik: Abfragen, Punkte, Abschnitte, Sortieren, Wiederverwenden, Suche, Zuweisen (@name)
  lib/einkauf.ts       Menge lesen, Gruppe raten (Verlauf vor Stichwörtern), Ansicht, Vorschläge, Erledigte leeren
  lib/vorlagen.ts      Liste/Kategorie aus Vorlage, Vorschläge aus Vorlage und früheren Listen
  lib/importieren.ts   Claude-Datei als neueste Fassung (Haken und eigene Punkte bleiben), Vorschauzeilen
  lib/verknuepfung.ts  Weltreise-Links: Ziel finden, Ausflüge-Ort, Rücklink, offene Punkte je Reise, Vorschläge zum Verbinden
  lib/vergleich.ts     Vergleichsliste: Werte, Bewertung pro Person, Tabelle mit Bestwerten, Felder
  lib/faellig.ts       Fälligkeiten (fest/relativ zum Stichtag), Fällig-Ansicht, .ics-Export
  lib/merge.ts         Zusammenführen (Punkte einzeln, Grabsteine; `pins` nur noch für alte Stände)
  lib/githubSync.ts    lesen → zusammenführen → schreiben mit sha
  lib/datei.ts         Dateiformat *.notizen.json
  lib/weltreise.ts     Token und Person aus Weltreise übernehmen
  lib/datum.ts         Countdown, Datumsformate
  store/store.ts       Zustand, Aktionen
  store/sync.ts        automatischer Abgleich (Start, nach Änderung 2 s, sichtbar alle 30 s)
  components/          ui.tsx (aus Weltreise), Privat.tsx, Eintraege.tsx, Fehlergrenze.tsx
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

### 0.2.0 – Phase 2 (02.12.2026)
- **Zuweisen** (Wunsch von Philipp): beim Eintippen „… @franzi“, „@philipp“ oder „@beide“ (ab 2 Buchstaben), sonst im Punkt-Fenster. Marke in Personenfarbe, Filter „Nur mir zugewiesen“, Startseite „Dir zugewiesen“ mit Abhaken.
- **Einkaufsliste**: Gruppen in Philipps Reihenfolge, Gruppe wird geraten (frühere Wahl vor Stichwörtern), Menge vorne oder hinten („2 Milch“, „Eier 10“), doppelte Artikel nur Menge aktualisieren, „Im Wagen“ unten, „Erledigte leeren“, Vorschläge aus dem Verlauf (auch geleerte Punkte, 90 Tage).
- **Vorlagen** beim Anlegen: Listen (Vorbereitung, Packliste, Kreuzfahrt, Ausflug, Städtetrip, Umzug, Hausbesichtigung, Hochzeit-Gerüst, Geschenkideen, Anschaffungen, Was wir machen wollen) und Kategorien (Reise, Kreuzfahrt, Umzug).
- **Vorschläge** in Checklisten: aus der Vorlage und aus früheren Listen derselben Vorlage bzw. Kategorie (★), fehlende Abschnitte werden angelegt.
- **Import von Claude** (`von: "claude"`): gilt als neueste Fassung, Haken und eigene Punkte bleiben, entfernte Claude-Punkte verschwinden, Vorschau mit Listentiteln. Format: `docs/IMPORT-FORMAT.md`.
- 52 Tests, Browser-Test mit zwei Handys für Einkauf, Zuweisen, Vorlagen, Vorschläge und Import.

### 0.2.1 – PIN entfernt (02.12.2026)
- Die PIN musste nach jedem App-Start neu eingegeben werden; gewünscht war nur, dass ein Handy fest einer Person gehört. Deshalb: keine PIN mehr, „Ich bin …“ gilt dauerhaft, Wechseln nur in „Mehr“ nach Eintippen des Namens. Das Feld `pins` bleibt im Format, ungenutzt.
- **Learning:** Auf dem iPhone überlebt Zustand im Speicher keinen App-Wechsel. Alles, was „bis auf Weiteres“ gelten soll, gehört in `localStorage`, nicht in eine Variable.

### 0.2.2 – Karibik-Import (02.12.2026)
- Claude-Dateien übernehmen `erledigt: true` bei **neuen** Punkten (bereits Erledigtes aus der Planung), bestehende Haken bleiben weiter vom Handy.
- Unverändertes erneutes Einlesen meldet „Alles schon auf dem neuesten Stand“.
- Private Datei `karibik.notizen.json` an Philipp geschickt (nicht im Repo): Kategorie „Karibik-Kreuzfahrt“ (Stichtag 05.02.2027) mit Vorbereitung, Packliste und Unterkategorie „Ausflüge“ (9 Listen mit „Vorher“/„Am Tag“, Montego Bay zusätzlich „Abend zu zweit“). Quelle: Claude-Dokument „Karibik-Kreuzfahrt AIDAdiva Feb 2027 – Ausflugsplan“. IDs: `karibik-<liste>-<nr>` bzw. `karibik-<liste>-a<nr>` für Abschnitte. Für eine neue Fassung dieselben IDs weiterverwenden.

### 0.3.0 – Phase 3: Verbindung zu Weltreise (02.12.2026)
- Routen `#/weltreise/<reiseId>[/<tagId>]` (öffnet die verbundene Liste/Kategorie oder bietet Anlegen an, Vorbereitung/Packliste werden mit vorhandenen Vorlagen-Listen verbunden) und `#/neu?vorlage=…&titel=…&wunsch=…` für ❤️ Matches (pro Wunsch nur einmal).
- „🌍 In Weltreise öffnen“ an verbundenen Kategorien und Listen.
- `verknuepfung` jetzt auch an Kategorien. Karibik-Datei neu mit `karibik27` und Tag-IDs `karibik27-MMTT` ausgeliefert (gleiche Listen-IDs, Haken bleiben).
- Linkformat und Leseanleitung für Weltreise: `docs/VERBINDUNG-WELTREISE.md`.
- Gerätekorrektur: Philipp hat Android, Franzi das iPhone.

### 0.3.1 – Verbinden statt doppelt anlegen (02.12.2026)
- Fall auf Philipps Android: Karibik war nur in der ersten Fassung (ohne `verknuepfung`) eingelesen, der Link aus Weltreise bot deshalb eine **neue** Kategorie an.
- Jetzt schlägt die Seite zuerst eine passende vorhandene Kategorie vor (gemeinsame Wörter im Namen) und danach die passende Liste (gleiches Datum im Titel, sonst gemeinsame Wörter). Zusätzlich Auswahl jeder anderen Kategorie bzw. Liste. Erst danach „neu anlegen“.
- **Learning:** Verknüpfung über IDs ist robust, aber alte Daten ohne ID brauchen einen Weg, sich nachträglich zu verbinden. Namen müssen dafür nicht gleich sein.

### 0.4.0 – „Jeder für sich“, Vergleich, Phase 4 (02.12.2026)
- **„Jeder für sich“** (Wunsch Philipp, z. B. Reisepass prüfen): `@jeder` bzw. Auswahl im Punkt. Jeder hakt nur seinen Teil ab (`erledigtJe` mit Zeitstempel pro Person, beim Abgleich pro Person zusammengeführt), erledigt erst mit beiden Haken. Startseite zeigt den Punkt, solange der eigene Teil fehlt.
- **Vergleich** (Wunsch Philipp, Hausbesichtigung): Listentyp mit Feldern, Werten, 0–3 Sternen pro Person (pro Person zusammengeführt), ❤️ ab je 2, Tabelle nebeneinander mit Bestwerten (grün). Neues Objekt legt auf Wunsch eine Besichtigungs-Checkliste an und verbindet sie. Vorlagen „Häuser vergleichen“ und „Vergleich“, Kategorie-Vorlage „Haussuche“.
- **Phase 4**: Fälligkeit pro Punkt fest oder relativ zum Stichtag der Kategorie; Abschnitte können einen Abstand haben (Hochzeitsvorlage: 12/9/6/3/1 Monate, 1 Woche, am Tag, 2 Wochen danach), neue Punkte erben ihn. Startseite „📅 Fällig (nächste 14 Tage)“ inklusive Überfälligem. Kalender-Export (.ics) für eine Liste oder eine ganze Kategorie inklusive Stichtag.
- 66 Tests, Browser-Test mit zwei Handys.

### 0.4.1 – Fehler: Notiztext kam nicht an (03.12.2026)
- Ursache: Die Notiz-Ansicht speicherte den Text ohne neuen Zeitstempel `geaendert`. Beim Zusammenführen gewinnt die neuere Fassung, bei Gleichstand die lokale, also behielt jedes Handy seinen Text. Neue Notizen kamen an, weil sie neu waren.
- Lösung: Zeitstempel in der Notiz setzen, dazu Sicherung in `store.listeAendern`: Ändert sich eine Liste ohne neuen Zeitstempel, setzt der Speicher ihn selbst. Test `store/store.test.ts`.
- **Learning:** Jede Änderung braucht einen neuen Zeitstempel, sonst „gewinnt“ sie beim Abgleich nie. Am besten zentral im Speicher absichern statt in jeder Ansicht.
- Grenze: Schreiben beide gleichzeitig in **dieselbe** Notiz, gewinnt die zuletzt gespeicherte Fassung des ganzen Textes (bei Listen wird dagegen jeder Punkt einzeln abgeglichen).

### Hochzeits-Datei (02.12.2026, privat)
- `hochzeit.notizen.json` an Philipp geschickt (nicht im Repo, Datum und Inhalte nur dort und in der App): Kategorie „Hochzeit“ mit Stichtag, Liste „Checkliste“ (Abschnitte mit Abständen, eigene Punkte von Philipp plus Vorschläge zum Ausdünnen), „Gästeliste“ (leer, Abschnitte), „Dienstleister vergleichen“ (Vergleich).
- IDs: `hochzeit-<liste>-<nr>`, Abschnitte `hochzeit-<liste>-a<nr>`. Neue Fassungen mit denselben IDs, neue Punkte mit neuen Nummern.

### Offen / nächste Schritte
- Weltreise-Seite umbauen (Prompt an den Weltreise-Chat), danach auf Franzis iPhone testen, ob Links zwischen den Apps funktionieren.
- Hochzeitsliste: Rückmeldung von Philipp und Franzi zum Ausdünnen, dann neue Fassung.
- Phase 5/6: Merkliste mit Match, Anschaffungen, Wunschzettel mit Reservierung, wiederkehrende Haushaltsaufgaben, Essensplan. Vorher auf dem iPhone prüfen, wie sich Links zwischen zwei Home-Bildschirm-Apps verhalten.
