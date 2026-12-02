# Notizen – Konzept

Stand: 02.12.2026 · Status: Phase 1 und 2 umgesetzt (Version 0.2.0), siehe `docs/PROJEKT-BACKUP.md`

Gemeinsame Listen- und Notizen-App für Philipp und Franzi. Einkaufsliste, Checklisten für Urlaub und Hochzeit, Vergleiche (Hausbesichtigung), Merklisten und je ein privater Bereich.

## 1. Rahmen

| Thema | Entscheidung |
|---|---|
| Geräte | iPhone (Philipp) und Android (Franzi), als PWA vom Home-Bildschirm |
| Adresse | `https://philippwagner94.github.io/Notes/` – Repo-Name **nicht mehr ändern** (Learning: neue URL = leerer Speicher) |
| Name auf dem Handy | „Notizen“ (im Manifest, unabhängig vom Repo-Namen) |
| Stack | wie Weltreise: React 18, TypeScript strict, Vite 5, vite-plugin-pwa, Vitest, HashRouter, GitHub Pages über Actions |
| Speicher | ein JSON-Zustand in `localStorage` (klein, keine Bilder), Schlüssel mit Präfix `notizen:` |
| Abgleich | privates Repo `Apps_privat`, Datei `notizen/notizen.json`, Muster aus `Weltreise/app/src/lib/githubSync.ts` und `merge.ts` |
| Fotos | **keine**. Die App bleibt reine Text- und Listen-App. |
| Server, Login, KI | keine |
| Offline | voll nutzbar (Supermarkt, Schiff), Abgleich holt nach |

Inhalte, die schon existieren (Karibik-Checklisten, später die Hochzeitsliste), kommen **nicht** in das öffentliche Repo. Sie werden als private Importdatei ausgeliefert (`*.notizen.json`, steht in `.gitignore`). Im Code liegen nur allgemeine Vorlagen.

## 2. Personen, Farben, privater Bereich

- **„Ich bin“**: Beim ersten Start wählt man Philipp oder Franzi. Die Auswahl ist pro Gerät und lässt sich in den Einstellungen etwas versteckt umschalten.
- **Farben** wie in Weltreise: **Philipp grün** (`#2f9e44`), **Franzi blau** (`#1c7ed6`). Die App selbst ist terrakotta, damit sie sich von beiden abhebt. Jeder Punkt zeigt, wer ihn angelegt hat (farbiger Punkt bzw. Rand) und wer ihn abgehakt hat (Haken in dessen Farbe).
- **Token und „Ich bin“ aus Weltreise übernehmen**: Beide Apps laufen unter `philippwagner94.github.io` und teilen sich im Browser den `localStorage`. Beim Einrichten bietet die App deshalb an, Token und Person aus `weltreise:einstellungen:v1` zu übernehmen. **Einschränkung iPhone:** Jede Home-Bildschirm-App hat dort ihren eigenen Speicher, die Übernahme klappt also nur, wenn beide Apps im selben Browser (bzw. auf Android) laufen. Sonst den Token einmal von Hand einfügen.

### PIN als Sichtschutz
Ziel ist nur, versehentliches Hineinschauen zu verhindern, keine echte Verschlüsselung.

- **Einrichten**: Wird eine Person ausgewählt, für die es noch keine PIN gibt, fragt die App „PIN für Philipp festlegen?“ mit **Später** als Option. Franzi legt ihre PIN also erst fest, wenn sie sich selbst zum ersten Mal auswählt. Philipp kann beim Testen „Später“ tippen, falls er versehentlich Franzi wählt.
- **Speicherort**: Die PIN wird nicht im Klartext gespeichert, sondern als Hash (PBKDF2 über Web Crypto, mit Salt) im gemeinsamen Zustand. Damit liegt sie auch in `Apps_privat` und gilt auf jedem Gerät: Philipps PIN funktioniert auch auf Franzis Handy und umgekehrt.
- **Abfrage**: beim Umschalten auf eine Person mit PIN und beim Öffnen des privaten Bereichs. Danach bleibt der Bereich entsperrt, bis die App 5 Minuten im Hintergrund war.
- **Sichtbarkeit**: Der private Bereich der anderen Person erscheint gar nicht, auch nicht in Suche, Startseite oder „Fällig“.
- **PIN vergessen**: In den Einstellungen zurücksetzen (mit Bestätigung). Die betroffene Person sieht danach einen Hinweis „Deine PIN wurde am … zurückgesetzt“.
- **Ehrlich gesagt**: Die privaten Inhalte stehen im Repo im Klartext. Für euch ist das so gewollt.

## 3. Aufbau

```
Bereich        Gemeinsam · Philipp privat · Franzi privat
 └ Kategorie   z. B. „Karibik-Kreuzfahrt“, „Hausbesichtigung“, „Geschenke“ (Emoji, Farbe)
    └ Unterkategorie (höchstens eine Ebene), z. B. „Ausflüge“
       └ Liste  z. B. „Ocho Rios – Blue Hole“ (Typ siehe unten)
          └ Abschnitte (optional), z. B. „Vorher“, „Am Tag“
             └ Punkte
```

- Listen können auch direkt im Bereich liegen (ohne Kategorie), z. B. die Einkaufsliste.
- **Archiv**: Fertige Listen archivieren statt löschen. Archivierte Listen sind durchsuchbar und lassen sich **als neue Liste wiederverwenden** (alle Haken zurück, Fälligkeiten neu berechnet).
- **Sortieren** mit ▲▼ statt Ziehen (Learning iOS).
- **Angepinnte Listen** erscheinen auf der Startseite.

## 4. Listentypen

| Typ | Wofür | Besonderheiten |
|---|---|---|
| **Checkliste** | Urlaub, Ausflüge, Hochzeit, To-dos, Umzug | Abschnitte, optional Fälligkeit (fest oder relativ zu einem Stichtag), zuständig (Philipp/Franzi/beide, beim Eintippen mit „@franzi“), Notiz pro Punkt |
| **Einkaufsliste** | Einkauf | Menge, Gruppe (feste Liste in Einkaufsreihenfolge: Obst, Gemüse, Brot, Fleisch, Wurst, Käse, Joghurt, Müsli, Backen, Süßes, Tee, Reis, Nudeln, Würzen & Fertiges, Konserven, Hygiene, Salzgebäck, Tiefkühl, Getränke, Sonstiges – `data/einkauf.ts`), Erledigtes rutscht nach unten, „Erledigte leeren“, Vorschläge aus früheren Einkäufen nach Häufigkeit |
| **Notiz** | Freitext | einfaches Markdown (Überschriften, Listen, fett) |
| **Vergleich** | Hausbesichtigung, Angebote vergleichen | Felder pro Liste (Text, Zahl, Euro, Ja/Nein, Sterne), jeder Eintrag füllt dieselben Felder, Bewertung pro Person (0–3), Ansicht nebeneinander, beste Bewertung oben |
| **Merkliste** | Filme, Serien, Restaurants, Bücher, Ausflugsziele, „Was wir machen wollen“ | optional Link, Bewertung pro Person mit ❤️ **Match** (beide ≥ 2), „gemacht am“ mit kurzer Erinnerung |
| **Anschaffung** | Möbel, Technik, Haushalt | Preis, Link, Priorität, Abstimmung pro Person, Summe offen/gekauft |
| **Wunschzettel** | eigene Wünsche für Geburtstag/Weihnachten | liegt im gemeinsamen Bereich und gehört einer Person. Die andere kann einen Wunsch **reservieren**, die Besitzerin bzw. der Besitzer sieht die Reservierung nicht |

Feste Auswahllisten (Abteilungen, Feldarten, Emojis für Vorlagen) kommen aus `data/*.ts`. Freie Eingabe gibt es nur als Ergänzung (Learning „feste Kategorien“).

## 5. Vorlagen, Vorschläge, Import

- **Vorlagen im Code** (`data/vorlagen.ts`), allgemein und ohne persönliche Daten:
  - Urlaub allgemein (Vorbereitung, Dokumente, Geld, Packliste)
  - Kreuzfahrt (Ergänzungen: Tender, Bordkarte, Seekrankheit, Landgang-Zeiten)
  - Ausflug (Abschnitte *Vorher*: buchen, Treffpunkt und Zeit bestätigen, Bezahlung; *Am Tag*: Ausrüstung, Bargeld, zurück an Bord)
  - Städtetrip, Wochenende, Hochzeit (Gerüst nach Zeitabstand, Inhalt bauen wir gemeinsam), Umzug, Hausbesichtigung (Vergleichsfelder), Geschenkideen
- **Vorschläge beim Anlegen von Punkten**: häufig benutzte Punkte aus früheren Listen derselben Kategorie bzw. desselben Typs, nach Häufigkeit (Muster `frueherePunkte` aus `Unterrichtsorganizer/app/src/lib/wettkampf.ts`).
- **Import von Claude**: Listen und ganze Kategorien entstehen im Chat und kommen als `*.notizen.json` über „Datei einlesen“ mit Vorschau in die App. Format in `docs/IMPORT-FORMAT.md` (kommt mit Phase 2). Regeln aus Weltreise: Datei mit `von: "claude"` gilt als neueste Fassung, in der App ergänzte Punkte (`eigen: true`) und Häkchen bleiben erhalten.

## 6. Ideen für Listen

**Gemeinsam**
- Einkaufsliste, Drogerie, Getränke
- Hochzeit: Checkliste nach Zeitabstand (12/9/6/3/1 Monate, letzte Woche, Tag selbst), Fälligkeiten aus dem Hochzeitsdatum berechnet, Budget, Dienstleister mit Kontakt und Status, Gästeliste mit Zusage und Essenswunsch, Tagesablauf
- Urlaub: pro Reise eine Kategorie mit Vorbereitung, Packliste, Ausflügen
- „Was wir machen wollen“ (Erlebnisse, Ausflugsziele, Kurse, Konzerte) mit Match
- Merklisten: Filme, Serien, Bücher, Restaurants, Rezepte zum Ausprobieren
- Anschaffungen mit Abstimmung
- Hausbesichtigung als Vergleich
- Haushalt: wiederkehrende Aufgaben (Filter wechseln, Rauchmelder testen, Reifenwechsel, Heizung entlüften) mit Rhythmus
- Wichtige Infos als Notiz: WLAN, Kleidergrößen, Zählerstände mit Datum, Müllabfuhr, Notfallnummern
- Wochenessensplan, der Zutaten auf die Einkaufsliste setzt (später)
- Geschenke für andere (Familie, Freunde) mit Anlass und Datum

**Privat**
- Geschenkideen für den anderen pro Anlass (Datum, Preis, Status „besorgt“)
- eigene To-dos, eigene Notizen
- Überraschungen planen

## 7. Ansichten

| Navigation unten | Inhalt |
|---|---|
| 🏠 Start | angepinnte Listen, **Fällig** (überfällig, diese Woche), zuletzt geändert, Countdown zu Stichtagen (Hochzeit, Urlaub) |
| 📋 Gemeinsam | Kategorien und Listen |
| 🔒 Privat | Bereich der eingestellten Person (PIN) |
| 🔎 Suche | über Titel und Punkte, inklusive Archiv, ohne fremden privaten Bereich |
| ⋯ Mehr | Archiv, Vorlagen, Datei einlesen/teilen, Abgleich, Einstellungen |

Beim Abhaken einer Einkaufsliste genügt ein großer Tippbereich pro Zeile. Neue Punkte werden über ein Eingabefeld unten in der Liste angelegt, die Tastatur bleibt danach offen.

## 8. Datenmodell (Entwurf)

```ts
type Person = 'philipp' | 'franzi'
type BereichId = 'gemeinsam' | Person

interface Basis {
  id: string                 // UUID
  erstellt: string; erstelltVon: Person
  geaendert: string; geaendertVon: Person
  geloescht?: true           // Grabstein
}

interface Kategorie extends Basis {
  bereich: BereichId
  name: string; emoji?: string; farbe?: string
  elternId?: string          // höchstens eine Ebene
  sortierung: number
  stichtag?: { datum: string; label: string }   // z. B. Hochzeit, Abreise
  archiviert?: string
}

type ListenTyp = 'checkliste' | 'einkauf' | 'notiz' | 'vergleich' | 'merkliste' | 'anschaffung' | 'wunschzettel'

interface Liste extends Basis {
  bereich: BereichId
  kategorieId?: string
  typ: ListenTyp
  titel: string; emoji?: string
  sortierung: number
  angepinnt?: boolean
  archiviert?: string        // Datum
  besitzer?: Person          // Wunschzettel
  text?: string              // Notiz
  abschnitte: Abschnitt[]
  felder?: Feld[]            // Vergleich
  punkte: Punkt[]
  vorlage?: string           // Herkunft
  verknuepfung?: { app: 'weltreise'; reiseId: string; tagId?: string; wunschId?: string }
  von?: 'claude'; eigen?: boolean
}

interface Abschnitt { id: string; titel: string; sortierung: number }
interface Feld { id: string; name: string; art: 'text' | 'zahl' | 'euro' | 'janein' | 'sterne' }

interface Punkt {
  id: string
  text: string
  abschnittId?: string
  sortierung: number
  erstellt: string; erstelltVon: Person
  geaendert: string; geaendertVon: Person
  geloescht?: true
  erledigt?: boolean; erledigtVon?: Person; erledigtAm?: string
  notiz?: string
  menge?: string; abteilung?: string                 // Einkauf
  faellig?: string | { tageVorStichtag: number }     // Checkliste
  zustaendig?: Person | 'beide'
  wiederholen?: { alleTage: number }                 // Haushalt
  link?: string; preis?: number; prioritaet?: 1 | 2 | 3
  bewertung?: Partial<Record<Person, 0 | 1 | 2 | 3>> // Match, Vergleich, Anschaffung
  werte?: Record<string, string | number | boolean>  // Vergleich, je Feld-ID
  reserviertVon?: Person                             // Wunschzettel
  gemachtAm?: string; erinnerung?: string            // Merkliste
  eigen?: boolean
}

interface Zustand {
  format: 'notizen'
  version: 1
  kategorien: Kategorie[]
  listen: Liste[]
  pins: Partial<Record<Person, { hash: string; salt: string; gesetzt: string; zurueckgesetztVon?: Person }>>
}
```

Der Token liegt **nicht** im Zustand, sondern in `notizen:einstellungen:v1` zusammen mit „Ich bin“ (Learning Japanisch-Cloud).

## 9. Abgleich und Zusammenführen

Übernahme aus Weltreise (`githubSync.ts`, `merge.ts`, `store/sync.ts`):
- Ablauf: lesen mit `sha` → zusammenführen → schreiben mit altem `sha`, bei 409/422 neu beginnen.
- Wann: beim Öffnen, nach Änderungen (verzögert um ein paar Sekunden) und bei geöffneter App etwa alle 30 Sekunden. Kein Echtzeit-Abgleich. Im Supermarkt reicht das, bis der andere den Haken sieht.
- **Zusammenführen**:
  - Kategorie und Listenkopf: neuere Änderung gewinnt.
  - Punkte: einzeln pro ID, Vereinigung beider Seiten, je Punkt gewinnt die neuere Änderung. So können beide gleichzeitig in dieselbe Einkaufsliste schreiben und abhaken.
  - Bewertungen: pro Person getrennt.
  - Löschen immer als Grabstein. Grabsteine älter als 90 Tage werden aufgeräumt.
  - PIN-Hashes: neuere gewinnt.
- Tests „beide Handys gleichzeitig“ für Einkauf, Abhaken und Löschen.

## 10. Verbindung zu Weltreise

1. **Checklisten ziehen um**: In Weltreise bleiben Ablauf, Heute-Ansicht, Kosten und Karte. Packliste, Vorbereitung und „Woran wir denken sollten“ werden in Notizen gepflegt.
   - Notizen-Listen tragen `verknuepfung: { app: 'weltreise', reiseId, tagId }`.
   - Weltreise zeigt am Tag bzw. an der Reise einen Knopf **„Checkliste in Notizen öffnen“** → `…/Notes/#/weltreise/<reiseId>/<tagId>`. Notizen sucht die passende Liste oder bietet an, sie aus der Vorlage „Ausflug“ anzulegen.
   - Optional zeigt Weltreise „3 offen“ an, indem es nur lesend den Notizen-Speicher (`notizen:daten:v1`) auswertet. Das ist möglich, weil beide Apps denselben Ursprung haben – **auf dem iPhone aber nicht** zwischen zwei Home-Bildschirm-Apps (getrennter Speicher). Dort muss die Zahl entfallen oder aus `Apps_privat` gelesen werden.
   - **iPhone:** Ein Link aus einer Home-Bildschirm-App öffnet die andere App nicht direkt, sondern Safari. Vor Phase 3 auf dem echten Gerät prüfen; notfalls den Link in Notizen als „In Weltreise öffnen“-Hinweis mit Kopierfunktion lösen.
   - Umzug der bestehenden Karibik-Haken: Ich erzeuge aus dem Weltreise-Stand eine Importdatei für Notizen. Erst danach blendet Weltreise seine eigenen Listen aus (Daten bleiben erhalten).
2. **Match → planen**: Bei einem ❤️ Match in der Weltreise-Wunschliste gibt es einen Knopf **„In Notizen planen“** → `…/Notes/#/neu?vorlage=urlaub&titel=<Ziel>&wunsch=<id>`. Notizen fragt nach und legt eine Kategorie mit der Urlaubsvorlage an.
3. Auch umgekehrt: Ein Match in einer Notizen-Merkliste „Ausflugsziele“ kann zu Weltreise als Wunsch springen (später).

Die Änderungen an Weltreise passieren im Weltreise-Chat bzw. -Repo. Dazu gibt es einen fertigen Prompt, sobald Phase 3 in Notizen steht.

## 11. Kalender (Idee, später)

- **.ics-Export** für Punkte mit Fälligkeit und für Stichtage: einmalig in den Kalender übernehmen. Das ist einfach und kommt mit Phase 4.
- **Kalender-Widget, hypothetisch**: Eine PWA kann auf iOS und Android kein eigenes Home-Bildschirm-Widget anlegen, dafür bräuchte es eine native App. Ein Umweg wäre ein **Kalender-Abo**: Die App schreibt bei jedem Abgleich eine `.ics`-Datei an eine geheime, aber per Link lesbare Adresse (z. B. ein geheimes GitHub-Gist), und iPhone bzw. Android abonniert diese Adresse. Dann zeigt das normale Kalender-Widget die Fälligkeiten. Nachteile: Jeder mit dem Link kann mitlesen, der Token braucht zusätzlich Gist-Rechte, und Kalender-Apps aktualisieren Abos nur alle paar Stunden. Eher nichts für den Anfang.
- Push-Erinnerungen sind ohne Server nicht möglich. Ersatz ist die Ansicht „Fällig“ auf der Startseite.

## 12. Phasen

| Phase | Inhalt | Ziel |
|---|---|---|
| 1 | Gerüst (von Weltreise kopiert), „Ich bin“ mit Übernahme aus Weltreise, Farben, PIN-Sichtschutz, Bereiche und Kategorien, Checkliste und Notiz, Archiv, Abgleich mit `merge.ts`, Datei-Backup | auf beiden Handys nutzbar |
| 2 | Einkaufsliste, Vorlagen, Vorschläge, Wiederverwenden, Import mit Vorschau, `docs/IMPORT-FORMAT.md` | Einkauf im Alltag |
| 3 | Karibik-Checklisten als private Importdatei, Deep-Links `#/weltreise/…` und `#/neu?…`, Prompt für den Weltreise-Chat | **vor Abreise am 05.02.2027** |
| 4 | Fälligkeiten (fest und relativ zum Stichtag), Zuständigkeit, Startseite „Fällig“, Hochzeitsvorlage, .ics-Export | Hochzeitsplanung |
| 5 | Vergleich (Hausbesichtigung), Merkliste mit Match, Anschaffungen, Wunschzettel mit Reservierung | |
| 6 | wiederkehrende Haushaltsaufgaben, Essensplan → Einkauf, Suche verfeinern | |

## 13. Entschieden (02.12.2026)

- Farben wie Weltreise: Philipp grün, Franzi blau.
- Einkaufsgruppen in Philipps Reihenfolge (siehe Abschnitt 4).
- Hochzeit: Datum und bereits Geplantes kommen **nicht** ins Gerüst, sondern später als private Importdatei bzw. als Stichtag in der App.
