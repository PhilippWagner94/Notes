import { describe, expect, it } from 'vitest';
import type { Kategorie } from '../core/typen';
import { listenVorlage } from '../data/vorlagen';
import { abhaken, punktHinzufuegen } from './listen';
import { abstandText, faelligAm, faelligBis, ics, plusTage, stichtagFuer, termineFuer } from './faellig';
import { listeAusVorlage } from './vorlagen';
import { akteur, liste, punkt, zustand } from './test-hilfe';

const kat = (id: string, extra: Partial<Kategorie> = {}): Kategorie => ({
  id,
  bereich: 'gemeinsam',
  name: id,
  sortierung: 0,
  erstellt: '2026-12-01',
  erstelltVon: 'philipp',
  geaendert: '2026-12-01',
  geaendertVon: 'philipp',
  ...extra,
});

describe('Fälligkeiten', () => {
  it('Datumsrechnung und Texte', () => {
    expect(plusTage('2027-03-01', -1)).toBe('2027-02-28');
    expect(plusTage('2027-08-14', -365)).toBe('2026-08-14');
    expect(abstandText(90)).toBe('3 Monate vorher');
    expect(abstandText(7)).toBe('1 Woche vorher');
    expect(abstandText(0)).toBe('am Tag');
    expect(abstandText(-14)).toBe('2 Wochen danach');
    expect(faelligAm({ faellig: '2027-01-10' })).toBe('2027-01-10');
    expect(faelligAm({ faellig: { tageVorStichtag: 30 } }, '2027-06-01')).toBe('2027-05-02');
    expect(faelligAm({ faellig: { tageVorStichtag: 30 } })).toBeUndefined();
  });

  it('Stichtag: Unterkategorie vor Hauptkategorie', () => {
    const z = zustand({ kategorien: [kat('h', { stichtag: { datum: '2027-06-01', label: 'Hochzeit' } }), kat('u', { elternId: 'h' })] });
    expect(stichtagFuer(z, { kategorieId: 'u' })?.datum).toBe('2027-06-01');
    expect(stichtagFuer(z, {})).toBeUndefined();
  });

  it('Hochzeitsvorlage: neue Punkte im Abschnitt bekommen die Fälligkeit des Abschnitts', () => {
    const l = listeAusVorlage(zustand(), akteur(), listenVorlage('hochzeit')!, { bereich: 'gemeinsam', kategorieId: 'h' });
    expect(l.abschnitte.map((a) => a.tageVorStichtag)).toEqual([365, 270, 180, 90, 30, 7, 0, -14]);
  });

  it('Fällig-Ansicht: Überfälliges und die nächsten 14 Tage, jeder sieht seinen Teil', () => {
    const a = akteur('franzi');
    let l = liste('l', { kategorieId: 'h' });
    l = punktHinzufuegen(l, a, 'Location buchen', undefined, { faellig: { tageVorStichtag: 365 } }); // 2026-06-01: überfällig
    l = punktHinzufuegen(l, a, 'Pass prüfen', undefined, { faellig: '2026-12-10', zustaendig: 'jeder' });
    l = punktHinzufuegen(l, a, 'Später', undefined, { faellig: '2027-01-30' });
    l = punktHinzufuegen(l, a, 'Erledigt', undefined, { faellig: '2026-12-03' });
    l = abhaken(l, a, l.punkte[3].id, true);
    l = abhaken(l, a, l.punkte[1].id, true); // Franzis Teil
    const z = zustand({ kategorien: [kat('h', { stichtag: { datum: '2027-06-01', label: 'Hochzeit' } })], listen: [l, liste('privat', { bereich: 'philipp', punkte: [punkt('x', { faellig: '2026-12-05' })] })] });
    expect(faelligBis(z, 'franzi', '2026-12-02').map((e) => [e.punkt.text, e.ueberfaellig])).toEqual([['Location buchen', true]]);
    expect(faelligBis(z, 'philipp', '2026-12-02').map((e) => e.punkt.text)).toEqual(['Location buchen', 'x', 'Pass prüfen']);
  });

  it('.ics mit Stichtag und offenen Terminen, Sonderzeichen maskiert', () => {
    const k = kat('h', { name: 'Hochzeit', emoji: '💍', stichtag: { datum: '2027-06-01', label: 'Hochzeit' } });
    const l = liste('l', { titel: 'Checkliste', kategorieId: 'h', punkte: [punkt('p1', { text: 'Ringe, Gravur; abholen', faellig: { tageVorStichtag: 7 } }), punkt('p2', { text: 'ohne Datum' })] });
    const z = zustand({ kategorien: [k], listen: [l] });
    const t = termineFuer(z, { kategorie: k });
    expect(t.map((x) => x.datum)).toEqual(['2027-05-25', '2027-06-01']);
    const text = ics(t, 'Hochzeit', new Date('2026-12-02T10:00:00Z'));
    expect(text).toContain('DTSTART;VALUE=DATE:20270525\r\nDTEND;VALUE=DATE:20270526');
    expect(text).toContain('SUMMARY:Ringe\\, Gravur\\; abholen');
    expect(text.split('\r\n').every((z) => [...z].length <= 75)).toBe(true);
    expect(text.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
  });
});
