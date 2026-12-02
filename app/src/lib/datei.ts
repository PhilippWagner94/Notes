import type { Kategorie, Liste, Person, Zustand } from '../core/typen';

/** Format der Sync- und Importdatei (*.notizen.json). */
export interface NotizenDatei {
  format: 'notizen';
  version: 1;
  exportiert: string;
  von?: Person | 'claude';
  kategorien: Kategorie[];
  listen: Liste[];
  pins?: Zustand['pins'];
}

export function alsDatei(z: Zustand, von: Person | undefined, jetzt = new Date()): NotizenDatei {
  return { format: 'notizen', version: 1, exportiert: jetzt.toISOString(), von, kategorien: z.kategorien, listen: z.listen, pins: z.pins };
}

export function dateiname(jetzt = new Date()): string {
  return `notizen-${jetzt.toISOString().slice(0, 10)}.notizen.json`;
}

export class DateiFehler extends Error {}

/** Fehlende Felder ergänzen, damit ältere oder von Claude erzeugte Dateien vollständig sind. */
function normalisiereListe(l: Liste): Liste {
  return {
    ...l,
    sortierung: l.sortierung ?? 0,
    abschnitte: (l.abschnitte ?? []).map((a, i) => ({ ...a, sortierung: a.sortierung ?? i })),
    punkte: (l.punkte ?? []).map((p, i) => ({
      ...p,
      sortierung: p.sortierung ?? i,
      erstellt: p.erstellt ?? l.erstellt,
      erstelltVon: p.erstelltVon ?? l.erstelltVon,
      geaendert: p.geaendert ?? l.geaendert,
      geaendertVon: p.geaendertVon ?? l.geaendertVon,
    })),
  };
}

/** Liest eine Datei und prüft das Format. */
export function leseDatei(text: string): Zustand {
  return leseDateiMitKopf(text).zustand;
}

/** Wie leseDatei, liefert zusätzlich, wer die Datei erzeugt hat (z. B. „claude“). */
export function leseDateiMitKopf(text: string): { zustand: Zustand; von?: Person | 'claude' } {
  let j: Partial<NotizenDatei>;
  try {
    j = JSON.parse(text);
  } catch {
    throw new DateiFehler('Die Datei ist kein gültiges JSON.');
  }
  if (j.format !== 'notizen') throw new DateiFehler('Das ist keine Notizen-Datei.');
  if (j.version !== 1) throw new DateiFehler(`Unbekannte Version ${String(j.version)}.`);
  return {
    von: j.von,
    zustand: {
      kategorien: (j.kategorien ?? []).map((k) => ({ ...k, sortierung: k.sortierung ?? 0 })),
      listen: (j.listen ?? []).map(normalisiereListe),
      pins: j.pins ?? {},
    },
  };
}
