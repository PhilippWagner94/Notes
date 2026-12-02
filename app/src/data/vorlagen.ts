import type { Feld, ListenTyp } from '../core/typen';

// Allgemeine Vorlagen ohne persönliche Daten (docs/KONZEPT.md Abschnitt 5).
// Persönliche Inhalte (Karibik, Hochzeit) kommen als private Importdatei, nie hierher.
// IDs nie ändern: Listen merken sich ihre Vorlage, daraus kommen die Vorschläge.

export interface ListenVorlage {
  id: string;
  titel: string;
  emoji: string;
  typ: ListenTyp;
  beschreibung: string;
  /** Punkte ohne Abschnitt */
  punkte?: string[];
  /** `tageVorStichtag`: Punkte in diesem Abschnitt sind so viele Tage vor dem Stichtag der Kategorie fällig */
  abschnitte?: { titel: string; punkte: string[]; tageVorStichtag?: number }[];
  /** Vergleich: Felder */
  felder?: Omit<Feld, 'id'>[];
}

export interface KategorieVorlage {
  id: string;
  name: string;
  emoji: string;
  beschreibung: string;
  listen: string[];
  unterkategorien?: { name: string; emoji: string; listen: string[] }[];
}

export const LISTEN_VORLAGEN: ListenVorlage[] = [
  {
    id: 'einkauf',
    titel: 'Einkaufsliste',
    emoji: '🛒',
    typ: 'einkauf',
    beschreibung: 'sortiert nach euren Gruppen, mit Vorschlägen',
  },
  {
    id: 'todo',
    titel: 'To-do',
    emoji: '✅',
    typ: 'checkliste',
    beschreibung: 'leere Checkliste, Punkte mit @franzi oder @philipp zuweisen',
  },
  {
    id: 'urlaub-vorbereitung',
    titel: 'Vorbereitung',
    emoji: '🗂️',
    typ: 'checkliste',
    beschreibung: 'Dokumente, Geld, Erreichbarkeit, Zuhause',
    abschnitte: [
      {
        titel: 'Dokumente',
        punkte: [
          'Reisepässe/Ausweise gültig?',
          'Einreisebestimmungen und Visum prüfen',
          'Auslandskrankenversicherung prüfen',
          'Buchungsbestätigungen offline speichern',
          'Kopien der Dokumente in die Cloud',
        ],
      },
      { titel: 'Geld', punkte: ['Kreditkarte ohne Auslandsgebühren', 'Bargeld in Landeswährung', 'Bank über Reise informieren'] },
      { titel: 'Unterwegs erreichbar', punkte: ['eSIM oder Roaming klären', 'Offline-Karten laden', 'Notfallnummern speichern'] },
      {
        titel: 'Zuhause',
        punkte: ['Pflanzen gießen organisieren', 'Briefkasten leeren lassen', 'Kühlschrank leeren', 'Müll raus', 'Fenster zu, Heizung runter', 'Geräte aus'],
      },
    ],
  },
  {
    id: 'packliste',
    titel: 'Packliste',
    emoji: '🧳',
    typ: 'checkliste',
    beschreibung: 'Kleidung, Hygiene, Technik, Apotheke',
    abschnitte: [
      { titel: 'Kleidung', punkte: ['Unterwäsche und Socken', 'T-Shirts', 'Hosen/Shorts', 'Pullover/Jacke', 'Schlafsachen', 'Badesachen', 'Schuhe'] },
      { titel: 'Hygiene', punkte: ['Zahnbürste und Zahnpasta', 'Duschgel und Shampoo', 'Deo', 'Sonnencreme', 'Kontaktlinsen/Brille'] },
      { titel: 'Technik', punkte: ['Handy-Ladekabel', 'Powerbank', 'Reiseadapter', 'Kopfhörer'] },
      { titel: 'Apotheke', punkte: ['Schmerzmittel', 'Pflaster', 'Mückenschutz', 'Mittel gegen Durchfall', 'eigene Medikamente'] },
      { titel: 'Handgepäck', punkte: ['Reisepässe', 'Tickets/Bordkarten', 'Geldbeutel', 'Snacks und leere Trinkflasche'] },
    ],
  },
  {
    id: 'kreuzfahrt',
    titel: 'Kreuzfahrt',
    emoji: '🚢',
    typ: 'checkliste',
    beschreibung: 'Ergänzungen für Schiffsreisen',
    abschnitte: [
      {
        titel: 'Vorher',
        punkte: ['Online-Check-in', 'Liegezeiten aller Häfen notieren', 'Tender-Häfen markieren', 'Ausflüge „no port, no pay“ buchen', 'Getränke-/Internetpaket prüfen'],
      },
      {
        titel: 'An Bord',
        punkte: ['Bordkarte bei jedem Landgang', 'Rückkehrzeit mit Puffer planen', 'Notfallnummer des Hafenagenten speichern', 'Mittel gegen Seekrankheit', 'Bargeld in kleinen Scheinen'],
      },
    ],
  },
  {
    id: 'ausflug',
    titel: 'Ausflug',
    emoji: '🗺️',
    typ: 'checkliste',
    beschreibung: 'Vorher und am Tag, für jeden Ausflug eine Liste',
    abschnitte: [
      {
        titel: 'Vorher',
        punkte: ['Buchen', 'Treffpunkt und Uhrzeit schriftlich bestätigen lassen', 'Enthaltene Leistungen klären (Eintritt, Essen)', 'Bezahlung klären (bar, Karte, Anzahlung)', 'Rückkehrzeit mit Puffer festlegen'],
      },
      { titel: 'Am Tag', punkte: ['Bargeld', 'Badesachen und Handtuch', 'Sonnencreme und Kappe', 'Wasser', 'Handy geladen', 'Rückkehrzeit im Blick'] },
    ],
  },
  {
    id: 'staedtetrip',
    titel: 'Städtetrip',
    emoji: '🏙️',
    typ: 'checkliste',
    beschreibung: 'kurz weg übers Wochenende',
    abschnitte: [
      { titel: 'Vorher', punkte: ['Anreise buchen', 'Unterkunft buchen', 'Restaurants reservieren', 'Tickets für Sehenswürdigkeiten'] },
      { titel: 'Einpacken', punkte: ['Bequeme Schuhe', 'Ladekabel und Powerbank', 'Regenjacke', 'Ausweise'] },
    ],
  },
  {
    id: 'umzug',
    titel: 'Umzug',
    emoji: '📦',
    typ: 'checkliste',
    beschreibung: 'nach Zeitabstand sortiert',
    abschnitte: [
      { titel: '2 Monate vorher', punkte: ['Alte Wohnung kündigen', 'Umzugshelfer oder Firma organisieren', 'Urlaub für den Umzugstag nehmen'] },
      { titel: '1 Monat vorher', punkte: ['Kartons besorgen', 'Halteverbot beantragen', 'Strom, Gas, Internet ummelden', 'Nachsendeauftrag'] },
      { titel: '1 Woche vorher', punkte: ['Kisten beschriften', 'Kühlschrank abtauen', 'Werkzeug bereitlegen'] },
      { titel: 'Umzugstag', punkte: ['Zählerstände alt notieren', 'Zählerstände neu notieren', 'Übergabeprotokoll', 'Verpflegung für Helfer'] },
      { titel: 'Danach', punkte: ['Ummelden beim Bürgeramt', 'Adresse ändern (Bank, Versicherung, Arbeit)', 'Kaution zurückfordern'] },
    ],
  },
  {
    id: 'hausbesichtigung',
    titel: 'Hausbesichtigung',
    emoji: '🏠',
    typ: 'checkliste',
    beschreibung: 'Fragen für vorher, vor Ort und danach',
    abschnitte: [
      { titel: 'Vorher', punkte: ['Exposé und Grundriss ansehen', 'Lage, Weg zur Arbeit prüfen', 'Fragen notieren'] },
      {
        titel: 'Vor Ort',
        punkte: ['Feuchtigkeit/Schimmel (Keller, Bad)', 'Fenster und Dämmung', 'Heizung: Art und Alter', 'Dach', 'Elektrik und Sicherungskasten', 'Lärm und Nachbarschaft', 'Parken', 'Internet-Anschluss', 'Handyempfang'],
      },
      { titel: 'Danach', punkte: ['Energieausweis anfordern', 'Nebenkosten erfragen', 'Bauchgefühl notieren (beide)'] },
    ],
  },
  {
    id: 'hochzeit',
    titel: 'Hochzeit',
    emoji: '💍',
    typ: 'checkliste',
    beschreibung: 'Gerüst nach Zeitabstand mit Fälligkeiten ab dem Stichtag der Kategorie, den Inhalt baut ihr selbst',
    abschnitte: [
      { titel: '12 Monate vorher', punkte: [], tageVorStichtag: 365 },
      { titel: '9 Monate vorher', punkte: [], tageVorStichtag: 270 },
      { titel: '6 Monate vorher', punkte: [], tageVorStichtag: 180 },
      { titel: '3 Monate vorher', punkte: [], tageVorStichtag: 90 },
      { titel: '1 Monat vorher', punkte: [], tageVorStichtag: 30 },
      { titel: 'Letzte Woche', punkte: [], tageVorStichtag: 7 },
      { titel: 'Am Tag', punkte: [], tageVorStichtag: 0 },
      { titel: 'Danach', punkte: [], tageVorStichtag: -14 },
    ],
  },
  {
    id: 'haus-vergleich',
    titel: 'Häuser vergleichen',
    emoji: '⚖️',
    typ: 'vergleich',
    beschreibung: 'Objekte mit Preis, Fläche, Zimmern usw. nebeneinander, jeder bewertet',
    felder: [
      { name: 'Ort/Lage', art: 'text' },
      { name: 'Kaufpreis', art: 'euro', besser: 'niedrig' },
      { name: 'Wohnfläche', art: 'zahl', einheit: 'm²', besser: 'hoch' },
      { name: 'Grundstück', art: 'zahl', einheit: 'm²', besser: 'hoch' },
      { name: 'Zimmer', art: 'zahl', besser: 'hoch' },
      { name: 'Baujahr', art: 'zahl', besser: 'hoch' },
      { name: 'Heizung', art: 'text' },
      { name: 'Energieklasse', art: 'text' },
      { name: 'Nebenkosten/Monat', art: 'euro', besser: 'niedrig' },
      { name: 'Garten', art: 'janein', besser: 'hoch' },
      { name: 'Garage/Stellplatz', art: 'janein', besser: 'hoch' },
      { name: 'Weg zur Arbeit', art: 'zahl', einheit: 'min', besser: 'niedrig' },
    ],
  },
  {
    id: 'vergleich',
    titel: 'Vergleich',
    emoji: '⚖️',
    typ: 'vergleich',
    beschreibung: 'leerer Vergleich, Felder selbst anlegen (z. B. Angebote, Locations)',
    felder: [{ name: 'Preis', art: 'euro', besser: 'niedrig' }],
  },
  {
    id: 'geschenkideen',
    titel: 'Geschenkideen',
    emoji: '🎁',
    typ: 'checkliste',
    beschreibung: 'Abschnitte pro Anlass',
    abschnitte: [
      { titel: 'Geburtstag', punkte: [] },
      { titel: 'Weihnachten', punkte: [] },
      { titel: 'Jahrestag', punkte: [] },
      { titel: 'Einfach so', punkte: [] },
    ],
  },
  {
    id: 'anschaffungen',
    titel: 'Anschaffungen',
    emoji: '🛋️',
    typ: 'checkliste',
    beschreibung: 'was wir uns noch holen wollen',
    abschnitte: [
      { titel: 'Bald', punkte: [] },
      { titel: 'Irgendwann', punkte: [] },
    ],
  },
  {
    id: 'unternehmen',
    titel: 'Was wir machen wollen',
    emoji: '❤️',
    typ: 'checkliste',
    beschreibung: 'Ideen für gemeinsame Erlebnisse',
    abschnitte: [
      { titel: 'Ausflüge', punkte: [] },
      { titel: 'Restaurants', punkte: [] },
      { titel: 'Erlebnisse', punkte: [] },
      { titel: 'Filme und Serien', punkte: [] },
    ],
  },
];

export const KATEGORIE_VORLAGEN: KategorieVorlage[] = [
  {
    id: 'reise',
    name: 'Reise',
    emoji: '✈️',
    beschreibung: 'Vorbereitung, Packliste und Unterkategorie „Ausflüge“',
    listen: ['urlaub-vorbereitung', 'packliste'],
    unterkategorien: [{ name: 'Ausflüge', emoji: '🗺️', listen: [] }],
  },
  {
    id: 'kreuzfahrt',
    name: 'Kreuzfahrt',
    emoji: '🚢',
    beschreibung: 'wie Reise, plus Kreuzfahrt-Checkliste',
    listen: ['urlaub-vorbereitung', 'packliste', 'kreuzfahrt'],
    unterkategorien: [{ name: 'Ausflüge', emoji: '🗺️', listen: [] }],
  },
  {
    id: 'haussuche',
    name: 'Haussuche',
    emoji: '🏠',
    beschreibung: 'Vergleich der Häuser; pro Besichtigung kommt eine Checkliste dazu',
    listen: ['haus-vergleich'],
  },
  {
    id: 'umzug',
    name: 'Umzug',
    emoji: '📦',
    beschreibung: 'Umzugs-Checkliste und eine leere To-do-Liste',
    listen: ['umzug', 'todo'],
  },
];

export const listenVorlage = (id?: string) => LISTEN_VORLAGEN.find((v) => v.id === id);
