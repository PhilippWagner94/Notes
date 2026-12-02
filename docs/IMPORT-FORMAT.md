# Importformat `*.notizen.json`

Damit auch ein neuer Chat passende Dateien erzeugt. Dieselbe Datei dient als Sicherung („Als Datei teilen“) und als Sync-Datei in `Apps_privat/notizen/notizen.json`.

**Wichtig:** Dateien mit persönlichen Inhalten (Karibik, Hochzeit, Geschenke) gehören **nie** ins Repo. Claude schickt sie direkt an Philipp, er liest sie über **Mehr › Datei einlesen** ein (`*.notizen.json` steht in `.gitignore`).

## Minimales Beispiel von Claude

```json
{
  "format": "notizen",
  "version": 1,
  "von": "claude",
  "kategorien": [
    { "id": "karibik", "bereich": "gemeinsam", "name": "Karibik-Kreuzfahrt", "emoji": "🚢",
      "stichtag": { "datum": "2027-02-05", "label": "Abreise" } },
    { "id": "karibik-ausfluege", "bereich": "gemeinsam", "name": "Ausflüge", "emoji": "🗺️", "elternId": "karibik" }
  ],
  "listen": [
    {
      "id": "karibik-ocho-rios",
      "bereich": "gemeinsam",
      "kategorieId": "karibik-ausfluege",
      "typ": "checkliste",
      "titel": "Mo 08.02. Ocho Rios",
      "emoji": "💦",
      "vorlage": "ausflug",
      "abschnitte": [
        { "id": "karibik-ocho-rios-vorher", "titel": "Vorher" },
        { "id": "karibik-ocho-rios-tag", "titel": "Am Tag" }
      ],
      "punkte": [
        { "id": "karibik-ocho-rios-1", "text": "Treffpunkt und Uhrzeit bestätigen lassen", "abschnittId": "karibik-ocho-rios-vorher", "zustaendig": "philipp" },
        { "id": "karibik-ocho-rios-2", "text": "Wasserschuhe", "abschnittId": "karibik-ocho-rios-tag", "notiz": "für beide Wasserfälle" }
      ]
    }
  ]
}
```

## Felder

| Ebene | Pflicht | Optional |
|---|---|---|
| Datei | `format: "notizen"`, `version: 1`, `von: "claude"` | – |
| Kategorie | `id`, `bereich` (`gemeinsam`, `philipp`, `franzi`), `name` | `emoji`, `elternId` (höchstens eine Ebene), `stichtag {datum, label}`, `sortierung` |
| Liste | `id`, `bereich`, `typ` (`checkliste`, `einkauf`, `notiz`, `vergleich`), `titel` | `kategorieId`, `emoji`, `vorlage` (ID aus `app/src/data/vorlagen.ts`, für Vorschläge), `abschnitte`, `punkte`, `text` (bei Notiz), `verknuepfung` |
| Abschnitt | `id`, `titel` | `sortierung` (sonst Reihenfolge in der Datei), `tageVorStichtag` (neue Punkte sind so viele Tage vor dem Stichtag der Kategorie fällig, negativ = danach) |
| Punkt | `id`, `text` | `abschnittId`, `notiz`, `zustaendig` (`philipp`, `franzi`, `beide` = einer reicht, `jeder` = beide müssen abhaken), `faellig` (`"2027-05-01"` oder `{ "tageVorStichtag": 90 }`), `erledigt` (nur für neue Punkte), `menge`, `gruppe` (Einkauf), `sortierung` |

Vergleich: Liste mit `felder: [{ id, name, art: "text"|"zahl"|"euro"|"janein", einheit?, besser?: "hoch"|"niedrig" }]`, Punkte mit `werte: { <feldId>: Wert }`. Bewertungen vergibt nur die App.

Zeitstempel (`erstellt`, `geaendert`, …) darf Claude weglassen, die App setzt sie beim Einlesen.

## ID-Regeln
- IDs sind **stabil**: Dieselbe Sache behält in jeder neuen Fassung dieselbe ID. Nur so bleiben Haken beim erneuten Einlesen erhalten.
- Schema: `<thema>-<liste>-<nummer>`, z. B. `karibik-ocho-rios-3`. Neue Punkte bekommen neue Nummern, Nummern werden nie wiederverwendet.
- Keine Umlaute oder Leerzeichen in IDs.

## Was beim Einlesen passiert (`von: "claude"`)
- Die Datei gilt als **neueste Fassung**, auch wenn am Handy später etwas geändert wurde (Learning aus Weltreise).
- Titel, Texte, Abschnitte, Notizen und Zuständigkeiten kommen aus der Datei.
- **Haken bleiben** immer so, wie sie auf dem Handy sind. Nur bei Punkten, die neu dazukommen, zählt `erledigt: true` aus der Datei (z. B. schon Erledigtes aus der Planung).
- Punkte, die in der App ergänzt wurden, bleiben erhalten.
- Punkte, die in einer früheren Fassung von Claude kamen und jetzt fehlen, werden entfernt.
- Angeheftet, archiviert und die Reihenfolge der Listen bleiben wie auf dem Handy.
- Listen und Kategorien, die nicht in der Datei stehen, bleiben unberührt. Eine Datei kann also nur einen Teil (z. B. nur Karibik) enthalten.
- PINs werden nie aus einer Claude-Datei übernommen.
- Vor dem Übernehmen zeigt die App eine Vorschau (neu / geändert / gelöscht je Liste).

Code: `app/src/lib/importieren.ts` (`claudeFassung`), Tests in `importieren.test.ts`.
