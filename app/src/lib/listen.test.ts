import { describe, expect, it } from 'vitest';
import type { Kategorie } from '../core/typen';
import {
  abhaken,
  abschnittEntfernen,
  abschnittHinzufuegen,
  abschnittVerschieben,
  angepinnt,
  darfSehen,
  fortschritt,
  kategorienIn,
  listenIn,
  listenUnter,
  nachAbschnitten,
  neueKategorie,
  neueListe,
  pfad,
  punktHinzufuegen,
  punktLoeschen,
  punktVerschieben,
  suche,
  tauscheSortierung,
  versteckt,
  wiederverwenden,
  zugewiesen,
  zuletztGeaendert,
  zuweisungLesen,
} from './listen';
import { akteur, liste, punkt, zustand } from './test-hilfe';

const kat = (id: string, extra: Partial<Kategorie> = {}): Kategorie => ({
  id,
  bereich: 'gemeinsam',
  name: id,
  sortierung: 0,
  erstellt: '2026-12-01T08:00:00.000Z',
  erstelltVon: 'philipp',
  geaendert: '2026-12-01T08:00:00.000Z',
  geaendertVon: 'philipp',
  ...extra,
});

describe('Sichtbarkeit', () => {
  it('privater Bereich nur für die eigene Person', () => {
    expect(darfSehen('gemeinsam', 'franzi')).toBe(true);
    expect(darfSehen('franzi', 'franzi')).toBe(true);
    expect(darfSehen('philipp', 'franzi')).toBe(false);
  });

  it('Suche findet Titel und Punkte, aber nie den fremden privaten Bereich', () => {
    const z = zustand({
      listen: [
        liste('a', { titel: 'Geschenke Franzi', bereich: 'philipp', punkte: [punkt('x', { text: 'Kette' })] }),
        liste('b', { titel: 'Einkauf', punkte: [punkt('y', { text: 'Käse' }), punkt('z', { text: 'Kaese-Reibe' })] }),
        liste('c', { titel: 'Käseplatte', bereich: 'franzi' }),
      ],
    });
    expect(suche(z, 'franzi', 'kette')).toEqual([]);
    expect(suche(z, 'philipp', 'kette').map((t) => t.liste.id)).toEqual(['a']);
    const t = suche(z, 'franzi', 'käse');
    expect(t.map((x) => x.liste.id)).toEqual(['c', 'b']);
    expect(t[1].punkte.map((p) => p.id)).toEqual(['y']);
    expect(suche(z, 'franzi', 'käse', false).map((x) => x.liste.id)).toEqual(['b']);
    expect(suche(z, 'philipp', 'k')).toEqual([]);
  });

  it('angepinnt und zuletzt geändert ohne Archiv, fremdes Privates und archivierte Kategorien', () => {
    const z = zustand({
      kategorien: [kat('weg', { archiviert: '2026-12-01' })],
      listen: [
        liste('a', { angepinnt: true, geaendert: '2026-12-02' }),
        liste('b', { angepinnt: true, bereich: 'franzi' }),
        liste('c', { angepinnt: true, archiviert: '2026-12-01' }),
        liste('d', { angepinnt: true, kategorieId: 'weg' }),
        liste('e', { geaendert: '2026-12-03' }),
      ],
    });
    expect(angepinnt(z, 'philipp').map((l) => l.id)).toEqual(['a']);
    expect(zuletztGeaendert(z, 'philipp').map((l) => l.id)).toEqual(['e', 'a']);
    expect(versteckt(z, z.listen[3])).toBe(true);
  });
});

describe('Kategorien und Listen', () => {
  it('Ebenen, Pfad und Listen inklusive Unterkategorien', () => {
    const z = zustand({
      kategorien: [kat('karibik'), kat('ausfluege', { elternId: 'karibik' }), kat('privat', { bereich: 'philipp' })],
      listen: [liste('ocho', { kategorieId: 'ausfluege' }), liste('pack', { kategorieId: 'karibik' }), liste('lose')],
    });
    expect(kategorienIn(z, 'gemeinsam').map((k) => k.id)).toEqual(['karibik']);
    expect(kategorienIn(z, 'gemeinsam', 'karibik').map((k) => k.id)).toEqual(['ausfluege']);
    expect(listenIn(z, 'gemeinsam').map((l) => l.id)).toEqual(['lose']);
    expect(pfad(z, 'ausfluege').map((k) => k.name)).toEqual(['karibik', 'ausfluege']);
    expect(listenUnter(z, 'karibik').map((l) => l.id).sort()).toEqual(['ocho', 'pack']);
  });

  it('neue Kategorie und Liste kommen ans Ende', () => {
    const z = zustand({ kategorien: [kat('a', { sortierung: 3 })], listen: [liste('l', { sortierung: 5 })] });
    const a = akteur('franzi');
    expect(neueKategorie(z, a, { bereich: 'gemeinsam', name: 'Hochzeit' })).toMatchObject({ sortierung: 4, erstelltVon: 'franzi' });
    expect(neueListe(z, a, { bereich: 'gemeinsam', titel: 'Notiz', typ: 'notiz' })).toMatchObject({ sortierung: 6, text: '', punkte: [] });
  });

  it('Sortierung tauschen klappt auch bei gleichen Werten', () => {
    const g = [kat('a'), kat('b'), kat('c')];
    const t = tauscheSortierung(g, 'c', -1);
    expect(Object.fromEntries(t.map((x) => [x.id, x.sortierung]))).toEqual({ b: 2, c: 1 });
    expect(tauscheSortierung(g, 'a', -1)).toEqual([]);
  });
});

describe('Punkte', () => {
  const a = akteur('franzi', '2026-12-02T09:00:00.000Z');

  it('anlegen, abhaken mit Person, löschen als Grabstein, Fortschritt', () => {
    let l = liste('l');
    l = punktHinzufuegen(l, a, '  Wasserschuhe ');
    l = punktHinzufuegen(l, a, '   ');
    l = punktHinzufuegen(l, a, 'Schnorchel');
    expect(l.punkte.map((p) => p.text)).toEqual(['Wasserschuhe', 'Schnorchel']);
    expect(l.punkte[0]).toMatchObject({ erstelltVon: 'franzi', eigen: true });
    l = abhaken(l, a, l.punkte[0].id, true);
    expect(l.punkte[0]).toMatchObject({ erledigt: true, erledigtVon: 'franzi', erledigtAm: '2026-12-02T09:00:00.000Z' });
    expect(fortschritt(l)).toEqual({ erledigt: 1, gesamt: 2 });
    l = abhaken(l, a, l.punkte[0].id, false);
    expect(l.punkte[0].erledigtVon).toBeUndefined();
    l = punktLoeschen(l, a, l.punkte[1].id);
    expect(fortschritt(l)).toEqual({ erledigt: 0, gesamt: 1 });
    expect(l.punkte).toHaveLength(2);
  });

  it('Abschnitte: gruppieren, verschieben, entfernen ohne Punkte zu verlieren', () => {
    let l = liste('ausflug');
    l = abschnittHinzufuegen(l, a, 'Vorher');
    l = abschnittHinzufuegen(l, a, 'Am Tag');
    const [vorher, amTag] = l.abschnitte;
    l = punktHinzufuegen(l, a, 'Bestätigung', vorher.id);
    l = punktHinzufuegen(l, a, 'Wasserschuhe', amTag.id);
    expect(nachAbschnitten(l).map((g) => [g.abschnitt?.titel, g.punkte.map((p) => p.text)])).toEqual([
      ['Vorher', ['Bestätigung']],
      ['Am Tag', ['Wasserschuhe']],
    ]);
    l = abschnittVerschieben(l, a, amTag.id, -1);
    expect(nachAbschnitten(l).map((g) => g.abschnitt?.titel)).toEqual(['Am Tag', 'Vorher']);
    l = abschnittEntfernen(l, a, vorher.id);
    expect(nachAbschnitten(l).map((g) => [g.abschnitt?.titel, g.punkte.map((p) => p.text)])).toEqual([
      [undefined, ['Bestätigung']],
      ['Am Tag', ['Wasserschuhe']],
    ]);
  });

  it('Punkt verschieben bleibt im eigenen Abschnitt', () => {
    let l = liste('l', { abschnitte: [{ id: 's', titel: 'S', sortierung: 0 }] });
    l = punktHinzufuegen(l, a, 'eins');
    l = punktHinzufuegen(l, a, 'x', 's');
    l = punktHinzufuegen(l, a, 'zwei');
    const zwei = l.punkte[2].id;
    l = punktVerschieben(l, a, zwei, -1);
    expect(nachAbschnitten(l)[0].punkte.map((p) => p.text)).toEqual(['zwei', 'eins']);
    expect(punktVerschieben(l, a, zwei, -1)).toBe(l);
  });

  it('wiederverwenden: neue IDs, Haken weg, Abschnitte und Grabsteine sauber', () => {
    let l = liste('karibik', { archiviert: '2027-02-22', angepinnt: true, abschnitte: [{ id: 'v', titel: 'Vorher', sortierung: 0 }] });
    l = punktHinzufuegen(l, a, 'Pass', 'v');
    l = punktHinzufuegen(l, a, 'weg');
    l = abhaken(l, a, l.punkte[0].id, true);
    l = punktLoeschen(l, a, l.punkte[1].id);
    const n = wiederverwenden(l, akteur('philipp', '2027-05-01T00:00:00.000Z'), { titel: 'Island' });
    expect(n).toMatchObject({ titel: 'Island', erstelltVon: 'philipp', erstellt: '2027-05-01T00:00:00.000Z' });
    expect(n.id).not.toBe(l.id);
    expect(n.archiviert).toBeUndefined();
    expect(n.angepinnt).toBeUndefined();
    expect(n.punkte).toHaveLength(1);
    expect(n.punkte[0].erledigt).toBeUndefined();
    expect(n.punkte[0].abschnittId).toBe(n.abschnitte[0].id);
    expect(n.abschnitte[0].id).not.toBe('v');
  });
});

describe('Zuweisen', () => {
  it('liest @Namen aus der Eingabe', () => {
    expect(zuweisungLesen('Heruntergeladen @franzi')).toEqual({ text: 'Heruntergeladen', zustaendig: 'franzi' });
    expect(zuweisungLesen('@Philipp Tickets buchen')).toEqual({ text: 'Tickets buchen', zustaendig: 'philipp' });
    expect(zuweisungLesen('Ringe abholen @fr')).toEqual({ text: 'Ringe abholen', zustaendig: 'franzi' });
    expect(zuweisungLesen('Location besichtigen @beide')).toEqual({ text: 'Location besichtigen', zustaendig: 'beide' });
    expect(zuweisungLesen('Mail an info@hotel.de schicken')).toEqual({ text: 'Mail an info@hotel.de schicken' });
    expect(zuweisungLesen('Treffen @markus')).toEqual({ text: 'Treffen @markus' });
  });

  it('zugewiesene offene Punkte für die Startseite', () => {
    const a = akteur('philipp');
    let l = liste('test', { titel: 'App testen' });
    l = punktHinzufuegen(l, a, 'Heruntergeladen', undefined, { zustaendig: 'franzi' });
    l = punktHinzufuegen(l, a, 'Ausprobieren', undefined, { zustaendig: 'beide' });
    l = punktHinzufuegen(l, a, 'Fehler melden', undefined, { zustaendig: 'philipp' });
    l = abhaken(l, a, l.punkte[1].id, true);
    const z = zustand({ listen: [l, liste('privat', { bereich: 'philipp', punkte: [punkt('x', { zustaendig: 'franzi' })] })] });
    expect(zugewiesen(z, 'franzi').map((x) => x.punkt.text)).toEqual(['Heruntergeladen']);
    expect(zugewiesen(z, 'philipp').map((x) => x.punkt.text)).toEqual(['Fehler melden']);
  });
});

describe('jeder einzeln', () => {
  it('@jeder lesen, für mich offen bis mein Teil erledigt', () => {
    expect(zuweisungLesen('Reisepass prüfen @jeder')).toEqual({ text: 'Reisepass prüfen', zustaendig: 'jeder' });
    const a = akteur('franzi');
    let l = punktHinzufuegen(liste('l'), a, 'Reisepass prüfen', undefined, { zustaendig: 'jeder' });
    l = abhaken(l, a, l.punkte[0].id, true);
    const z = zustand({ listen: [l] });
    expect(zugewiesen(z, 'franzi')).toEqual([]);
    expect(zugewiesen(z, 'philipp').map((x) => x.punkt.text)).toEqual(['Reisepass prüfen']);
    expect(fortschritt(l)).toEqual({ erledigt: 0, gesamt: 1 });
  });
});
