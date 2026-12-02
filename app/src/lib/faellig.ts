import type { Kategorie, Liste, Person, Punkt, Zustand } from '../core/typen';
import { darfSehen, listenUnter, meinTeilErledigt, pfad, sichtbarePunkte, versteckt } from './listen';

// Fälligkeiten (Phase 4): fest als Datum oder relativ zum Stichtag der Kategorie (z. B. 90 Tage vor der Hochzeit).

/** ISO-Datum plus/minus Tage (ohne Zeitzonen-Fallen, rechnet in UTC) */
export function plusTage(datum: string, tage: number): string {
  const [y, m, d] = datum.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + tage)).toISOString().slice(0, 10);
}

export function heuteIso(jetzt = new Date()): string {
  return `${jetzt.getFullYear()}-${String(jetzt.getMonth() + 1).padStart(2, '0')}-${String(jetzt.getDate()).padStart(2, '0')}`;
}

/** Nächster Stichtag über der Liste (Unterkategorie vor Hauptkategorie). */
export function stichtagFuer(z: Zustand, l: Pick<Liste, 'kategorieId'>): Kategorie['stichtag'] {
  const kette = pfad(z, l.kategorieId);
  for (let i = kette.length - 1; i >= 0; i--) if (kette[i].stichtag) return kette[i].stichtag;
  return undefined;
}

/** Fälligkeitsdatum eines Punkts; relativ nur, wenn es einen Stichtag gibt. */
export function faelligAm(p: Pick<Punkt, 'faellig'>, stichtag?: string): string | undefined {
  if (!p.faellig) return undefined;
  if (typeof p.faellig === 'string') return p.faellig;
  return stichtag ? plusTage(stichtag, -p.faellig.tageVorStichtag) : undefined;
}

/** „90 Tage vorher“, „am Tag“, „14 Tage danach“ */
export function abstandText(tage: number): string {
  if (tage === 0) return 'am Tag';
  const n = Math.abs(tage);
  const einheit = n % 30 === 0 && n >= 30 ? `${n / 30} ${n === 30 ? 'Monat' : 'Monate'}` : n % 7 === 0 && n >= 7 ? `${n / 7} ${n === 7 ? 'Woche' : 'Wochen'}` : `${n} ${n === 1 ? 'Tag' : 'Tage'}`;
  return `${einheit} ${tage > 0 ? 'vorher' : 'danach'}`;
}

export interface FaelligEintrag {
  liste: Liste;
  punkt: Punkt;
  datum: string;
  ueberfaellig: boolean;
}

/**
 * Offene Punkte mit Fälligkeit bis `heute + tage` (Überfälliges inklusive), für die Startseite.
 * Bei „jeder“ zählt der eigene Teil. Fremdes Privates und Archiviertes bleibt draußen.
 */
export function faelligBis(z: Zustand, ich: Person, heute: string, tage = 14): FaelligEintrag[] {
  const grenze = plusTage(heute, tage);
  const aus: FaelligEintrag[] = [];
  for (const l of z.listen) {
    if (l.geloescht || l.archiviert || !darfSehen(l.bereich, ich) || versteckt(z, l)) continue;
    const st = stichtagFuer(z, l)?.datum;
    for (const p of sichtbarePunkte(l)) {
      if (meinTeilErledigt(p, ich) || p.erledigt) continue;
      const d = faelligAm(p, st);
      if (d && d <= grenze) aus.push({ liste: l, punkt: p, datum: d, ueberfaellig: d < heute });
    }
  }
  return aus.sort((a, b) => a.datum.localeCompare(b.datum) || a.punkt.text.localeCompare(b.punkt.text, 'de'));
}

// ---------- Kalender-Export (.ics) ----------

export interface Termin {
  uid: string;
  titel: string;
  datum: string;
  beschreibung?: string;
}

const esc = (t: string) => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Lange Zeilen nach RFC 5545 umbrechen (75 Zeichen, Fortsetzung mit Leerzeichen). */
function falten(zeile: string): string {
  const teile: string[] = [];
  let rest = zeile;
  while ([...rest].length > 74) {
    const z = [...rest];
    teile.push(z.slice(0, 74).join(''));
    rest = ' ' + z.slice(74).join('');
  }
  teile.push(rest);
  return teile.join('\r\n');
}

/** Ganztägige Termine als .ics (iPhone und Android können die Datei direkt in den Kalender übernehmen). */
export function ics(termine: Termin[], name: string, jetzt = new Date()): string {
  const stempel = jetzt.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const zeilen = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Notizen//Philipp und Franzi//DE', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc(name)}`];
  for (const t of termine) {
    zeilen.push(
      'BEGIN:VEVENT',
      `UID:${t.uid}@notizen`,
      `DTSTAMP:${stempel}`,
      `DTSTART;VALUE=DATE:${t.datum.replace(/-/g, '')}`,
      `DTEND;VALUE=DATE:${plusTage(t.datum, 1).replace(/-/g, '')}`,
      `SUMMARY:${esc(t.titel)}`,
      ...(t.beschreibung ? [`DESCRIPTION:${esc(t.beschreibung)}`] : []),
      'END:VEVENT',
    );
  }
  zeilen.push('END:VCALENDAR');
  return zeilen.map(falten).join('\r\n') + '\r\n';
}

/** Termine einer Liste bzw. aller Listen einer Kategorie (inklusive Stichtag); Erledigtes bleibt draußen. */
export function termineFuer(z: Zustand, ziel: { liste: Liste } | { kategorie: Kategorie }): Termin[] {
  const listen = 'liste' in ziel ? [ziel.liste] : listenUnter(z, ziel.kategorie.id).filter((l) => !l.archiviert);
  const termine: Termin[] = [];
  if ('kategorie' in ziel && ziel.kategorie.stichtag) {
    termine.push({ uid: `stichtag-${ziel.kategorie.id}`, titel: `${ziel.kategorie.emoji ?? '📅'} ${ziel.kategorie.stichtag.label}`, datum: ziel.kategorie.stichtag.datum });
  }
  for (const l of listen) {
    const st = stichtagFuer(z, l)?.datum;
    for (const p of sichtbarePunkte(l)) {
      const d = faelligAm(p, st);
      if (d && !p.erledigt) termine.push({ uid: p.id, titel: p.text, datum: d, beschreibung: [l.titel, p.notiz].filter(Boolean).join(' – ') });
    }
  }
  return termine.sort((a, b) => a.datum.localeCompare(b.datum));
}
