import { describe, expect, it } from 'vitest';
import { abhaken, punktHinzufuegen, punktLoeschen } from './listen';
import { grabsteineAufraeumen, zusammenfuehren } from './merge';
import { akteur, liste, punkt, zustand } from './test-hilfe';

describe('zusammenfuehren: beide Handys gleichzeitig', () => {
  const basis = liste('einkauf', { typ: 'einkauf', punkte: [punkt('milch', { sortierung: 0 }), punkt('brot', { sortierung: 1 })] });

  it('beide ergänzen Punkte in derselben Liste: nichts geht verloren', () => {
    const p = punktHinzufuegen(basis, akteur('philipp', '2026-12-02T08:00:00.000Z'), 'Käse');
    const f = punktHinzufuegen(basis, akteur('franzi', '2026-12-02T08:00:05.000Z'), 'Äpfel');
    const e = zusammenfuehren(zustand({ listen: [p] }), zustand({ listen: [f] }));
    expect(e.zustand.listen[0].punkte.map((x) => x.text).sort()).toEqual(['Käse', 'brot', 'milch', 'Äpfel']);
    expect(e.geaendert).toBe(1);
  });

  it('einer hakt ab, der andere ändert einen anderen Punkt: beides bleibt', () => {
    const p = abhaken(basis, akteur('philipp', '2026-12-02T09:00:00.000Z'), 'milch', true);
    const f = punktLoeschen(basis, akteur('franzi', '2026-12-02T08:59:00.000Z'), 'brot');
    const e = zusammenfuehren(zustand({ listen: [p] }), zustand({ listen: [f] }));
    const punkte = new Map(e.zustand.listen[0].punkte.map((x) => [x.id, x]));
    expect(punkte.get('milch')).toMatchObject({ erledigt: true, erledigtVon: 'philipp' });
    expect(punkte.get('brot')?.geloescht).toBe(true);
  });

  it('am selben Punkt gewinnt die neuere Änderung', () => {
    const p = abhaken(basis, akteur('philipp', '2026-12-02T09:00:00.000Z'), 'milch', true);
    const f = abhaken(p, akteur('franzi', '2026-12-02T09:01:00.000Z'), 'milch', false);
    expect(zusammenfuehren(zustand({ listen: [p] }), zustand({ listen: [f] })).zustand.listen[0].punkte[0].erledigt).toBe(false);
    expect(zusammenfuehren(zustand({ listen: [f] }), zustand({ listen: [p] })).zustand.listen[0].punkte[0].erledigt).toBe(false);
  });

  it('Listenkopf: neuerer Titel gewinnt, Punkte trotzdem vereinigt', () => {
    const p = { ...punktHinzufuegen(basis, akteur('philipp', '2026-12-02T08:00:00.000Z'), 'Käse') };
    const f = { ...basis, titel: 'Wocheneinkauf', geaendert: '2026-12-02T10:00:00.000Z', geaendertVon: 'franzi' as const };
    const l = zusammenfuehren(zustand({ listen: [p] }), zustand({ listen: [f] })).zustand.listen[0];
    expect(l.titel).toBe('Wocheneinkauf');
    expect(l.punkte.some((x) => x.text === 'Käse')).toBe(true);
  });

  it('gelöschte Liste bleibt als Grabstein und zählt als gelöscht', () => {
    const f = { ...basis, geloescht: true as const, geaendert: '2026-12-02T10:00:00.000Z' };
    const e = zusammenfuehren(zustand({ listen: [basis] }), zustand({ listen: [f] }));
    expect(e.geloescht).toBe(1);
    expect(e.zustand.listen[0].geloescht).toBe(true);
  });

  it('neue Liste vom anderen Handy wird gezählt, gleicher Stand ändert nichts', () => {
    expect(zusammenfuehren(zustand(), zustand({ listen: [basis] })).neu).toBe(1);
    const e = zusammenfuehren(zustand({ listen: [basis] }), zustand({ listen: [basis] }));
    expect(e.neu + e.geaendert + e.geloescht).toBe(0);
  });

  it('PIN: die zuletzt gesetzte gilt, je Person getrennt', () => {
    const a = zustand({ pins: { philipp: { hash: 'a', salt: 's', gesetzt: '2026-12-01' } } });
    const b = zustand({ pins: { philipp: { hash: 'b', salt: 's', gesetzt: '2026-12-02' }, franzi: { hash: 'f', salt: 's', gesetzt: '2026-11-01' } } });
    const e = zusammenfuehren(a, b);
    expect(e.zustand.pins.philipp?.hash).toBe('b');
    expect(e.zustand.pins.franzi?.hash).toBe('f');
    expect(e.geaendert).toBe(1);
  });
});

describe('grabsteineAufraeumen', () => {
  it('entfernt alte Grabsteine von Listen und Punkten, neue bleiben', () => {
    const l = liste('l', {
      punkte: [punkt('alt', { geloescht: true, geaendert: '2026-01-01T00:00:00.000Z' }), punkt('neu', { geloescht: true, geaendert: '2026-12-01T00:00:00.000Z' }), punkt('ok')],
    });
    const weg = liste('weg', { geloescht: true, geaendert: '2026-01-01T00:00:00.000Z' });
    const z = grabsteineAufraeumen(zustand({ listen: [l, weg] }), new Date('2026-12-02T00:00:00Z'));
    expect(z.listen.map((x) => x.id)).toEqual(['l']);
    expect(z.listen[0].punkte.map((x) => x.id)).toEqual(['neu', 'ok']);
  });
});

describe('„jeder“: beide müssen abhaken', () => {
  const basis = liste('reise', { punkte: [punkt('pass', { text: 'Reisepass prüfen', zustaendig: 'jeder' })] });

  it('ein Haken reicht nicht, beide Haken = erledigt', () => {
    const f = abhaken(basis, akteur('franzi', '2026-12-02T09:00:00.000Z'), 'pass', true);
    expect(f.punkte[0]).toMatchObject({ erledigt: false });
    expect(f.punkte[0].erledigtJe?.franzi?.wert).toBe(true);
    const beide = abhaken(f, akteur('philipp', '2026-12-02T09:05:00.000Z'), 'pass', true);
    expect(beide.punkte[0]).toMatchObject({ erledigt: true, erledigtVon: 'philipp' });
    const zurueck = abhaken(beide, akteur('franzi', '2026-12-02T09:06:00.000Z'), 'pass', false);
    expect(zurueck.punkte[0].erledigt).toBe(false);
  });

  it('gleichzeitig auf zwei Handys abgehakt: nach dem Abgleich erledigt', () => {
    const f = abhaken(basis, akteur('franzi', '2026-12-02T09:00:00.000Z'), 'pass', true);
    const p = abhaken(basis, akteur('philipp', '2026-12-02T09:00:01.000Z'), 'pass', true);
    for (const [a, b] of [[f, p], [p, f]]) {
      const x = zusammenfuehren(zustand({ listen: [a] }), zustand({ listen: [b] })).zustand.listen[0].punkte[0];
      expect(x.erledigt).toBe(true);
      expect(x.erledigtJe?.franzi?.wert && x.erledigtJe?.philipp?.wert).toBe(true);
    }
  });
});
