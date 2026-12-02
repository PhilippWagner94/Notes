import type { Basis, Liste, PinEintrag, Person, ProPerson, Punkt, Zustand } from '../core/typen';
import { jederGesamt } from './listen';
import { PERSONEN } from '../core/typen';

// Zusammenführen ohne Server (Muster aus Weltreise/app/src/lib/merge.ts), siehe docs/KONZEPT.md Abschnitt 9.

export interface MergeErgebnis {
  zustand: Zustand;
  /** Änderungen gegenüber dem lokalen Stand */
  neu: number;
  geaendert: number;
  geloescht: number;
}

/** Ist a neuer als b? Bei Gleichstand gewinnt der lokale Stand (b). */
function neuer(a: { geaendert: string }, b: { geaendert: string }): boolean {
  return a.geaendert > b.geaendert;
}

/**
 * Punkte einzeln abgleichen: Vereinigung beider Seiten, je Punkt gewinnt die neuere Änderung
 * (Haken, Text, Löschung). So können beide gleichzeitig in dieselbe Liste schreiben und abhaken.
 */
export function mergePunkte(a: Punkt[], b: Punkt[]): Punkt[] {
  const aus = new Map(a.map((p) => [p.id, p]));
  for (const p of b) {
    const x = aus.get(p.id);
    if (!x) aus.set(p.id, p);
    else {
      const gewinner = neuer(p, x) ? p : x;
      aus.set(p.id, mergeProPerson(gewinner, gewinner === p ? x : p));
    }
  }
  return [...aus.values()];
}

/** Je Person die neuere Angabe (Haken bei „jeder“, Bewertung im Vergleich) – so hakt jeder gleichzeitig seinen Teil ab. */
function mehr<T>(a?: Partial<Record<Person, ProPerson<T>>>, b?: Partial<Record<Person, ProPerson<T>>>) {
  if (!a && !b) return undefined;
  const aus: Partial<Record<Person, ProPerson<T>>> = { ...a };
  for (const x of PERSONEN) if (b?.[x] && (!aus[x] || b[x]!.am > aus[x]!.am)) aus[x] = b[x];
  return aus;
}

function mergeProPerson(gewinner: Punkt, anderer: Punkt): Punkt {
  if (!anderer.erledigtJe && !anderer.bewertung) return gewinner;
  const r: Punkt = { ...gewinner };
  const je = mehr(gewinner.erledigtJe, anderer.erledigtJe);
  if (je) r.erledigtJe = je;
  const bew = mehr(gewinner.bewertung, anderer.bewertung);
  if (bew) r.bewertung = bew;
  if (r.zustaendig === 'jeder') Object.assign(r, jederGesamt(r.erledigtJe));
  return r;
}

/** Listenkopf vom Gewinner, Punkte einzeln aus beiden Ständen. */
function mergeListe(gewinner: Liste, anderer: Liste): Liste {
  return { ...gewinner, punkte: mergePunkte(gewinner.punkte, anderer.punkte) };
}

/** Inhaltlich gleich? (Zeitstempel und Bearbeiter des Datensatzes zählen nicht) */
function gleich(a: Basis, b: Basis): boolean {
  const ohne = ({ geaendert: _g, geaendertVon: _v, ...rest }: Basis) => rest;
  return JSON.stringify(ohne(a)) === JSON.stringify(ohne(b));
}

type Zaehler = { neu: number; geaendert: number; geloescht: number };

function mergeDatensaetze<T extends Basis>(lokal: T[], fremd: T[], z: Zaehler, fein?: (g: T, a: T) => T): T[] {
  const ergebnis = new Map(lokal.map((x) => [x.id, x]));
  for (const f of fremd) {
    const l = ergebnis.get(f.id);
    if (!l) {
      ergebnis.set(f.id, f);
      if (!f.geloescht) z.neu++;
      continue;
    }
    let gewinner = neuer(f, l) ? f : l;
    const anderer = gewinner === f ? l : f;
    if (fein) gewinner = fein(gewinner, anderer);
    if (!gleich(gewinner, l)) {
      if (gewinner.geloescht && !l.geloescht) z.geloescht++;
      else z.geaendert++;
    }
    ergebnis.set(f.id, gewinner);
  }
  return [...ergebnis.values()];
}

/** PIN je Person: die zuletzt gesetzte gilt. */
function mergePins(a: Zustand['pins'], b: Zustand['pins']): Zustand['pins'] {
  const aus: Partial<Record<Person, PinEintrag>> = { ...a };
  for (const p of PERSONEN) {
    const x = b[p];
    if (x && (!aus[p] || x.gesetzt > aus[p]!.gesetzt)) aus[p] = x;
  }
  return aus;
}

/**
 * Führt zwei Stände zusammen (lokal + fremd, z. B. aus GitHub oder einer Datei).
 * Pro Kategorie und Listenkopf gewinnt die neuere Änderung, Punkte werden einzeln abgeglichen.
 */
export function zusammenfuehren(lokal: Zustand, fremd: Zustand): MergeErgebnis {
  const z: Zaehler = { neu: 0, geaendert: 0, geloescht: 0 };
  const zustand: Zustand = {
    kategorien: mergeDatensaetze(lokal.kategorien, fremd.kategorien, z),
    listen: mergeDatensaetze(lokal.listen, fremd.listen, z, mergeListe),
    pins: mergePins(lokal.pins, fremd.pins),
  };
  if (JSON.stringify(zustand.pins) !== JSON.stringify(lokal.pins)) z.geaendert++;
  return { zustand, ...z };
}

/** Entfernt Grabsteine (Kategorien, Listen, Punkte), die älter als `tage` sind. */
export function grabsteineAufraeumen(z: Zustand, jetzt: Date, tage = 90): Zustand {
  const grenze = new Date(jetzt.getTime() - tage * 86400000).toISOString();
  const behalten = (x: { geloescht?: true; geaendert: string }) => !x.geloescht || x.geaendert > grenze;
  return {
    ...z,
    kategorien: z.kategorien.filter(behalten),
    listen: z.listen.filter(behalten).map((l) => (l.punkte.every(behalten) ? l : { ...l, punkte: l.punkte.filter(behalten) })),
  };
}
