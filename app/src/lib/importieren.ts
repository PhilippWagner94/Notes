import type { Basis, Kategorie, Liste, Person, Punkt, Zustand } from '../core/typen';

// Import einer von Claude erzeugten Datei (von: "claude"), siehe docs/IMPORT-FORMAT.md.
// Learning aus Weltreise: Eine solche Datei muss als neueste Fassung gelten, sonst wird sie still ignoriert,
// sobald in der App etwas geändert wurde. Haken und in der App ergänzte Punkte (eigen) bleiben trotzdem erhalten.

/**
 * Bereitet den Inhalt einer Claude-Datei so auf, dass das normale Zusammenführen das gewünschte Ergebnis liefert:
 * - Kategorien und Listen der Datei gelten als neuer (Zeitstempel jetzt); Archiv, Anheften und Reihenfolge bleiben lokal.
 * - Punkte: Text, Abschnitt, Notiz usw. aus der Datei, Haken vom Handy (bei neuen Punkten aus der Datei).
 * - Punkte, die in einer früheren Fassung von Claude kamen und jetzt fehlen, werden entfernt; eigene Punkte bleiben.
 * - Was nicht in der Datei steht (andere Listen), bleibt unberührt. PINs werden nie aus einer Claude-Datei übernommen.
 */
export function claudeFassung(lokal: Zustand, datei: Zustand, jetzt: string, von: Person): Zustand {
  const stempel = { geaendert: jetzt, geaendertVon: von };
  const lk = new Map(lokal.kategorien.map((k) => [k.id, k]));
  const ll = new Map(lokal.listen.map((l) => [l.id, l]));

  const kategorien: Kategorie[] = datei.kategorien.map((k) => {
    const alt = lk.get(k.id);
    return {
      ...k,
      ...stempel,
      erstellt: alt?.erstellt ?? k.erstellt ?? jetzt,
      erstelltVon: alt?.erstelltVon ?? k.erstelltVon ?? von,
      ...(alt ? { sortierung: alt.sortierung, archiviert: alt.archiviert } : {}),
    };
  });

  const listen: Liste[] = datei.listen.map((l) => {
    const alt = ll.get(l.id);
    const altePunkte = new Map((alt?.punkte ?? []).map((p) => [p.id, p]));
    const neueIds = new Set(l.punkte.map((p) => p.id));
    const punkte: Punkt[] = l.punkte.map((p) => {
      const a = altePunkte.get(p.id);
      const { eigen: _e, ...ohneEigen } = p;
      return {
        ...ohneEigen,
        ...stempel,
        erstellt: a?.erstellt ?? p.erstellt ?? jetzt,
        erstelltVon: a?.erstelltVon ?? p.erstelltVon ?? von,
        // Haken vom Handy; nur bei neuen Punkten zählt der Stand aus der Datei (z. B. schon Erledigtes aus der Planung)
        erledigt: a ? a.erledigt : p.erledigt,
        erledigtVon: a ? a.erledigtVon : p.erledigt ? (p.erledigtVon ?? von) : undefined,
        erledigtAm: a ? a.erledigtAm : p.erledigt ? (p.erledigtAm ?? jetzt) : undefined,
        zustaendig: p.zustaendig ?? a?.zustaendig,
        erledigtJe: a ? a.erledigtJe : p.erledigtJe,
        bewertung: a?.bewertung ?? p.bewertung,
        notiz: p.notiz ?? a?.notiz,
      };
    });
    // von Claude stammende Punkte, die in der neuen Fassung fehlen → entfernen
    for (const a of alt?.punkte ?? []) if (!neueIds.has(a.id) && !a.eigen && !a.geloescht) punkte.push({ ...a, ...stempel, geloescht: true });
    return {
      ...l,
      ...stempel,
      von: 'claude' as const,
      erstellt: alt?.erstellt ?? l.erstellt ?? jetzt,
      erstelltVon: alt?.erstelltVon ?? l.erstelltVon ?? von,
      punkte,
      ...(alt ? { sortierung: alt.sortierung, archiviert: alt.archiviert, angepinnt: alt.angepinnt } : {}),
    };
  });

  return { kategorien, listen, pins: {} };
}

export interface VorschauZeile {
  titel: string;
  art: 'neu' | 'geaendert' | 'geloescht';
  was: 'kategorie' | 'liste';
}

const inhalt = (x: Basis) => {
  const { geaendert: _g, geaendertVon: _v, ...rest } = x as Basis & { punkte?: Punkt[] };
  const r = rest as Record<string, unknown>;
  if (Array.isArray(r.punkte)) r.punkte = (r.punkte as Punkt[]).map(({ geaendert: _a, geaendertVon: _b, ...p }) => p);
  return JSON.stringify(r);
};

/** Welche Kategorien und Listen ändern sich, wenn `neu` den Stand `alt` ersetzt? (für die Vorschau beim Einlesen) */
export function vorschauZeilen(alt: Zustand, neu: Zustand): VorschauZeile[] {
  const zeilen: VorschauZeile[] = [];
  const vergleiche = <T extends Basis>(a: T[], b: T[], was: VorschauZeile['was'], titel: (x: T) => string) => {
    const vorher = new Map(a.map((x) => [x.id, x]));
    for (const x of b) {
      const v = vorher.get(x.id);
      if (!v) {
        if (!x.geloescht) zeilen.push({ titel: titel(x), art: 'neu', was });
      } else if (inhalt(v) !== inhalt(x)) {
        zeilen.push({ titel: titel(x), art: x.geloescht && !v.geloescht ? 'geloescht' : 'geaendert', was });
      }
    }
  };
  vergleiche(alt.kategorien, neu.kategorien, 'kategorie', (k) => `${k.emoji ?? '📁'} ${k.name}`);
  vergleiche(alt.listen, neu.listen, 'liste', (l) => `${l.emoji ?? '☑️'} ${l.titel}`);
  return zeilen;
}
