import { describe, expect, it } from 'vitest';
import type { Feld } from '../core/typen';
import { punktHinzufuegen } from './listen';
import { zusammenfuehren } from './merge';
import { bewerten, feldHinzufuegen, feldVerschieben, match, objekteSortiert, tabelle, wertAnzeige, wertSetzen, zahlLesen } from './vergleich';
import { akteur, liste, zustand } from './test-hilfe';

const felder: Feld[] = [
  { id: 'preis', name: 'Kaufpreis', art: 'euro', besser: 'niedrig' },
  { id: 'flaeche', name: 'Wohnfläche', art: 'zahl', einheit: 'm²', besser: 'hoch' },
  { id: 'garten', name: 'Garten', art: 'janein', besser: 'hoch' },
  { id: 'heizung', name: 'Heizung', art: 'text' },
];

describe('Vergleich', () => {
  const p = akteur('philipp', '2026-12-02T10:00:00.000Z');
  const f = akteur('franzi', '2026-12-02T10:00:01.000Z');
  let l = liste('haus', { typ: 'vergleich', felder });
  l = punktHinzufuegen(l, p, 'Musterstraße 1');
  l = punktHinzufuegen(l, p, 'Am Bach 7');
  l = punktHinzufuegen(l, p, 'Dorfplatz 3');
  const [a, b, c] = l.punkte.map((x) => x.id);
  l = wertSetzen(l, p, a, 'preis', 420000);
  l = wertSetzen(l, p, b, 'preis', 380000);
  l = wertSetzen(l, p, a, 'flaeche', 140);
  l = wertSetzen(l, p, b, 'flaeche', 120);
  l = wertSetzen(l, p, c, 'flaeche', 140);
  l = wertSetzen(l, p, a, 'garten', true);
  l = wertSetzen(l, p, b, 'garten', false);
  l = wertSetzen(l, p, a, 'heizung', 'Wärmepumpe');

  it('Tabelle markiert die besten Werte je Feld', () => {
    const t = tabelle(felder, l.punkte);
    expect(t.map((z) => [z.feld.id, z.beste])).toEqual([
      ['preis', [1]],
      ['flaeche', [0, 2]],
      ['garten', [0]],
      ['heizung', []],
    ]);
    expect(wertAnzeige(felder[0], 420000)).toBe('420.000 €');
    expect(wertAnzeige(felder[1], 140)).toBe('140 m²');
    expect(wertAnzeige(felder[2], false)).toBe('nein');
    expect(wertAnzeige(felder[3], undefined)).toBe('–');
  });

  it('Bewertung pro Person, gleichzeitig bewertet geht nichts verloren, Sortierung und ❤️', () => {
    const vonP = bewerten(bewerten(l, p, b, 3), p, a, 1);
    const vonF = bewerten(l, f, b, 2);
    const m = zusammenfuehren(zustand({ listen: [vonP] }), zustand({ listen: [vonF] })).zustand.listen[0];
    const bb = m.punkte.find((x) => x.id === b)!;
    expect(bb.bewertung?.philipp?.wert).toBe(3);
    expect(bb.bewertung?.franzi?.wert).toBe(2);
    expect(match(bb)).toBe(true);
    expect(objekteSortiert(m).map((x) => x.text)).toEqual(['Am Bach 7', 'Musterstraße 1', 'Dorfplatz 3']);
  });

  it('Werte löschen, Zahlen lesen, Felder pflegen', () => {
    expect(wertSetzen(l, p, a, 'heizung', '').punkte[0].werte?.heizung).toBeUndefined();
    expect(zahlLesen('350.000 €')).toBe(350000);
    expect(zahlLesen('120,5')).toBe(120.5);
    expect(zahlLesen('abc')).toBeUndefined();
    const mit = feldHinzufuegen(l, p, { name: 'Baujahr', art: 'zahl', besser: 'hoch' });
    expect(mit.felder!.map((x) => x.name)).toEqual(['Kaufpreis', 'Wohnfläche', 'Garten', 'Heizung', 'Baujahr']);
    expect(feldVerschieben(mit, p, 'preis', 1).felder![1].id).toBe('preis');
  });
});
