import { describe, expect, it } from 'vitest';
import { einkaufAnsicht, erledigteLeeren, gruppeRaten, mengeLesen, offenerPunkt, verlauf, vorschlaege } from './einkauf';
import { abhaken, punktHinzufuegen } from './listen';
import { akteur, liste, punkt, zustand } from './test-hilfe';

describe('Menge', () => {
  it('vorne, hinten, mit Einheit, sonst unverändert', () => {
    expect(mengeLesen('2 Milch')).toEqual({ text: 'Milch', menge: '2' });
    expect(mengeLesen('500 g Mehl')).toEqual({ text: 'Mehl', menge: '500g' });
    expect(mengeLesen('3x Joghurt')).toEqual({ text: 'Joghurt', menge: '3x' });
    expect(mengeLesen('Eier 10')).toEqual({ text: 'Eier', menge: '10' });
    expect(mengeLesen('Bananen x3')).toEqual({ text: 'Bananen', menge: 'x3' });
    expect(mengeLesen('Kidneybohnen')).toEqual({ text: 'Kidneybohnen' });
    expect(mengeLesen('Cola Zero')).toEqual({ text: 'Cola Zero' });
  });
});

describe('Gruppe raten', () => {
  it('Stichwörter in eurer Reihenfolge', () => {
    expect(gruppeRaten('Äpfel')).toBe('Obst');
    expect(gruppeRaten('Cherrytomaten')).toBe('Gemüse');
    expect(gruppeRaten('Vollkornbrot')).toBe('Brot');
    expect(gruppeRaten('Hackfleisch')).toBe('Fleisch');
    expect(gruppeRaten('Salami')).toBe('Wurst');
    expect(gruppeRaten('Gouda')).toBe('Käse');
    expect(gruppeRaten('Milch')).toBe('Joghurt');
    expect(gruppeRaten('Haferflocken')).toBe('Müsli');
    expect(gruppeRaten('Backpulver')).toBe('Backen');
    expect(gruppeRaten('Schokolade')).toBe('Süßes');
    expect(gruppeRaten('Pfefferminztee')).toBe('Tee');
    expect(gruppeRaten('Basmatireis')).toBe('Reis');
    expect(gruppeRaten('Spaghetti')).toBe('Nudeln');
    expect(gruppeRaten('Maggi Fix Lasagne')).toBe('Würzen & Fertiges');
    expect(gruppeRaten('Mais Dose')).toBe('Konserven');
    expect(gruppeRaten('Zahnpasta')).toBe('Hygiene');
    expect(gruppeRaten('Chips')).toBe('Salzgebäck');
    expect(gruppeRaten('Tiefkühlpizza')).toBe('Tiefkühl');
    expect(gruppeRaten('Mineralwasser')).toBe('Getränke');
    expect(gruppeRaten('Glühbirne')).toBe('Sonstiges');
  });

  it('eure frühere Wahl gewinnt', () => {
    const z = zustand({ listen: [liste('e', { typ: 'einkauf', punkte: [punkt('x', { text: 'Glühbirne', gruppe: 'Hygiene', geloescht: true })] })] });
    expect(gruppeRaten('glühbirne', verlauf(z))).toBe('Hygiene');
  });
});

describe('Einkaufsliste', () => {
  const a = akteur('franzi', '2026-12-02T10:00:00.000Z');

  it('gruppiert offen in Einkaufsreihenfolge, Erledigtes in den Wagen', () => {
    let l = liste('e', { typ: 'einkauf' });
    l = punktHinzufuegen(l, a, 'Chips', undefined, { gruppe: 'Salzgebäck' });
    l = punktHinzufuegen(l, a, 'Äpfel', undefined, { gruppe: 'Obst' });
    l = punktHinzufuegen(l, a, 'Brot', undefined, { gruppe: 'Brot' });
    l = punktHinzufuegen(l, a, 'Dübel');
    l = abhaken(l, a, l.punkte[2].id, true);
    const v = einkaufAnsicht(l);
    expect(v.gruppen.map((g) => g.gruppe)).toEqual(['Obst', 'Salzgebäck', 'Sonstiges']);
    expect(v.imWagen.map((p) => p.text)).toEqual(['Brot']);
  });

  it('leeren entfernt nur Erledigtes, Verlauf liefert Vorschläge', () => {
    let l = liste('e', { typ: 'einkauf' });
    for (const t of ['Milch', 'Brot', 'Käse']) l = punktHinzufuegen(l, a, t);
    l = abhaken(abhaken(l, a, l.punkte[0].id, true), a, l.punkte[1].id, true);
    l = erledigteLeeren(l, a);
    expect(einkaufAnsicht(l).gruppen.flatMap((g) => g.punkte.map((p) => p.text))).toEqual(['Käse']);
    l = punktHinzufuegen(l, a, 'Milch');
    const alt = liste('alt', { typ: 'einkauf', punkte: [punkt('m', { text: 'milch', geloescht: true }), punkt('b', { text: 'Brot', geloescht: true })] });
    const z = zustand({ listen: [l, alt] });
    // Milch steht offen auf der Liste → kein Vorschlag; Brot 2× gekauft → vorne
    expect(vorschlaege(z, l).map((e) => e.text)).toEqual(['Brot']);
    expect(offenerPunkt(l, ' MILCH ')?.text).toBe('Milch');
  });
});

describe('Gruppe raten: Fallen', () => {
  it('Teilwörter führen nicht in die falsche Gruppe', () => {
    expect(gruppeRaten('Basmatireis')).toBe('Reis');
    expect(gruppeRaten('Schweinefilet')).toBe('Fleisch');
    expect(gruppeRaten('Kölln Flocken')).toBe('Müsli');
    expect(gruppeRaten('Crème fraîche')).toBe('Joghurt');
    expect(gruppeRaten('Orangensaft')).toBe('Getränke');
    expect(gruppeRaten('Milchschokolade')).toBe('Süßes');
    expect(gruppeRaten('Eis am Stiel')).toBe('Tiefkühl');
    expect(gruppeRaten('Olivenöl')).toBe('Würzen & Fertiges');
  });
});
