import type { Liste, Person, Punkt, Zustand } from '../core/typen';
import type { Akteur } from './listen';

export function akteur(ich: Person = 'philipp', jetzt = '2026-12-02T08:00:00.000Z'): Akteur {
  let n = 0;
  return { ich, jetzt, neueId: () => `${ich[0]}${++n}` };
}

export function punkt(id: string, extra: Partial<Punkt> = {}): Punkt {
  return {
    id,
    text: id,
    sortierung: 0,
    erstellt: '2026-12-01T08:00:00.000Z',
    erstelltVon: 'philipp',
    geaendert: '2026-12-01T08:00:00.000Z',
    geaendertVon: 'philipp',
    ...extra,
  };
}

export function liste(id: string, extra: Partial<Liste> = {}): Liste {
  return {
    id,
    bereich: 'gemeinsam',
    typ: 'checkliste',
    titel: id,
    sortierung: 0,
    erstellt: '2026-12-01T08:00:00.000Z',
    erstelltVon: 'philipp',
    geaendert: '2026-12-01T08:00:00.000Z',
    geaendertVon: 'philipp',
    abschnitte: [],
    punkte: [],
    ...extra,
  };
}

export const zustand = (teil: Partial<Zustand> = {}): Zustand => ({ kategorien: [], listen: [], pins: {}, ...teil });
