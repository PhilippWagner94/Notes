import type { Feld, Liste, Person, Punkt } from '../core/typen';
import { PERSONEN } from '../core/typen';
import { punktAendern, sichtbarePunkte, type Akteur } from './listen';

// Vergleichsliste (z. B. Hausbesichtigung): Jeder Punkt ist ein Objekt mit Werten je Feld
// und einer Bewertung 0–3 pro Person. Reine Funktionen, siehe docs/KONZEPT.md Abschnitt 4.

export type Bewertung = 0 | 1 | 2 | 3;

export function bewerten(l: Liste, a: Akteur, id: string, wert: Bewertung): Liste {
  const p = l.punkte.find((x) => x.id === id);
  if (!p) return l;
  return punktAendern(l, a, id, { bewertung: { ...p.bewertung, [a.ich]: { wert, am: a.jetzt } } });
}

export function wertSetzen(l: Liste, a: Akteur, id: string, feldId: string, wert: string | number | boolean | undefined): Liste {
  const p = l.punkte.find((x) => x.id === id);
  if (!p) return l;
  const werte = { ...(p.werte ?? {}) };
  if (wert === undefined || wert === '') delete werte[feldId];
  else werte[feldId] = wert;
  return punktAendern(l, a, id, { werte });
}

export const bewertungVon = (p: Punkt, x: Person): Bewertung | undefined => p.bewertung?.[x]?.wert;

/** Summe der Bewertungen (fehlende zählen 0) */
export const summe = (p: Punkt) => PERSONEN.reduce((n, x) => n + (bewertungVon(p, x) ?? 0), 0);

/** ❤️ wenn beide mindestens 2 vergeben haben (wie die Wunschliste in Weltreise) */
export const match = (p: Punkt) => PERSONEN.every((x) => (bewertungVon(p, x) ?? 0) >= 2);

/** Objekte, beste Bewertung zuerst; ohne Bewertung in der Reihenfolge der Liste. */
export function objekteSortiert(l: Liste): Punkt[] {
  return sichtbarePunkte(l)
    .map((p, i) => ({ p, i }))
    .sort((a, b) => summe(b.p) - summe(a.p) || a.i - b.i)
    .map((x) => x.p);
}

export function wertAnzeige(f: Feld, w: string | number | boolean | undefined): string {
  if (w === undefined || w === '') return '–';
  if (f.art === 'janein') return w ? 'ja' : 'nein';
  if (f.art === 'euro') return `${Number(w).toLocaleString('de-DE')} €`;
  if (f.art === 'zahl') return `${Number(w).toLocaleString('de-DE')}${f.einheit ? ` ${f.einheit}` : ''}`;
  return String(w);
}

export interface Zeile {
  feld: Feld;
  werte: (string | number | boolean | undefined)[];
  /** Indizes der Objekte mit dem besten Wert (nur bei `besser`, nur wenn sich die Werte unterscheiden) */
  beste: number[];
}

/** Tabelle für den Vergleich: eine Zeile pro Feld, Spalten = Objekte in der übergebenen Reihenfolge. */
export function tabelle(felder: Feld[], objekte: Punkt[]): Zeile[] {
  return felder.map((feld) => {
    const werte = objekte.map((o) => o.werte?.[feld.id]);
    let beste: number[] = [];
    if (feld.besser) {
      const zahlen = werte.map((w) => (feld.art === 'janein' ? (w === undefined ? undefined : w ? 1 : 0) : typeof w === 'number' ? w : w === undefined || w === '' ? undefined : Number(w)));
      const gueltig = zahlen.filter((z): z is number => z !== undefined && !Number.isNaN(z));
      if (gueltig.length >= 2 && new Set(gueltig).size > 1) {
        const ziel = feld.besser === 'hoch' ? Math.max(...gueltig) : Math.min(...gueltig);
        beste = zahlen.flatMap((z, i) => (z === ziel ? [i] : []));
      }
    }
    return { feld, werte, beste };
  });
}

/** Feld-Werte aus einer Eingabe lesen („350.000“, „350000 €“, „120,5“) */
export function zahlLesen(t: string): number | undefined {
  const s = t.replace(/[€\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  if (!s) return undefined;
  const n = Number(s);
  return Number.isNaN(n) ? undefined : n;
}

export function feldHinzufuegen(l: Liste, a: Akteur, f: Omit<Feld, 'id'>): Liste {
  return { ...l, geaendert: a.jetzt, geaendertVon: a.ich, felder: [...(l.felder ?? []), { ...f, id: a.neueId() }] };
}

export function feldEntfernen(l: Liste, a: Akteur, id: string): Liste {
  return { ...l, geaendert: a.jetzt, geaendertVon: a.ich, felder: (l.felder ?? []).filter((f) => f.id !== id) };
}

export function feldVerschieben(l: Liste, a: Akteur, id: string, richtung: -1 | 1): Liste {
  const f = [...(l.felder ?? [])];
  const i = f.findIndex((x) => x.id === id);
  if (i < 0 || !f[i + richtung]) return l;
  [f[i], f[i + richtung]] = [f[i + richtung], f[i]];
  return { ...l, geaendert: a.jetzt, geaendertVon: a.ich, felder: f };
}
