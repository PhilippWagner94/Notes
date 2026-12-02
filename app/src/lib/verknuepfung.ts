import type { Kategorie, Liste, Verknuepfung, Zustand } from '../core/typen';
import { kategorienIn } from './listen';

// Verbindung zur Weltreise-App, siehe docs/VERBINDUNG-WELTREISE.md.
// Beide Apps liegen unter philippwagner94.github.io, Links sind deshalb einfache Pfade.

export const WELTREISE_BASIS = '/Weltreise/';
export const FESTE_TAGE = ['vorbereitung', 'packliste'] as const;

const aktiv = <T extends { geloescht?: true }>(x: T) => !x.geloescht;

export function kategorieZurReise(z: Zustand, reiseId: string): Kategorie | undefined {
  return z.kategorien.find((k) => aktiv(k) && k.verknuepfung?.reiseId === reiseId);
}

export function kategorieZumWunsch(z: Zustand, wunschId: string): Kategorie | undefined {
  return z.kategorien.find((k) => aktiv(k) && k.verknuepfung?.wunschId === wunschId);
}

export function listeZumTag(z: Zustand, reiseId: string, tagId: string): Liste | undefined {
  return z.listen.find((l) => aktiv(l) && l.verknuepfung?.reiseId === reiseId && l.verknuepfung?.tagId === tagId);
}

export type Ziel =
  | { art: 'liste'; id: string }
  | { art: 'kategorie'; id: string }
  /** gibt es noch nicht; `kategorie` ist die Reise-Kategorie, falls schon vorhanden */
  | { art: 'fehlt'; kategorie?: Kategorie };

/** Wohin führt ein Link aus Weltreise? */
export function zielFuer(z: Zustand, reiseId: string, tagId?: string): Ziel {
  const k = kategorieZurReise(z, reiseId);
  if (!tagId) return k ? { art: 'kategorie', id: k.id } : { art: 'fehlt' };
  const l = listeZumTag(z, reiseId, tagId);
  if (l) return { art: 'liste', id: l.id };
  return { art: 'fehlt', kategorie: k };
}

/** Wohin kommt eine neue Ausflugsliste? In die Unterkategorie „Ausflüge“ der Reise, sonst direkt in die Reise. */
export function ortFuerAusflug(z: Zustand, reise: Kategorie): string {
  const unter = kategorienIn(z, reise.bereich, reise.id).find((k) => k.name.toLocaleLowerCase('de') === 'ausflüge');
  return unter?.id ?? reise.id;
}

/** Link zurück in die Weltreise-App (Reise bzw. Tagesplan). */
export function weltreiseLink(v?: Verknuepfung): string | undefined {
  if (!v?.reiseId) return undefined;
  const tag = v.tagId && !(FESTE_TAGE as readonly string[]).includes(v.tagId) ? `/tag/${encodeURIComponent(v.tagId)}` : '';
  return `${WELTREISE_BASIS}#/reise/${encodeURIComponent(v.reiseId)}${tag}`;
}

/** Offene Punkte aller Listen, die zu einer Reise gehören (für eine Anzeige in Weltreise). */
export function offeneZurReise(z: Zustand, reiseId: string): { tagId?: string; offen: number }[] {
  return z.listen
    .filter((l) => aktiv(l) && l.verknuepfung?.reiseId === reiseId)
    .map((l) => ({ tagId: l.verknuepfung?.tagId, offen: l.punkte.filter((p) => aktiv(p) && !p.erledigt).length }));
}

// ---------- Vorschläge, wenn noch nichts verknüpft ist ----------

const woerter = (t: string) =>
  new Set(
    t
      .toLocaleLowerCase('de')
      .split(/[^a-zäöüß0-9]+/)
      .filter((w) => w.length >= 4),
  );

const gemeinsame = (a: string, b: string) => {
  const wa = woerter(a);
  return [...woerter(b)].filter((w) => wa.has(w)).length;
};

/** Datum wie „10.02.“ oder „8.2.“ aus einem Titel, vereinheitlicht als „10.02“ */
export function datumImTitel(t: string): string | undefined {
  const m = /(\d{1,2})\.(\d{1,2})\./.exec(t);
  return m ? `${m[1].padStart(2, '0')}.${m[2].padStart(2, '0')}` : undefined;
}

/** Noch nicht verknüpfte gemeinsame Kategorie, deren Name zum Reisetitel passt (z. B. „Karibik-Kreuzfahrt“ ↔ „Karibik-Kreuzfahrt AIDAdiva“). */
export function aehnlicheKategorie(z: Zustand, reiseTitel: string): Kategorie | undefined {
  return z.kategorien
    .filter((k) => aktiv(k) && k.bereich === 'gemeinsam' && !k.elternId && !k.verknuepfung?.reiseId)
    .map((k) => ({ k, n: gemeinsame(k.name, reiseTitel) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)[0]?.k;
}

/** Noch nicht verknüpfte Liste in der Reise-Kategorie, die zum Tag passt: gleiches Datum im Titel, sonst gemeinsame Wörter. */
export function passendeListe(z: Zustand, reise: Kategorie, titel: string): Liste | undefined {
  const unter = new Set([reise.id, ...z.kategorien.filter((k) => aktiv(k) && k.elternId === reise.id).map((k) => k.id)]);
  const kandidaten = z.listen.filter((l) => aktiv(l) && l.kategorieId && unter.has(l.kategorieId) && !l.verknuepfung?.tagId);
  const datum = datumImTitel(titel);
  if (datum) {
    const treffer = kandidaten.filter((l) => datumImTitel(l.titel) === datum);
    if (treffer.length) return treffer[0];
  }
  return kandidaten
    .map((l) => ({ l, n: gemeinsame(l.titel, titel) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)[0]?.l;
}
