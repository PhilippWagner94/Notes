import { EINKAUF_GRUPPEN, STICHWOERTER, type EinkaufGruppe } from '../data/einkauf';
import type { Liste, Punkt, Zustand } from '../core/typen';
import { punktAendern, sichtbarePunkte, type Akteur } from './listen';

// Reine Logik der Einkaufsliste (docs/KONZEPT.md Abschnitt 4).

const norm = (s: string) => s.trim().toLocaleLowerCase('de').replace(/\s+/g, ' ');

/**
 * Menge vorne oder hinten abtrennen: „2 Milch“, „500g Mehl“, „Eier 10“, „Bananen x3“, „3x Joghurt“.
 * Wörter wie „Kidneybohnen“ bleiben unberührt.
 */
export function mengeLesen(eingabe: string): { text: string; menge?: string } {
  const t = eingabe.trim().replace(/\s+/g, ' ');
  const einheit = '(?:g|kg|ml|l|stk\\.?|stück|pck\\.?|packungen?|dosen?|flaschen?|gläser|glas|bund|becher|x)';
  const vorne = new RegExp(`^(\\d+(?:[.,]\\d+)?\\s?${einheit}?|x\\d+)\\s+(.+)$`, 'i').exec(t);
  if (vorne) return { text: vorne[2], menge: vorne[1].replace(/\s/g, '') };
  const hinten = new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d+)?\\s?${einheit}?|x\\s?\\d+)$`, 'i').exec(t);
  if (hinten) return { text: hinten[1], menge: hinten[2].replace(/\s/g, '') };
  return { text: t };
}

export interface VerlaufEintrag {
  text: string;
  anzahl: number;
  gruppe?: string;
  zuletzt: string;
}

/**
 * Verlauf aller Einkaufslisten, auch gelöschter Punkte (Grabsteine bleiben 90 Tage).
 * Daraus kommen Vorschläge und die zuletzt verwendete Gruppe je Artikel.
 */
export function verlauf(z: Zustand): Map<string, VerlaufEintrag> {
  const m = new Map<string, VerlaufEintrag>();
  for (const l of z.listen) {
    if (l.typ !== 'einkauf') continue;
    for (const p of l.punkte) {
      const k = norm(p.text);
      if (!k) continue;
      const alt = m.get(k);
      if (!alt) m.set(k, { text: p.text.trim(), anzahl: 1, gruppe: p.gruppe, zuletzt: p.geaendert });
      else {
        alt.anzahl++;
        if (p.geaendert > alt.zuletzt) {
          alt.zuletzt = p.geaendert;
          if (p.gruppe) alt.gruppe = p.gruppe;
          alt.text = p.text.trim();
        }
      }
    }
  }
  return m;
}

/** Gruppe raten: zuerst, was ihr früher gewählt habt, dann Stichwörter, sonst „Sonstiges“. */
export function gruppeRaten(text: string, v?: Map<string, VerlaufEintrag>): EinkaufGruppe {
  const k = norm(text);
  const frueher = v?.get(k)?.gruppe;
  if (frueher && (EINKAUF_GRUPPEN as readonly string[]).includes(frueher)) return frueher as EinkaufGruppe;
  const mitRand = ` ${k} `;
  for (const [gruppe, woerter] of STICHWOERTER) if (woerter.some((w) => mitRand.includes(w))) return gruppe;
  return 'Sonstiges';
}

export const gruppeIndex = (g?: string) => {
  const i = (EINKAUF_GRUPPEN as readonly string[]).indexOf(g ?? 'Sonstiges');
  return i < 0 ? EINKAUF_GRUPPEN.length - 1 : i;
};

/** Offene Punkte nach Gruppen in Einkaufsreihenfolge; Erledigte („im Wagen“) getrennt, zuletzt abgehakte oben. */
export function einkaufAnsicht(l: Liste): { gruppen: { gruppe: EinkaufGruppe; punkte: Punkt[] }[]; imWagen: Punkt[] } {
  const punkte = sichtbarePunkte(l);
  const offen = punkte.filter((p) => !p.erledigt);
  const gruppen = EINKAUF_GRUPPEN.map((gruppe) => ({
    gruppe,
    punkte: offen.filter((p) => EINKAUF_GRUPPEN[gruppeIndex(p.gruppe)] === gruppe),
  })).filter((g) => g.punkte.length);
  const imWagen = punkte.filter((p) => p.erledigt).sort((a, b) => (b.erledigtAm ?? '').localeCompare(a.erledigtAm ?? ''));
  return { gruppen, imWagen };
}

/** Häufig gekaufte Artikel, die gerade nicht offen auf der Liste stehen. */
export function vorschlaege(z: Zustand, l: Liste, n = 12, v = verlauf(z)): VerlaufEintrag[] {
  const offen = new Set(sichtbarePunkte(l).filter((p) => !p.erledigt).map((p) => norm(p.text)));
  return [...v.entries()]
    .filter(([k]) => !offen.has(k))
    .map(([, e]) => e)
    .sort((a, b) => b.anzahl - a.anzahl || b.zuletzt.localeCompare(a.zuletzt))
    .slice(0, n);
}

/** Ist der Artikel schon offen auf der Liste? (dann nicht doppelt anlegen, nur Menge ergänzen) */
export function offenerPunkt(l: Liste, text: string): Punkt | undefined {
  const k = norm(text);
  return sichtbarePunkte(l).find((p) => !p.erledigt && norm(p.text) === k);
}

/** Abgehakte Punkte entfernen (als Grabstein, bleibt im Verlauf für Vorschläge). */
export function erledigteLeeren(l: Liste, a: Akteur): Liste {
  let r = l;
  for (const p of sichtbarePunkte(l)) if (p.erledigt) r = punktAendern(r, a, p.id, { geloescht: true });
  return r;
}
