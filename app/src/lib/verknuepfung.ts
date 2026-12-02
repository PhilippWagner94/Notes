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
