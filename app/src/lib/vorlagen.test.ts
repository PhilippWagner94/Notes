import { describe, expect, it } from 'vitest';
import { KATEGORIE_VORLAGEN, LISTEN_VORLAGEN, listenVorlage } from '../data/vorlagen';
import { abhaken, nachAbschnitten, punktHinzufuegen, punktLoeschen } from './listen';
import { kategorieAusVorlage, listeAusVorlage, vorschlaegeFuer, vorschlaegeUebernehmen } from './vorlagen';
import { akteur, liste, zustand } from './test-hilfe';

describe('Vorlagen-Daten', () => {
  it('eindeutige IDs, Kategorie-Vorlagen verweisen auf vorhandene Listen', () => {
    expect(new Set(LISTEN_VORLAGEN.map((v) => v.id)).size).toBe(LISTEN_VORLAGEN.length);
    for (const k of KATEGORIE_VORLAGEN) for (const id of [...k.listen, ...(k.unterkategorien ?? []).flatMap((u) => u.listen)]) expect(listenVorlage(id), id).toBeDefined();
  });
});

describe('aus Vorlage anlegen', () => {
  it('Liste mit Abschnitten und offenen Punkten', () => {
    const l = listeAusVorlage(zustand(), akteur(), listenVorlage('ausflug')!, { bereich: 'gemeinsam', kategorieId: 'k', titel: 'Ocho Rios' });
    expect(l).toMatchObject({ titel: 'Ocho Rios', vorlage: 'ausflug', kategorieId: 'k', typ: 'checkliste' });
    expect(nachAbschnitten(l).map((g) => g.abschnitt?.titel)).toEqual(['Vorher', 'Am Tag']);
    expect(l.punkte.every((p) => !p.erledigt)).toBe(true);
  });

  it('Kategorie Kreuzfahrt mit Listen und Unterkategorie Ausflüge', () => {
    const e = kategorieAusVorlage(zustand(), akteur(), KATEGORIE_VORLAGEN.find((k) => k.id === 'kreuzfahrt')!, { bereich: 'gemeinsam', name: 'Karibik' });
    expect(e.kategorien.map((k) => k.name)).toEqual(['Karibik', 'Ausflüge']);
    expect(e.kategorien[1].elternId).toBe(e.kategorien[0].id);
    expect(e.listen.map((l) => l.titel)).toEqual(['Vorbereitung', 'Packliste', 'Kreuzfahrt']);
    expect(new Set(e.listen.map((l) => l.sortierung)).size).toBe(3);
    // in einer Unterkategorie gibt es keine weitere Ebene
    const u = kategorieAusVorlage(zustand(), akteur(), KATEGORIE_VORLAGEN[0], { bereich: 'gemeinsam', elternId: 'x' });
    expect(u.kategorien).toHaveLength(1);
  });
});

describe('Vorschläge', () => {
  it('aus früheren Listen derselben Vorlage, häufige zuerst, ohne Vorhandenes', () => {
    const a = akteur('franzi');
    const v = listenVorlage('packliste')!;
    let alt = listeAusVorlage(zustand(), a, v, { bereich: 'gemeinsam', titel: 'Island' });
    alt = punktHinzufuegen(alt, a, 'Wanderschuhe', alt.abschnitte[0].id);
    let neu = listeAusVorlage(zustand(), a, v, { bereich: 'gemeinsam', titel: 'Karibik' });
    neu = punktLoeschen(neu, a, neu.punkte.find((p) => p.text === 'Powerbank')!.id);
    neu = { ...neu, abschnitte: neu.abschnitte.filter((s) => s.titel !== 'Technik') };
    const privat = liste('privat', { bereich: 'philipp', vorlage: 'packliste', punkte: [] });
    const z = zustand({ listen: [alt, neu, privat] });
    const vs = vorschlaegeFuer(z, neu, 'franzi');
    expect(vs.find((x) => x.text === 'Wanderschuhe')).toMatchObject({ anzahl: 1, abschnitt: 'Kleidung', ausVorlage: false });
    expect(vs.find((x) => x.text === 'Powerbank')).toMatchObject({ ausVorlage: true, abschnitt: 'Technik' });
    expect(vs.find((x) => x.text === 'Deo')).toBeUndefined();
    // Übernehmen legt den fehlenden Abschnitt wieder an
    const r = vorschlaegeUebernehmen(neu, a, vs.filter((x) => ['Wanderschuhe', 'Powerbank'].includes(x.text)));
    const g = nachAbschnitten(r);
    expect(g.find((x) => x.abschnitt?.titel === 'Kleidung')?.punkte.some((p) => p.text === 'Wanderschuhe')).toBe(true);
    expect(g.find((x) => x.abschnitt?.titel === 'Technik')?.punkte.map((p) => p.text)).toEqual(['Powerbank']);
  });

  it('ohne Vorlage: Listen derselben Kategorie, erledigte zählen mit', () => {
    const a = akteur();
    let x = punktHinzufuegen(liste('x', { kategorieId: 'haus' }), a, 'Keller ansehen');
    x = abhaken(x, a, x.punkte[0].id, true);
    const y = liste('y', { kategorieId: 'haus' });
    expect(vorschlaegeFuer(zustand({ listen: [x, y] }), y, 'philipp').map((v) => v.text)).toEqual(['Keller ansehen']);
    expect(vorschlaegeFuer(zustand({ listen: [x, liste('z')] }), liste('z'), 'philipp')).toEqual([]);
  });
});
