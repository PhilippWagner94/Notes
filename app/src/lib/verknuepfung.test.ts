import { describe, expect, it } from 'vitest';
import type { Kategorie } from '../core/typen';
import { aehnlicheKategorie, datumImTitel, kategorieZumWunsch, offeneZurReise, ortFuerAusflug, passendeListe, weltreiseLink, zielFuer } from './verknuepfung';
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

describe('Vorschläge ohne Verknüpfung (z. B. alte Importfassung)', () => {
  const ohne = zustand({
    kategorien: [kat('karibik', { name: 'Karibik-Kreuzfahrt' }), kat('ausfluege', { name: 'Ausflüge', elternId: 'karibik' }), kat('haus', { name: 'Hausbesichtigung' })],
    listen: [
      liste('cozumel', { titel: 'Mi 10.02. Cozumel – Chichén Itzá', kategorieId: 'ausfluege' }),
      liste('ocho', { titel: 'Mo 08.02. Ocho Rios', kategorieId: 'ausfluege' }),
      liste('pack', { titel: 'Packliste', kategorieId: 'karibik' }),
      liste('fremd', { titel: 'Mi 10.02. Termin', kategorieId: 'haus' }),
    ],
  });

  it('erkennt die Kategorie am Namen', () => {
    expect(aehnlicheKategorie(ohne, 'Karibik-Kreuzfahrt AIDAdiva')?.id).toBe('karibik');
    expect(aehnlicheKategorie(ohne, 'Japan 2027')).toBeUndefined();
  });

  it('erkennt die Liste am Datum, sonst an Wörtern, nur innerhalb der Reise', () => {
    const k = ohne.kategorien[0];
    expect(passendeListe(ohne, k, 'Mi 10.02. Cozumel')?.id).toBe('cozumel');
    expect(passendeListe(ohne, k, '8.2. Jamaika')?.id).toBe('ocho');
    expect(passendeListe(ohne, k, 'Packliste')?.id).toBe('pack');
    expect(passendeListe(ohne, k, 'Do 11.02. Belize')).toBeUndefined();
    expect(datumImTitel('So 14.02. Montego Bay')).toBe('14.02');
  });
});
