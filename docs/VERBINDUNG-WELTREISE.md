# Verbindung Weltreise ↔ Notizen

Stand: 02.12.2026 (Notizen 0.3.0). Aufteilung: **Weltreise** zeigt den Ablauf (Tage, Zeitleiste, Heute-Ansicht, Kosten, Karte). **Notizen** hält alle Abhak-Listen (Vorbereitung, Packliste, „Woran wir denken sollten“ pro Tag).

Beide Apps laufen unter `https://philippwagner94.github.io/`, deshalb reichen Pfade ohne Domain.

## Links von Weltreise nach Notizen

| Zweck | Link |
|---|---|
| Reise | `/Notes/#/weltreise/<reiseId>?reise=<Reisetitel>` |
| Checkliste eines Tages | `/Notes/#/weltreise/<reiseId>/<tagId>?reise=<Reisetitel>&titel=<Tagestitel>` |
| Vorbereitung | `/Notes/#/weltreise/<reiseId>/vorbereitung?reise=<Reisetitel>` |
| Packliste | `/Notes/#/weltreise/<reiseId>/packliste?reise=<Reisetitel>` |
| ❤️ Match planen | `/Notes/#/neu?vorlage=reise&titel=<Ziel>&wunsch=<wunschId>` (`vorlage=kreuzfahrt` für Schiffsreisen) |

- Parameter mit `encodeURIComponent` kodieren. `reise` und `titel` sind nur für das Anlegen nötig; Weltreise sollte sie immer mitschicken. Optional `kreuzfahrt=1`, wenn eine neue Reise-Kategorie die Kreuzfahrt-Vorlage bekommen soll.
- Gibt es die Liste schon (Feld `verknuepfung` in Notizen), öffnet Notizen sie direkt. Sonst bietet Notizen an, sie anzulegen: Tage aus der Vorlage „Ausflug“ in der Unterkategorie „Ausflüge“, Vorbereitung und Packliste werden mit den Listen der Reise-Vorlage verbunden statt doppelt angelegt. Eine vorhandene Kategorie lässt sich auch nachträglich mit der Reise verbinden.
- Ein Match-Link legt pro Wunsch nur einmal eine Kategorie an; beim zweiten Tippen öffnet er sie.
- Ist noch nichts verknüpft (z. B. ältere Daten), schlägt Notizen zuerst eine passende vorhandene Kategorie (Name) bzw. Liste (Datum oder Wörter im Titel) zum Verbinden vor. Die Titel in beiden Apps müssen also **nicht** gleich lauten, Weltreise sollte aber Datum und Ort im `titel` mitschicken (z. B. „Mi 10.02. Cozumel“).

## Links von Notizen nach Weltreise

Verbundene Kategorien und Listen zeigen „🌍 In Weltreise öffnen“:
- Kategorie, Vorbereitung, Packliste → `/Weltreise/#/reise/<reiseId>`
- Tagesliste → `/Weltreise/#/reise/<reiseId>/tag/<tagId>`

## Offene Punkte in Weltreise anzeigen (optional)

Weltreise kann den Notizen-Speicher **nur lesen**: `localStorage['notizen:daten:v1']` (JSON, Format wie `*.notizen.json` ohne Kopf: `{ kategorien, listen, pins }`). Offene Punkte einer Reise:

```ts
const z = JSON.parse(localStorage.getItem('notizen:daten:v1') ?? 'null');
const offen = (reiseId: string, tagId?: string) =>
  z?.listen
    .filter((l) => !l.geloescht && l.verknuepfung?.reiseId === reiseId && (!tagId || l.verknuepfung?.tagId === tagId))
    .reduce((n, l) => n + l.punkte.filter((p) => !p.geloescht && !p.erledigt).length, 0);
```

**Einschränkung iPhone:** Home-Bildschirm-Apps haben dort getrennten Speicher; Weltreise findet die Notizen-Daten dann nicht (`null`). In dem Fall die Zahl einfach weglassen. Auf Android (Chrome) teilen sich installierte Apps derselben Domain den Speicher.

**Links auf dem iPhone (getestet 02.12.2026):** Ein Link aus der Weltreise-App öffnet Notizen nicht als eigene App, sondern als Browser-Fenster über Weltreise (Adresse oben, ✕ zum Schließen). Das funktioniert: Die richtige Liste geht auf, Haken lassen sich setzen. Dieses Fenster hat aber seinen **eigenen Speicher** (wie Safari). Damit dort dieselben Daten zu sehen sind und Haken beim anderen ankommen, muss Notizen darin einmal eingerichtet sein (Ich bin + Token); danach gleicht es wie gewohnt über `Apps_privat` ab. Zurück nach Weltreise mit ✕, nicht über „In Weltreise öffnen“ (das würde Weltreise noch einmal im Fenster öffnen). Auf Android öffnen Links die jeweils andere installierte App direkt, in beide Richtungen.

## Karibik

- Reise `karibik27`, Tage `karibik27-MMTT` (siehe Weltreise `docs/PLAN-FORMAT.md`).
- In Notizen kommt die Karibik als private Importdatei (`karibik.notizen.json`, nicht im Repo) mit allen Verknüpfungen.
