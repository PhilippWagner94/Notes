import { describe, expect, it } from 'vitest';
import { abhaken, punktHinzufuegen } from './listen';
import { claudeFassung, vorschauZeilen } from './importieren';
import { zusammenfuehren } from './merge';
import { akteur, liste, punkt, zustand } from './test-hilfe';

const ALT = '2026-12-01T08:00:00.000Z';
const JETZT = '2026-12-07T08:00:00.000Z'; // Einlesen passiert immer nach den Änderungen am Handy

describe('Import einer Claude-Datei', () => {
  // Fassung 1 von Claude, auf dem Handy abgehakt und ergänzt (später als die Datei 2 erzeugt wurde)
  const v1 = liste('ocho', { titel: 'Ocho Rios', von: 'claude', punkte: [punkt('c1', { text: 'Bestätigung' }), punkt('c2', { text: 'Wasserschuhe' }), punkt('c3', { text: 'Alt' })] });
  let handy = abhaken(v1, akteur('franzi', '2026-12-06T08:00:00.000Z'), 'c2', true);
  handy = punktHinzufuegen(handy, akteur('franzi', '2026-12-06T08:00:00.000Z'), 'Handtuch');
  handy = { ...handy, angepinnt: true, sortierung: 7 };
  const lokal = zustand({ listen: [handy] });

  // Fassung 2: Titel neu, c1 umformuliert, c3 entfernt, c4 neu (Datei ist älter als die Änderungen am Handy!)
  const v2 = liste('ocho', {
    titel: 'Ocho Rios – Blue Hole',
    geaendert: ALT,
    punkte: [punkt('c1', { text: 'Treffpunkt 08:30 bestätigen', geaendert: ALT }), punkt('c2', { text: 'Wasserschuhe', geaendert: ALT }), punkt('c4', { text: 'Bargeld USD', geaendert: ALT })],
  });

  it('gilt als neueste Fassung, Haken und eigene Punkte bleiben', () => {
    const f = claudeFassung(lokal, zustand({ listen: [v2] }), JETZT, 'philipp');
    const l = zusammenfuehren(lokal, f).zustand.listen[0];
    expect(l.titel).toBe('Ocho Rios – Blue Hole');
    expect(l).toMatchObject({ angepinnt: true, sortierung: 7, von: 'claude' });
    const p = new Map(l.punkte.map((x) => [x.text, x]));
    expect(p.get('Treffpunkt 08:30 bestätigen')?.erledigt).toBeFalsy();
    expect(p.get('Wasserschuhe')).toMatchObject({ erledigt: true, erledigtVon: 'franzi' });
    expect(p.get('Bargeld USD')).toBeDefined();
    expect(p.get('Handtuch')).toMatchObject({ eigen: true });
    expect(p.get('Alt')?.geloescht).toBe(true);
  });

  it('ohne die Aufbereitung würde die ältere Datei verlieren (deshalb gibt es claudeFassung)', () => {
    const l = zusammenfuehren(lokal, zustand({ listen: [v2] })).zustand.listen[0];
    expect(l.titel).toBe('Ocho Rios');
  });

  it('übersteht danach den Abgleich mit dem anderen Handy, das noch Fassung 1 hat', () => {
    const neu = zusammenfuehren(lokal, claudeFassung(lokal, zustand({ listen: [v2] }), JETZT, 'philipp')).zustand;
    const anderes = zustand({ listen: [handy] });
    const l = zusammenfuehren(anderes, neu).zustand.listen[0];
    expect(l.titel).toBe('Ocho Rios – Blue Hole');
    expect(l.punkte.find((x) => x.id === 'c3')?.geloescht).toBe(true);
    expect(l.punkte.find((x) => x.id === 'c2')?.erledigt).toBe(true);
  });

  it('neue Listen und Kategorien, PINs nie aus der Datei, Vorschau nennt Titel', () => {
    const datei = zustand({
      kategorien: [{ id: 'k', bereich: 'gemeinsam', name: 'Karibik', emoji: '🚢', sortierung: 0, erstellt: ALT, erstelltVon: 'philipp', geaendert: ALT, geaendertVon: 'philipp' }],
      listen: [liste('neu', { titel: 'Packliste', kategorieId: 'k' }), v2],
      pins: { philipp: { hash: 'x', salt: 'y', gesetzt: JETZT } },
    });
    const f = claudeFassung(lokal, datei, JETZT, 'philipp');
    expect(f.pins).toEqual({});
    const z = zusammenfuehren(lokal, f).zustand;
    expect(vorschauZeilen(lokal, z)).toEqual([
      { titel: '🚢 Karibik', art: 'neu', was: 'kategorie' },
      { titel: '☑️ Ocho Rios – Blue Hole', art: 'geaendert', was: 'liste' },
      { titel: '☑️ Packliste', art: 'neu', was: 'liste' },
    ]);
  });
});

describe('minimale Datei von Claude (wie in docs/IMPORT-FORMAT.md)', () => {
  it('reicht: IDs, Bereich, Typ, Titel, Texte', async () => {
    const { leseDateiMitKopf } = await import('./datei');
    const text = JSON.stringify({
      format: 'notizen',
      version: 1,
      von: 'claude',
      kategorien: [{ id: 'karibik', bereich: 'gemeinsam', name: 'Karibik-Kreuzfahrt', emoji: '🚢', stichtag: { datum: '2027-02-05', label: 'Abreise' } }],
      listen: [
        {
          id: 'karibik-ocho',
          bereich: 'gemeinsam',
          kategorieId: 'karibik',
          typ: 'checkliste',
          titel: 'Ocho Rios',
          abschnitte: [{ id: 'karibik-ocho-vorher', titel: 'Vorher' }],
          punkte: [{ id: 'karibik-ocho-1', text: 'Bestätigung einholen', abschnittId: 'karibik-ocho-vorher', zustaendig: 'philipp' }, { id: 'karibik-ocho-2', text: 'Wasserschuhe' }, { id: 'karibik-ocho-3', text: 'Anbieter angefragt', erledigt: true }],
        },
      ],
    });
    const d = leseDateiMitKopf(text);
    expect(d.von).toBe('claude');
    const z = zusammenfuehren(zustand(), claudeFassung(zustand(), d.zustand, JETZT, 'philipp')).zustand;
    const l = z.listen[0];
    expect(z.kategorien[0]).toMatchObject({ name: 'Karibik-Kreuzfahrt', erstelltVon: 'philipp', geaendert: JETZT, sortierung: 0 });
    expect(l.punkte.map((p) => [p.text, p.sortierung, p.erstelltVon, p.geaendert])).toEqual([
      ['Bestätigung einholen', 0, 'philipp', JETZT],
      ['Wasserschuhe', 1, 'philipp', JETZT],
      ['Anbieter angefragt', 2, 'philipp', JETZT],
    ]);
    // Haken aus der Datei gilt nur für neue Punkte
    expect(l.punkte[2]).toMatchObject({ erledigt: true, erledigtVon: 'philipp', erledigtAm: JETZT });
    const offen = { ...l, punkte: l.punkte.map((p) => (p.id === 'karibik-ocho-3' ? { ...p, erledigt: false, erledigtVon: undefined } : p)) };
    const z2 = zustand({ listen: [offen] });
    expect(zusammenfuehren(z2, claudeFassung(z2, d.zustand, JETZT, 'philipp')).zustand.listen[0].punkte[2].erledigt).toBe(false);
    expect(l.abschnitte[0]).toMatchObject({ titel: 'Vorher', sortierung: 0 });
  });
});
