import { describe, expect, it } from 'vitest';
import type { Kategorie } from '../core/typen';
import { kategorieZumWunsch, offeneZurReise, ortFuerAusflug, weltreiseLink, zielFuer } from './verknuepfung';
import { liste, punkt, zustand } from './test-hilfe';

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

const z = zustand({
  kategorien: [
    kat('karibik', { verknuepfung: { app: 'weltreise', reiseId: 'karibik27' } }),
    kat('ausfluege', { name: 'Ausflüge', elternId: 'karibik' }),
    kat('island', { verknuepfung: { app: 'weltreise', wunschId: 'w1' } }),
    kat('alt', { geloescht: true, verknuepfung: { app: 'weltreise', reiseId: 'weg' } }),
  ],
  listen: [
    liste('ocho', { verknuepfung: { app: 'weltreise', reiseId: 'karibik27', tagId: 'karibik27-0208' }, punkte: [punkt('a'), punkt('b', { erledigt: true }), punkt('c', { geloescht: true })] }),
    liste('pack', { verknuepfung: { app: 'weltreise', reiseId: 'karibik27', tagId: 'packliste' } }),
  ],
});

describe('Verknüpfung mit Weltreise', () => {
  it('findet Liste, Kategorie oder meldet „fehlt“', () => {
    expect(zielFuer(z, 'karibik27', 'karibik27-0208')).toEqual({ art: 'liste', id: 'ocho' });
    expect(zielFuer(z, 'karibik27', 'packliste')).toEqual({ art: 'liste', id: 'pack' });
    expect(zielFuer(z, 'karibik27')).toEqual({ art: 'kategorie', id: 'karibik' });
    expect(zielFuer(z, 'karibik27', 'karibik27-0210')).toMatchObject({ art: 'fehlt', kategorie: { id: 'karibik' } });
    expect(zielFuer(z, 'weg')).toEqual({ art: 'fehlt' });
    expect(kategorieZumWunsch(z, 'w1')?.id).toBe('island');
  });

  it('neue Ausflüge landen in „Ausflüge“, sonst in der Reise', () => {
    expect(ortFuerAusflug(z, z.kategorien[0])).toBe('ausfluege');
    expect(ortFuerAusflug(z, z.kategorien[2])).toBe('island');
  });

  it('Links zurück nach Weltreise', () => {
    expect(weltreiseLink({ app: 'weltreise', reiseId: 'karibik27', tagId: 'karibik27-0208' })).toBe('/Weltreise/#/reise/karibik27/tag/karibik27-0208');
    expect(weltreiseLink({ app: 'weltreise', reiseId: 'karibik27', tagId: 'packliste' })).toBe('/Weltreise/#/reise/karibik27');
    expect(weltreiseLink({ app: 'weltreise', wunschId: 'w1' })).toBeUndefined();
  });

  it('offene Punkte je Tag', () => {
    expect(offeneZurReise(z, 'karibik27')).toEqual([
      { tagId: 'karibik27-0208', offen: 1 },
      { tagId: 'packliste', offen: 0 },
    ]);
  });
});
