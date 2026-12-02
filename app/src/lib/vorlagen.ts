import type { BereichId, Kategorie, Liste, Person, Zustand } from '../core/typen';
import { LISTEN_VORLAGEN, listenVorlage, type KategorieVorlage, type ListenVorlage } from '../data/vorlagen';
import { abschnittHinzufuegen, darfSehen, neueKategorie, neueListe, punktHinzufuegen, sichtbarePunkte, type Akteur } from './listen';

// Listen und Kategorien aus Vorlagen anlegen, Vorschläge aus Vorlage und früheren Listen.

/** Neue Liste aus einer Vorlage (Abschnitte und Punkte, alles offen). */
export function listeAusVorlage(
  z: Zustand,
  a: Akteur,
  v: ListenVorlage,
  ziel: { bereich: BereichId; kategorieId?: string; titel?: string; emoji?: string },
): Liste {
  let l: Liste = { ...neueListe(z, a, { bereich: ziel.bereich, kategorieId: ziel.kategorieId, typ: v.typ, titel: ziel.titel?.trim() || v.titel, emoji: ziel.emoji ?? v.emoji }), vorlage: v.id };
  if (v.felder) l = { ...l, felder: v.felder.map((f) => ({ ...f, id: a.neueId() })) };
  for (const t of v.punkte ?? []) l = punktHinzufuegen(l, a, t);
  for (const s of v.abschnitte ?? []) {
    l = abschnittHinzufuegen(l, a, s.titel);
    const id = l.abschnitte[l.abschnitte.length - 1].id;
    if (s.tageVorStichtag !== undefined) l = { ...l, abschnitte: l.abschnitte.map((x) => (x.id === id ? { ...x, tageVorStichtag: s.tageVorStichtag } : x)) };
    for (const t of s.punkte) l = punktHinzufuegen(l, a, t, id, s.tageVorStichtag !== undefined ? { faellig: { tageVorStichtag: s.tageVorStichtag } } : {});
  }
  return l;
}

/** Neue Kategorie mit Listen und Unterkategorien aus einer Vorlage. */
export function kategorieAusVorlage(
  z: Zustand,
  a: Akteur,
  v: KategorieVorlage,
  ziel: { bereich: BereichId; name?: string; emoji?: string; elternId?: string },
): { kategorien: Kategorie[]; listen: Liste[] } {
  const haupt = neueKategorie(z, a, { bereich: ziel.bereich, name: ziel.name?.trim() || v.name, emoji: ziel.emoji ?? v.emoji, ...(ziel.elternId ? { elternId: ziel.elternId } : {}) });
  const kategorien = [haupt];
  const listen: Liste[] = [];
  const mit = (zz: Zustand) => ({ ...zz, kategorien: [...zz.kategorien, ...kategorien], listen: [...zz.listen, ...listen] });
  for (const id of v.listen) {
    const lv = listenVorlage(id);
    if (lv) listen.push(listeAusVorlage(mit(z), a, lv, { bereich: ziel.bereich, kategorieId: haupt.id }));
  }
  // Unterkategorien nur auf oberster Ebene (höchstens eine Unterebene)
  if (!ziel.elternId) {
    for (const u of v.unterkategorien ?? []) {
      const k = neueKategorie(mit(z), a, { bereich: ziel.bereich, name: u.name, emoji: u.emoji, elternId: haupt.id });
      kategorien.push(k);
      for (const id of u.listen) {
        const lv = listenVorlage(id);
        if (lv) listen.push(listeAusVorlage(mit(z), a, lv, { bereich: ziel.bereich, kategorieId: k.id }));
      }
    }
  }
  return { kategorien, listen };
}

const norm = (s: string) => s.trim().toLocaleLowerCase('de');

export interface Vorschlag {
  text: string;
  abschnitt?: string;
  /** in wie vielen früheren Listen vorgekommen */
  anzahl: number;
  ausVorlage: boolean;
}

/**
 * Vorschläge für eine Checkliste: Punkte der Vorlage und häufige Punkte aus früheren Listen
 * derselben Vorlage (bzw. ohne Vorlage: derselben Kategorie). Was schon in der Liste steht, fehlt.
 * Muster: frueherePunkte im Unterrichtsorganizer (Wettkampf-Checkliste).
 */
export function vorschlaegeFuer(z: Zustand, l: Liste, ich: Person): Vorschlag[] {
  const vorhanden = new Set(sichtbarePunkte(l).map((p) => norm(p.text)));
  const m = new Map<string, Vorschlag>();
  const merke = (text: string, abschnitt: string | undefined, ausVorlage: boolean) => {
    const k = norm(text);
    if (!k || vorhanden.has(k)) return;
    const alt = m.get(k);
    if (alt) {
      alt.anzahl += ausVorlage ? 0 : 1;
      alt.ausVorlage ||= ausVorlage;
      alt.abschnitt ??= abschnitt;
    } else m.set(k, { text: text.trim(), abschnitt, anzahl: ausVorlage ? 0 : 1, ausVorlage });
  };
  const andere = z.listen.filter(
    (x) =>
      x.id !== l.id &&
      !x.geloescht &&
      x.typ === l.typ &&
      darfSehen(x.bereich, ich) &&
      (l.vorlage ? x.vorlage === l.vorlage : !!l.kategorieId && x.kategorieId === l.kategorieId),
  );
  for (const x of andere) {
    const titel = new Map(x.abschnitte.map((s) => [s.id, s.titel]));
    const gesehen = new Set<string>();
    for (const p of sichtbarePunkte(x)) {
      if (gesehen.has(norm(p.text))) continue;
      gesehen.add(norm(p.text));
      merke(p.text, p.abschnittId ? titel.get(p.abschnittId) : undefined, false);
    }
  }
  const v = LISTEN_VORLAGEN.find((x) => x.id === l.vorlage);
  for (const t of v?.punkte ?? []) merke(t, undefined, true);
  for (const s of v?.abschnitte ?? []) for (const t of s.punkte) merke(t, s.titel, true);
  return [...m.values()].sort((a, b) => b.anzahl - a.anzahl);
}

/** Ausgewählte Vorschläge übernehmen; fehlende Abschnitte werden angelegt. */
export function vorschlaegeUebernehmen(l: Liste, a: Akteur, auswahl: Vorschlag[]): Liste {
  let r = l;
  for (const v of auswahl) {
    let abschnitt = v.abschnitt ? r.abschnitte.find((s) => norm(s.titel) === norm(v.abschnitt!)) : undefined;
    if (v.abschnitt && !abschnitt) {
      r = abschnittHinzufuegen(r, a, v.abschnitt);
      abschnitt = r.abschnitte[r.abschnitte.length - 1];
    }
    r = punktHinzufuegen(r, a, v.text, abschnitt?.id);
  }
  return r;
}
