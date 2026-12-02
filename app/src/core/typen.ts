// Datenmodell, siehe docs/KONZEPT.md Abschnitt 8.

export type Person = 'philipp' | 'franzi';
export const PERSONEN: Person[] = ['philipp', 'franzi'];
export const NAME: Record<Person, string> = { philipp: 'Philipp', franzi: 'Franzi' };
/** Farben wie in der Weltreise-App */
export const FARBE: Record<Person, string> = { philipp: '#2f9e44', franzi: '#1c7ed6' };

export type BereichId = 'gemeinsam' | Person;

/**
 * Zuständig für einen Punkt. „beide“: gemeinsame Aufgabe, ein Haken reicht.
 * „jeder“: jeder muss es für sich erledigen (z. B. Reisepass prüfen), erst mit beiden Haken erledigt.
 */
export type Zustaendig = Person | 'beide' | 'jeder';

/** Haken bzw. Bewertung einer Person mit eigenem Zeitstempel (für das Zusammenführen pro Person). */
export interface ProPerson<T> {
  wert: T;
  am: string;
}

/** Gemeinsame Felder jedes synchronisierten Datensatzes. */
export interface Basis {
  id: string;
  erstellt: string;
  erstelltVon: Person;
  /** ISO-Zeitpunkt der letzten Änderung */
  geaendert: string;
  geaendertVon: Person;
  /** Grabstein: gelöscht, bleibt für den Abgleich erhalten */
  geloescht?: true;
}

export interface Kategorie extends Basis {
  bereich: BereichId;
  name: string;
  emoji?: string;
  /** höchstens eine Ebene: Unterkategorie zeigt auf eine Hauptkategorie */
  elternId?: string;
  sortierung: number;
  /** z. B. Hochzeit oder Abreise; für Countdown und spätere Fälligkeiten */
  stichtag?: { datum: string; label: string };
  /** ISO-Zeitpunkt, wann archiviert */
  archiviert?: string;
  /** Verbindung zur Weltreise-App (Reise oder Wunsch), siehe docs/VERBINDUNG-WELTREISE.md */
  verknuepfung?: Verknuepfung;
}

/**
 * Verbindung zur Weltreise-App. `tagId` ist die ID eines Plantags (z. B. „karibik27-0208“)
 * oder einer der festen Werte „vorbereitung“ und „packliste“.
 */
export interface Verknuepfung {
  app: 'weltreise';
  reiseId?: string;
  tagId?: string;
  wunschId?: string;
}

export type ListenTyp = 'checkliste' | 'einkauf' | 'notiz' | 'vergleich' | 'merkliste' | 'anschaffung' | 'wunschzettel';

export interface Abschnitt {
  id: string;
  titel: string;
  sortierung: number;
  /** Neue Punkte in diesem Abschnitt sind so viele Tage vor dem Stichtag der Kategorie fällig (negativ = danach). */
  tageVorStichtag?: number;
}

/** Feld einer Vergleichsliste (z. B. Kaufpreis). `besser` sagt, welcher Wert in der Tabelle hervorgehoben wird. */
export interface Feld {
  id: string;
  name: string;
  art: 'text' | 'zahl' | 'euro' | 'janein';
  einheit?: string;
  besser?: 'hoch' | 'niedrig';
}

export interface Punkt {
  id: string;
  text: string;
  abschnittId?: string;
  sortierung: number;
  erstellt: string;
  erstelltVon: Person;
  geaendert: string;
  geaendertVon: Person;
  geloescht?: true;
  erledigt?: boolean;
  erledigtVon?: Person;
  erledigtAm?: string;
  notiz?: string;
  /** Einkauf */
  menge?: string;
  gruppe?: string;
  /** fest (ISO-Datum) oder relativ zum Stichtag der Kategorie */
  faellig?: string | { tageVorStichtag: number };
  zustaendig?: Zustaendig;
  /** bei „jeder“: Haken pro Person */
  erledigtJe?: Partial<Record<Person, ProPerson<boolean>>>;
  /** Vergleich: Bewertung 0–3 pro Person */
  bewertung?: Partial<Record<Person, ProPerson<0 | 1 | 2 | 3>>>;
  /** Vergleich: Werte je Feld-ID */
  werte?: Record<string, string | number | boolean>;
  /** Vergleich: verbundene Liste (z. B. Besichtigungs-Checkliste) */
  listeId?: string;
  /** in der App ergänzt (überlebt das Einlesen einer neuen Fassung von Claude) */
  eigen?: boolean;
}

export interface Liste extends Basis {
  bereich: BereichId;
  kategorieId?: string;
  typ: ListenTyp;
  titel: string;
  emoji?: string;
  sortierung: number;
  angepinnt?: boolean;
  archiviert?: string;
  /** Notiz: Freitext */
  text?: string;
  abschnitte: Abschnitt[];
  punkte: Punkt[];
  /** Vergleich: Felder */
  felder?: Feld[];
  /** Herkunft aus einer Vorlage */
  vorlage?: string;
  verknuepfung?: Verknuepfung;
  von?: 'claude';
}

/** Aus 0.1/0.2 (PIN-Sichtschutz), seit 0.2.1 nicht mehr genutzt. Bleibt im Format, damit ältere Stände lesbar bleiben. */
export interface PinEintrag {
  hash: string;
  salt: string;
  gesetzt: string;
  zurueckgesetztVon?: Person;
}

export interface Zustand {
  kategorien: Kategorie[];
  listen: Liste[];
  pins: Partial<Record<Person, PinEintrag>>;
}

export const LEER: Zustand = { kategorien: [], listen: [], pins: {} };

export const TYP_INFO: Record<ListenTyp, { label: string; emoji: string; /** in dieser Version anlegbar */
  phase1: boolean }> = {
  checkliste: { label: 'Checkliste', emoji: '☑️', phase1: true },
  notiz: { label: 'Notiz', emoji: '📝', phase1: true },
  einkauf: { label: 'Einkaufsliste', emoji: '🛒', phase1: true },
  vergleich: { label: 'Vergleich', emoji: '⚖️', phase1: true },
  merkliste: { label: 'Merkliste', emoji: '⭐', phase1: false },
  anschaffung: { label: 'Anschaffung', emoji: '🛋️', phase1: false },
  wunschzettel: { label: 'Wunschzettel', emoji: '🎁', phase1: false },
};

export const BEREICH_NAME = (b: BereichId) => (b === 'gemeinsam' ? 'Gemeinsam' : `${NAME[b]} privat`);
