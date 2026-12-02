import { useSyncExternalStore } from 'react';
import { LEER, type BereichId, type Kategorie, type Liste, type ListenTyp, type Person, type PinEintrag, type Zustand } from '../core/typen';
import { listenUnter, neueKategorie, neueListe, type Akteur } from '../lib/listen';
import { kategorieAusVorlage, listeAusVorlage } from '../lib/vorlagen';
import type { KategorieVorlage, ListenVorlage } from '../data/vorlagen';
import { grabsteineAufraeumen, zusammenfuehren, type MergeErgebnis } from '../lib/merge';
import { SPERRE_NACH_MS } from '../lib/pin';

// Speicher: ein JSON-Objekt in localStorage (Muster aus Weltreise/Japanisch).
// Alle Apps unter philippwagner94.github.io teilen sich den localStorage → Schlüssel mit Präfix „notizen:“.

export const KEY_DATEN = 'notizen:daten:v1';
export const KEY_EINST = 'notizen:einstellungen:v1';

export interface Einstellungen {
  ich?: Person;
  /** GitHub-Token für das private Daten-Repo (Apps_privat); bleibt nur auf diesem Gerät */
  token?: string;
  tokenAblauf?: string;
  letzterAbgleich?: string;
  /** Frage nach einer PIN für diese Person schon beantwortet („Später“) */
  pinGefragt?: Partial<Record<Person, boolean>>;
}

function lies<T>(key: string, fallback: T): T {
  try {
    const t = localStorage.getItem(key);
    return t ? (JSON.parse(t) as T) : fallback;
  } catch {
    return fallback;
  }
}

let daten: Zustand = { ...LEER, ...lies<Partial<Zustand>>(KEY_DATEN, LEER) };
let einstellungen: Einstellungen = lies(KEY_EINST, {});
const hoerer = new Set<() => void>();
const aenderungsHoerer = new Set<() => void>();

/** Wird bei jeder Änderung durch die Bedienung aufgerufen (nicht beim Übernehmen fremder Stände). */
export function beiLokalerAenderung(h: () => void) {
  aenderungsHoerer.add(h);
  return () => aenderungsHoerer.delete(h);
}
function lokalGeaendert() {
  for (const h of aenderungsHoerer) h();
}
function melde() {
  for (const h of hoerer) h();
}
function abonniere(h: () => void) {
  hoerer.add(h);
  return () => hoerer.delete(h);
}

function speichereDaten(neu: Zustand) {
  daten = neu;
  try {
    localStorage.setItem(KEY_DATEN, JSON.stringify(neu));
  } catch (e) {
    console.error('Speichern fehlgeschlagen', e);
  }
  melde();
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY_DATEN) daten = { ...LEER, ...lies<Partial<Zustand>>(KEY_DATEN, LEER) };
    if (e.key === KEY_EINST) einstellungen = lies(KEY_EINST, {});
    melde();
  });
}

export const useDaten = (): Zustand => useSyncExternalStore(abonniere, () => daten);
export const useEinstellungen = (): Einstellungen => useSyncExternalStore(abonniere, () => einstellungen);
export const holeDaten = () => daten;
export const holeEinstellungen = () => einstellungen;

export function setzeEinstellungen(teil: Partial<Einstellungen>) {
  if (teil.ich && teil.ich !== einstellungen.ich) sperren();
  einstellungen = { ...einstellungen, ...teil };
  localStorage.setItem(KEY_EINST, JSON.stringify(einstellungen));
  melde();
}

export function neueId(): string {
  return crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function akteur(): Akteur {
  return { ich: einstellungen.ich ?? 'philipp', jetzt: new Date().toISOString(), neueId };
}

const stempel = () => ({ geaendert: new Date().toISOString(), geaendertVon: einstellungen.ich ?? ('philipp' as Person) });

// ---------- Kategorien ----------

export function kategorieAnlegen(teil: { bereich: BereichId; name: string; emoji?: string; elternId?: string }): Kategorie {
  const k = neueKategorie(daten, akteur(), teil);
  speichereDaten({ ...daten, kategorien: [...daten.kategorien, k] });
  lokalGeaendert();
  return k;
}

export function kategorienSpeichern(...ks: Kategorie[]) {
  if (!ks.length) return;
  const neu = new Map(ks.map((k) => [k.id, { ...k, ...stempel() }]));
  speichereDaten({ ...daten, kategorien: [...daten.kategorien.filter((k) => !neu.has(k.id)), ...neu.values()] });
  lokalGeaendert();
}

export function kategorieAendern(id: string, teil: Partial<Kategorie>) {
  const k = daten.kategorien.find((x) => x.id === id);
  if (k) kategorienSpeichern({ ...k, ...teil });
}

/** Löscht eine Kategorie mit Unterkategorien und allen Listen darin (als Grabsteine). */
export function kategorieLoeschen(id: string) {
  const s = stempel();
  const kIds = new Set([id, ...daten.kategorien.filter((k) => k.elternId === id).map((k) => k.id)]);
  const lIds = new Set(listenUnter(daten, id).map((l) => l.id));
  speichereDaten({
    ...daten,
    kategorien: daten.kategorien.map((k) => (kIds.has(k.id) ? { ...k, geloescht: true as const, ...s } : k)),
    listen: daten.listen.map((l) => (lIds.has(l.id) ? { ...l, geloescht: true as const, ...s } : l)),
  });
  lokalGeaendert();
}

// ---------- Listen ----------

export function listeAnlegen(teil: { bereich: BereichId; titel: string; typ: ListenTyp; kategorieId?: string; emoji?: string }): Liste {
  const l = neueListe(daten, akteur(), teil);
  speichereDaten({ ...daten, listen: [...daten.listen, l] });
  lokalGeaendert();
  return l;
}

/** Speichert fertige Listen (z. B. aus einer reinen Funktion in lib/listen.ts). */
export function listenSpeichern(...ls: Liste[]) {
  if (!ls.length) return;
  const neu = new Map(ls.map((l) => [l.id, l]));
  speichereDaten({ ...daten, listen: [...daten.listen.filter((l) => !neu.has(l.id)), ...neu.values()] });
  lokalGeaendert();
}

/** Ändert eine Liste über eine reine Funktion, z. B. `listeAendern(id, (l, a) => abhaken(l, a, pid, true))`. */
export function listeAendern(id: string, f: (l: Liste, a: Akteur) => Liste) {
  const l = daten.listen.find((x) => x.id === id);
  if (!l) return;
  const neu = f(l, akteur());
  if (neu !== l) listenSpeichern(neu);
}

/** Kopfdaten ändern (Titel, Anheften, Archiv, Verschieben). */
export function listeSetzen(id: string, teil: Partial<Liste>) {
  listeAendern(id, (l) => ({ ...l, ...teil, ...stempel() }));
}

export function listeLoeschen(id: string) {
  listeSetzen(id, { geloescht: true });
}

export function listeAusVorlageAnlegen(v: ListenVorlage, ziel: { bereich: BereichId; kategorieId?: string; titel?: string; emoji?: string }): Liste {
  const l = listeAusVorlage(daten, akteur(), v, ziel);
  listenSpeichern(l);
  return l;
}

/** Legt Kategorie, Unterkategorien und Listen aus einer Vorlage an; liefert die ID der Hauptkategorie. */
export function kategorieAusVorlageAnlegen(v: KategorieVorlage, ziel: { bereich: BereichId; name?: string; emoji?: string; elternId?: string }): string {
  const e = kategorieAusVorlage(daten, akteur(), v, ziel);
  speichereDaten({ ...daten, kategorien: [...daten.kategorien, ...e.kategorien], listen: [...daten.listen, ...e.listen] });
  lokalGeaendert();
  return e.kategorien[0].id;
}

// ---------- PIN ----------

export function pinSpeichern(p: Person, e: PinEintrag) {
  speichereDaten({ ...daten, pins: { ...daten.pins, [p]: e } });
  lokalGeaendert();
}

// Entsperrt bleibt nur im Speicher (nach Neustart der App wieder gesperrt).
let entsperrt: Partial<Record<Person, boolean>> = {};
let verstecktSeit: number | undefined;

export function sperren() {
  entsperrt = {};
  melde();
}
export function entsperren(p: Person) {
  entsperrt = { ...entsperrt, [p]: true };
  melde();
}
export const useEntsperrt = () => useSyncExternalStore(abonniere, () => entsperrt);

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') verstecktSeit = Date.now();
    else if (verstecktSeit && Date.now() - verstecktSeit > SPERRE_NACH_MS) sperren();
  });
}

// ---------- Abgleich und Dateien ----------

/** Führt einen fremden Stand (Datei oder GitHub) mit dem lokalen zusammen. */
export function uebernehmen(fremd: Zustand, quelle: 'datei' | 'github' = 'datei'): MergeErgebnis {
  const e = zusammenfuehren(daten, fremd);
  speichereDaten(grabsteineAufraeumen(e.zustand, new Date()));
  if (quelle === 'datei' && e.neu + e.geaendert + e.geloescht > 0) lokalGeaendert();
  return e;
}

export function vorschau(fremd: Zustand): MergeErgebnis {
  return zusammenfuehren(daten, fremd);
}

/** Fordert dauerhaften Speicher an (Safari/Chrome löschen sonst evtl. bei Platzmangel). */
export async function persistenterSpeicher(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
