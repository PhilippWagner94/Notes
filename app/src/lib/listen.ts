import type { Abschnitt, BereichId, Kategorie, Liste, ListenTyp, Person, Punkt, Zustaendig, Zustand } from '../core/typen';
import { PERSONEN } from '../core/typen';

// Reine Fachlogik für Kategorien, Listen und Punkte (ohne Speicher, gut testbar).

export interface Akteur {
  ich: Person;
  /** ISO-Zeitpunkt */
  jetzt: string;
  neueId: () => string;
}

const aktiv = <T extends { geloescht?: true }>(xs: T[]) => xs.filter((x) => !x.geloescht);
const nachSortierung = <T extends { sortierung: number }>(a: T, b: T) => a.sortierung - b.sortierung;
const stempel = (a: Akteur) => ({ geaendert: a.jetzt, geaendertVon: a.ich });
const neuStempel = (a: Akteur) => ({ erstellt: a.jetzt, erstelltVon: a.ich, ...stempel(a) });

/** Welche Bereiche darf diese Person sehen? Den privaten Bereich der anderen nie. */
export function darfSehen(b: BereichId, ich: Person): boolean {
  return b === 'gemeinsam' || b === ich;
}

// ---------- Abfragen ----------

/** Kategorien eines Bereichs auf einer Ebene (ohne elternId = oberste Ebene). */
export function kategorienIn(z: Zustand, bereich: BereichId, elternId?: string, archiv = false): Kategorie[] {
  return aktiv(z.kategorien)
    .filter((k) => k.bereich === bereich && (k.elternId ?? undefined) === elternId && !!k.archiviert === archiv)
    .sort(nachSortierung);
}

/** Listen direkt in einer Kategorie (kategorieId undefined = direkt im Bereich). */
export function listenIn(z: Zustand, bereich: BereichId, kategorieId?: string, archiv = false): Liste[] {
  return aktiv(z.listen)
    .filter((l) => l.bereich === bereich && (l.kategorieId ?? undefined) === kategorieId && !!l.archiviert === archiv)
    .sort((a, b) => Number(!!b.angepinnt) - Number(!!a.angepinnt) || nachSortierung(a, b));
}

export function sichtbarePunkte(l: Liste): Punkt[] {
  return aktiv(l.punkte).sort(nachSortierung);
}

/** Punkte gruppiert nach Abschnitt; Punkte ohne (bekannten) Abschnitt kommen zuerst. */
export function nachAbschnitten(l: Liste): { abschnitt?: Abschnitt; punkte: Punkt[] }[] {
  const abschnitte = [...l.abschnitte].sort(nachSortierung);
  const ids = new Set(abschnitte.map((a) => a.id));
  const punkte = sichtbarePunkte(l);
  const ohne = punkte.filter((p) => !p.abschnittId || !ids.has(p.abschnittId));
  return [
    ...(ohne.length || !abschnitte.length ? [{ punkte: ohne }] : []),
    ...abschnitte.map((a) => ({ abschnitt: a, punkte: punkte.filter((p) => p.abschnittId === a.id) })),
  ];
}

export function fortschritt(l: Liste): { erledigt: number; gesamt: number } {
  const p = sichtbarePunkte(l);
  return { erledigt: p.filter((x) => x.erledigt).length, gesamt: p.length };
}

/** Alle Listen einer Kategorie inklusive Unterkategorien (für Zähler und Löschen). */
export function listenUnter(z: Zustand, kategorieId: string): Liste[] {
  const unter = new Set([kategorieId, ...aktiv(z.kategorien).filter((k) => k.elternId === kategorieId).map((k) => k.id)]);
  return aktiv(z.listen).filter((l) => l.kategorieId && unter.has(l.kategorieId));
}

/** Pfad für die Anzeige, z. B. ['Karibik-Kreuzfahrt', 'Ausflüge'] */
export function pfad(z: Zustand, kategorieId?: string): Kategorie[] {
  const aus: Kategorie[] = [];
  let k = z.kategorien.find((x) => x.id === kategorieId);
  while (k && aus.length < 3) {
    aus.unshift(k);
    k = k.elternId ? z.kategorien.find((x) => x.id === k!.elternId) : undefined;
  }
  return aus;
}

/** Ist die Liste über ihre Kategorie archiviert oder gelöscht? */
export function versteckt(z: Zustand, l: Liste): boolean {
  return pfad(z, l.kategorieId).some((k) => k.archiviert || k.geloescht);
}

export function angepinnt(z: Zustand, ich: Person): Liste[] {
  return aktiv(z.listen)
    .filter((l) => l.angepinnt && !l.archiviert && darfSehen(l.bereich, ich) && !versteckt(z, l))
    .sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
}

/** Zuletzt geänderte Listen (für die Startseite). */
export function zuletztGeaendert(z: Zustand, ich: Person, n = 5, mitPrivat = true): Liste[] {
  return aktiv(z.listen)
    .filter((l) => !l.archiviert && darfSehen(l.bereich, ich) && (mitPrivat || l.bereich === 'gemeinsam') && !versteckt(z, l))
    .sort((a, b) => b.geaendert.localeCompare(a.geaendert))
    .slice(0, n);
}

export interface Treffer {
  liste: Liste;
  punkte: Punkt[];
  imTitel: boolean;
}

const norm = (s: string) => s.toLocaleLowerCase('de').normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Suche über Titel, Notiztext und Punkte inklusive Archiv, ohne fremden privaten Bereich. */
export function suche(z: Zustand, ich: Person, q: string, mitPrivat = true): Treffer[] {
  const s = norm(q.trim());
  if (s.length < 2) return [];
  const aus: Treffer[] = [];
  for (const l of aktiv(z.listen)) {
    if (!darfSehen(l.bereich, ich) || (!mitPrivat && l.bereich !== 'gemeinsam')) continue;
    if (pfad(z, l.kategorieId).some((k) => k.geloescht)) continue;
    const imTitel = norm(l.titel).includes(s) || norm(l.text ?? '').includes(s);
    const punkte = sichtbarePunkte(l).filter((p) => norm(p.text).includes(s) || norm(p.notiz ?? '').includes(s));
    if (imTitel || punkte.length) aus.push({ liste: l, punkte, imTitel });
  }
  return aus.sort((a, b) => Number(b.imTitel) - Number(a.imTitel) || b.liste.geaendert.localeCompare(a.liste.geaendert));
}

// ---------- Anlegen ----------

const naechsteSortierung = (xs: { sortierung: number }[]) => (xs.length ? Math.max(...xs.map((x) => x.sortierung)) + 1 : 0);

export function neueKategorie(z: Zustand, a: Akteur, teil: { bereich: BereichId; name: string; emoji?: string; elternId?: string }): Kategorie {
  return {
    id: a.neueId(),
    ...neuStempel(a),
    ...teil,
    sortierung: naechsteSortierung(kategorienIn(z, teil.bereich, teil.elternId)),
  };
}

export function neueListe(
  z: Zustand,
  a: Akteur,
  teil: { bereich: BereichId; titel: string; typ: ListenTyp; kategorieId?: string; emoji?: string },
): Liste {
  return {
    id: a.neueId(),
    ...neuStempel(a),
    ...teil,
    sortierung: naechsteSortierung(listenIn(z, teil.bereich, teil.kategorieId)),
    abschnitte: [],
    punkte: [],
    ...(teil.typ === 'notiz' ? { text: '' } : {}),
  };
}

// ---------- Ändern von Listen (geben eine neue Liste zurück) ----------

/** Neuer Punkt am Ende seines Abschnitts. `extra` z. B. für Zuständigkeit, Menge oder Gruppe. */
export function punktHinzufuegen(l: Liste, a: Akteur, text: string, abschnittId?: string, extra: Partial<Punkt> = {}): Liste {
  const t = text.trim();
  if (!t) return l;
  const p: Punkt = { id: a.neueId(), text: t, sortierung: naechsteSortierung(l.punkte), ...neuStempel(a), eigen: true, ...extra };
  if (abschnittId) p.abschnittId = abschnittId;
  return { ...l, ...stempel(a), punkte: [...l.punkte, p] };
}

const ZUWEISUNG: Record<string, Zustaendig> = { philipp: 'philipp', franzi: 'franzi', beide: 'beide', wir: 'beide', jeder: 'jeder', jede: 'jeder', jeweils: 'jeder', einzeln: 'jeder' };

/**
 * Liest „@franzi“, „@philipp“, „@beide“ (einer reicht) oder „@jeder“ (jeder für sich) aus der Eingabe (Groß-/Kleinschreibung egal, auch abgekürzt ab 2 Buchstaben).
 * Beispiel: „Heruntergeladen @franzi“ → { text: 'Heruntergeladen', zustaendig: 'franzi' }
 */
export function zuweisungLesen(eingabe: string): { text: string; zustaendig?: Zustaendig } {
  let zustaendig: Zustaendig | undefined;
  const text = eingabe
    .replace(/(^|\s)@([a-zäöü]{2,})\b/gi, (ganz, vor: string, name: string) => {
      const n = name.toLowerCase();
      const treffer = Object.keys(ZUWEISUNG).find((k) => k.startsWith(n));
      if (!treffer) return ganz;
      zustaendig = ZUWEISUNG[treffer];
      return vor;
    })
    .replace(/\s{2,}/g, ' ')
    .trim();
  return { text, ...(zustaendig ? { zustaendig } : {}) };
}

/** Offene Punkte, die dieser Person (oder beiden) zugewiesen sind, aus sichtbaren, nicht archivierten Listen. */
export function zugewiesen(z: Zustand, ich: Person, mitPrivat = true): { liste: Liste; punkt: Punkt }[] {
  const aus: { liste: Liste; punkt: Punkt }[] = [];
  for (const l of aktiv(z.listen)) {
    if (l.archiviert || !darfSehen(l.bereich, ich) || (!mitPrivat && l.bereich !== 'gemeinsam') || versteckt(z, l)) continue;
    for (const p of sichtbarePunkte(l)) if (fuerMichOffen(p, ich)) aus.push({ liste: l, punkt: p });
  }
  return aus;
}

export function punktAendern(l: Liste, a: Akteur, id: string, teil: Partial<Omit<Punkt, 'id'>>): Liste {
  return { ...l, ...stempel(a), punkte: l.punkte.map((p) => (p.id === id ? { ...p, ...teil, ...stempel(a) } : p)) };
}

/**
 * Abhaken. Bei „jeder“ hakt jede Person nur ihren eigenen Teil ab; erledigt ist der Punkt erst, wenn alle abgehakt haben.
 */
export function abhaken(l: Liste, a: Akteur, id: string, erledigt: boolean): Liste {
  const p = l.punkte.find((x) => x.id === id);
  if (p?.zustaendig === 'jeder') {
    const erledigtJe = { ...p.erledigtJe, [a.ich]: { wert: erledigt, am: a.jetzt } };
    return punktAendern(l, a, id, { erledigtJe, ...jederGesamt(erledigtJe, a.ich, a.jetzt) });
  }
  return punktAendern(l, a, id, erledigt ? { erledigt: true, erledigtVon: a.ich, erledigtAm: a.jetzt } : { erledigt: false, erledigtVon: undefined, erledigtAm: undefined });
}

/** Gesamtstand eines „jeder“-Punkts aus den Haken pro Person. */
export function jederGesamt(je: Punkt['erledigtJe'], letzter?: Person, am?: string): Pick<Punkt, 'erledigt' | 'erledigtVon' | 'erledigtAm'> {
  const alle = PERSONEN.every((x) => je?.[x]?.wert);
  if (!alle) return { erledigt: false, erledigtVon: undefined, erledigtAm: undefined };
  const zuletzt = PERSONEN.map((x) => ({ x, am: je![x]!.am })).sort((a, b) => b.am.localeCompare(a.am))[0];
  return { erledigt: true, erledigtVon: letzter ?? zuletzt.x, erledigtAm: am ?? zuletzt.am };
}

/** Hat diese Person ihren Teil erledigt? (bei normalen Punkten: ist der Punkt erledigt?) */
export function meinTeilErledigt(p: Punkt, ich: Person): boolean {
  return p.zustaendig === 'jeder' ? !!p.erledigtJe?.[ich]?.wert : !!p.erledigt;
}

/** Offen und für diese Person bestimmt (ihr zugewiesen, für beide, oder ihr Teil bei „jeder“ fehlt noch). */
export function fuerMichOffen(p: Punkt, ich: Person): boolean {
  if (p.zustaendig === 'jeder') return !p.erledigtJe?.[ich]?.wert;
  return !p.erledigt && (p.zustaendig === ich || p.zustaendig === 'beide');
}

/** Löschen als Grabstein, damit es beim anderen Handy auch verschwindet. */
export function punktLoeschen(l: Liste, a: Akteur, id: string): Liste {
  return punktAendern(l, a, id, { geloescht: true });
}

/** Punkt innerhalb seines Abschnitts um eins nach oben (-1) oder unten (+1) schieben. */
export function punktVerschieben(l: Liste, a: Akteur, id: string, richtung: -1 | 1): Liste {
  const p = l.punkte.find((x) => x.id === id);
  if (!p) return l;
  const nachbarn = sichtbarePunkte(l).filter((x) => (x.abschnittId ?? '') === (p.abschnittId ?? ''));
  let r = l;
  for (const x of tauscheSortierung(nachbarn, id, richtung)) r = punktAendern(r, a, x.id, { sortierung: x.sortierung });
  return r;
}

export function abschnittHinzufuegen(l: Liste, a: Akteur, titel: string): Liste {
  const t = titel.trim();
  if (!t) return l;
  return { ...l, ...stempel(a), abschnitte: [...l.abschnitte, { id: a.neueId(), titel: t, sortierung: naechsteSortierung(l.abschnitte) }] };
}

export function abschnittUmbenennen(l: Liste, a: Akteur, id: string, titel: string): Liste {
  return { ...l, ...stempel(a), abschnitte: l.abschnitte.map((x) => (x.id === id ? { ...x, titel: titel.trim() || x.titel } : x)) };
}

/** Entfernt einen Abschnitt; seine Punkte bleiben erhalten und stehen danach ohne Abschnitt. */
export function abschnittEntfernen(l: Liste, a: Akteur, id: string): Liste {
  const betroffen = l.punkte.filter((p) => p.abschnittId === id).map((p) => p.id);
  let r: Liste = { ...l, ...stempel(a), abschnitte: l.abschnitte.filter((x) => x.id !== id) };
  for (const pid of betroffen) r = punktAendern(r, a, pid, { abschnittId: undefined });
  return r;
}

export function abschnittVerschieben(l: Liste, a: Akteur, id: string, richtung: -1 | 1): Liste {
  const neu = new Map(tauscheSortierung([...l.abschnitte].sort(nachSortierung), id, richtung).map((x) => [x.id, x]));
  if (!neu.size) return l;
  return { ...l, ...stempel(a), abschnitte: l.abschnitte.map((x) => neu.get(x.id) ?? x) };
}

/**
 * Archivierte (oder beliebige) Liste wiederverwenden: neue Liste mit neuen IDs,
 * alle Haken zurückgesetzt, Abschnitte und Reihenfolge bleiben.
 */
export function wiederverwenden(l: Liste, a: Akteur, ziel: { titel?: string; bereich?: BereichId; kategorieId?: string | null } = {}): Liste {
  const abschnittIds = new Map(l.abschnitte.map((x) => [x.id, a.neueId()]));
  const {
    archiviert: _ar,
    angepinnt: _an,
    verknuepfung: _v,
    von: _von,
    ...rest
  } = l;
  return {
    ...rest,
    id: a.neueId(),
    ...neuStempel(a),
    titel: ziel.titel ?? l.titel,
    bereich: ziel.bereich ?? l.bereich,
    kategorieId: ziel.kategorieId === null ? undefined : (ziel.kategorieId ?? l.kategorieId),
    abschnitte: l.abschnitte.map((x) => ({ ...x, id: abschnittIds.get(x.id)! })),
    punkte: sichtbarePunkte(l).map((p) => {
      const { erledigt: _e, erledigtVon: _ev, erledigtAm: _ea, erledigtJe: _ej, ...pr } = p;
      return { ...pr, id: a.neueId(), ...neuStempel(a), abschnittId: p.abschnittId ? abschnittIds.get(p.abschnittId) : undefined };
    }),
  };
}

/** Liste oder Kategorie in der Reihenfolge ihrer Geschwister verschieben. */
/**
 * Tauscht ein Element mit seinem Nachbarn. Die vorhandenen Sortierwerte werden als Plätze weiterverwendet
 * (streng steigend gemacht, falls Werte doppelt sind). Liefert nur die Elemente, deren Wert sich ändert.
 */
export function tauscheSortierung<T extends { id: string; sortierung: number }>(geschwister: T[], id: string, richtung: -1 | 1): T[] {
  const i = geschwister.findIndex((x) => x.id === id);
  if (i < 0 || !geschwister[i + richtung]) return [];
  const plaetze: number[] = [];
  for (const g of geschwister) plaetze.push(plaetze.length ? Math.max(g.sortierung, plaetze[plaetze.length - 1] + 1) : g.sortierung);
  const neu = [...geschwister];
  [neu[i], neu[i + richtung]] = [neu[i + richtung], neu[i]];
  return neu.map((x, k) => ({ ...x, sortierung: plaetze[k] })).filter((x) => x.sortierung !== geschwister.find((g) => g.id === x.id)!.sortierung);
}
