import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EmojiWahl } from '../../components/Eintraege';
import { PrivatSchutz } from '../../components/Privat';
import { weltreiseLink } from '../../lib/verknuepfung';
import { Einkauf } from './Einkauf';
import { Vergleich } from './Vergleich';
import { vorschlaegeFuer, vorschlaegeUebernehmen, type Vorschlag } from '../../lib/vorlagen';
import { bestaetige, Button, Card, Check, ChipAuswahl, Empty, NumberField, Page, SelectField, Sheet, TextArea, TextField, useToast } from '../../components/ui';
import { dateiName, dateiTeilen } from '../../components/teilen';
import { abstandText, faelligAm, heuteIso, ics, plusTage, stichtagFuer, termineFuer } from '../../lib/faellig';
import { datumKurz } from '../../lib/datum';
import { BEREICH_NAME, FARBE, NAME, TYP_INFO, type Abschnitt, type BereichId, type Liste, type Person, type Punkt, type Zustaendig as ZustaendigTyp, PERSONEN } from '../../core/typen';
import {
  abhaken,
  abschnittEntfernen,
  abschnittHinzufuegen,
  abschnittUmbenennen,
  abschnittVerschieben,
  fortschritt,
  kategorienIn,
  listenIn,
  nachAbschnitten,
  pfad,
  punktAendern,
  punktHinzufuegen,
  punktLoeschen,
  punktVerschieben,
  tauscheSortierung,
  meinTeilErledigt,
  wiederverwenden,
  zuweisungLesen,
} from '../../lib/listen';
import { akteur, listeAendern, listeLoeschen, listenSpeichern, listeSetzen, useDaten, useEinstellungen } from '../../store/store';

/** Kleine Marke „👤 Franzi“ in der Farbe der Person */
export function Zustaendig({ wer }: { wer: ZustaendigTyp }) {
  const person = wer !== 'beide' && wer !== 'jeder';
  return (
    <span className="zustaendig" style={person ? { color: FARBE[wer], borderColor: FARBE[wer] } : undefined}>
      {wer === 'jeder' ? '👥 Jeder für sich' : `👤 ${wer === 'beide' ? 'Beide' : NAME[wer]}`}
    </span>
  );
}

/** „📅 14.07.2027“, rot wenn überfällig */
function FaelligMarke({ p, stichtag }: { p: Punkt; stichtag?: string }) {
  const d = faelligAm(p, stichtag);
  if (!d || p.erledigt) return null;
  const heute = heuteIso();
  return <span className={`small faellig ${d < heute ? 'ueber' : d <= plusTage(heute, 7) ? 'bald' : ''}`}>📅 {datumKurz(d)}</span>;
}

/** Stand pro Person bei „jeder“: „✓ Philipp · ○ Franzi“ */
function JederStand({ p }: { p: Punkt }) {
  return (
    <span className="small jeder-stand">
      {PERSONEN.map((x) => (
        <span key={x} style={{ color: FARBE[x] }}>
          {p.erledigtJe?.[x]?.wert ? '✓' : '○'} {NAME[x]}
        </span>
      ))}
    </span>
  );
}

/** Eingabezeile für neue Punkte. Nach dem Hinzufügen bleibt die Tastatur offen. */
function NeuerPunkt({ onAdd, platzhalter = 'Neuer Punkt' }: { onAdd: (t: string) => void; platzhalter?: string }) {
  const [t, setT] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  return (
    <form
      className="haken haken-neu"
      onSubmit={(e) => {
        e.preventDefault();
        if (!t.trim()) return;
        onAdd(t);
        setT('');
        ref.current?.focus();
      }}
    >
      <span className="plus">＋</span>
      <input ref={ref} value={t} placeholder={platzhalter} enterKeyHint="done" onChange={(e) => setT(e.target.value)} />
      {t.trim() ? (
        <button type="submit" className="btn small">
          Hinzufügen
        </button>
      ) : null}
    </form>
  );
}

function PunktZeile({ l, p, onBearbeiten, stichtag }: { l: Liste; p: Punkt; onBearbeiten: () => void; stichtag?: string }) {
  const { ich } = useEinstellungen();
  const jeder = p.zustaendig === 'jeder';
  const meins = ich ? meinTeilErledigt(p, ich) : !!p.erledigt;
  return (
    <div className={`haken ${p.erledigt ? 'erledigt' : ''}`} style={{ borderLeftColor: FARBE[p.erstelltVon] }}>
      <label className="haken-label">
        <input
          type="checkbox"
          checked={jeder ? meins : !!p.erledigt}
          style={{ accentColor: jeder && ich ? FARBE[ich] : p.erledigtVon ? FARBE[p.erledigtVon] : undefined }}
          aria-label={jeder ? 'Mein Teil erledigt' : 'Erledigt'}
          onChange={(e) => listeAendern(l.id, (x, a) => abhaken(x, a, p.id, e.target.checked))}
        />
        <span>
          <span className="punkt-text">{p.text}</span>
          {jeder ? <JederStand p={p} /> : null}
          {p.notiz ? <span className="small muted punkt-notiz">{p.notiz}</span> : null}
          {p.zustaendig && !p.erledigt ? <Zustaendig wer={p.zustaendig} /> : null}
          <FaelligMarke p={p} stichtag={stichtag} />
          {p.erledigt && p.erledigtVon && !jeder ? (
            <span className="small punkt-wer" style={{ color: FARBE[p.erledigtVon] }}>
              ✓ {NAME[p.erledigtVon]}
            </span>
          ) : null}
        </span>
      </label>
      <button className="haken-stift" aria-label="Bearbeiten" onClick={onBearbeiten}>
        ✎
      </button>
    </div>
  );
}

function PunktSheet({ l, p, onClose, stichtag }: { l: Liste; p: Punkt; onClose: () => void; stichtag?: string }) {
  const [text, setText] = useState(p.text);
  const [notiz, setNotiz] = useState(p.notiz ?? '');
  const [abschnitt, setAbschnitt] = useState(p.abschnittId ?? '');
  const [wer, setWer] = useState<ZustaendigTyp | ''>(p.zustaendig ?? '');
  const [faelligArt, setFaelligArt] = useState<'' | 'datum' | 'relativ'>(!p.faellig ? '' : typeof p.faellig === 'string' ? 'datum' : 'relativ');
  const [datum, setDatum] = useState(typeof p.faellig === 'string' ? p.faellig : (faelligAm(p, stichtag) ?? ''));
  const [tage, setTage] = useState<number | undefined>(typeof p.faellig === 'object' ? p.faellig.tageVorStichtag : 30);
  const faellig: Punkt['faellig'] = faelligArt === 'datum' && datum ? datum : faelligArt === 'relativ' && tage !== undefined ? { tageVorStichtag: tage } : undefined;
  const speichern = () => {
    listeAendern(l.id, (x, a) =>
      punktAendern(x, a, p.id, { text: text.trim() || p.text, notiz: notiz.trim() || undefined, abschnittId: abschnitt || undefined, zustaendig: wer || undefined, faellig }),
    );
    onClose();
  };
  return (
    <Sheet offen onClose={onClose} titel="Punkt bearbeiten">
      <TextField label="Text" value={text} onChange={setText} />
      <TextArea label="Notiz (optional)" value={notiz} onChange={setNotiz} rows={2} />
      <div className="muted small">Zuständig</div>
      <ChipAuswahl<ZustaendigTyp | ''>
        wert={wer}
        onChange={setWer}
        optionen={[
          { value: '', label: 'niemand' },
          { value: 'philipp', label: NAME.philipp },
          { value: 'franzi', label: NAME.franzi },
          { value: 'beide', label: 'Beide (einer reicht)' },
          { value: 'jeder', label: 'Jeder für sich' },
        ]}
      />
      <div className="muted small">Fällig</div>
      <ChipAuswahl<'' | 'datum' | 'relativ'>
        wert={faelligArt}
        onChange={setFaelligArt}
        optionen={[
          { value: '', label: 'kein Termin' },
          { value: 'datum', label: 'am Datum' },
          ...(stichtag ? [{ value: 'relativ' as const, label: 'vor dem Stichtag' }] : []),
        ]}
      />
      {faelligArt === 'datum' ? <TextField label="Datum" type="date" value={datum} onChange={setDatum} /> : null}
      {faelligArt === 'relativ' && stichtag ? (
        <>
          <NumberField label="Tage vor dem Stichtag (negativ = danach)" value={tage} onChange={setTage} />
          <div className="muted small">{tage !== undefined ? `= ${datumKurz(faelligAm({ faellig: { tageVorStichtag: tage } }, stichtag)!)}, wandert mit, wenn sich der Stichtag ändert` : ''}</div>
        </>
      ) : null}
      {l.abschnitte.length ? (
        <SelectField
          label="Abschnitt"
          value={abschnitt}
          onChange={setAbschnitt}
          options={[{ value: '', label: '– ohne –' }, ...[...l.abschnitte].sort((a, b) => a.sortierung - b.sortierung).map((s) => ({ value: s.id, label: s.titel }))]}
        />
      ) : null}
      <div className="muted small" style={{ marginBottom: 10 }}>
        Angelegt von <b style={{ color: FARBE[p.erstelltVon] }}>{NAME[p.erstelltVon]}</b>
        {p.erledigtVon ? (
          <>
            {' '}
            · erledigt von <b style={{ color: FARBE[p.erledigtVon] }}>{NAME[p.erledigtVon]}</b>
          </>
        ) : null}
      </div>
      <div className="btn-row">
        <Button onClick={speichern}>Speichern</Button>
        <Button kind="secondary" small onClick={() => listeAendern(l.id, (x, a) => punktVerschieben(x, a, p.id, -1))}>
          ▲
        </Button>
        <Button kind="secondary" small onClick={() => listeAendern(l.id, (x, a) => punktVerschieben(x, a, p.id, 1))}>
          ▼
        </Button>
        <Button
          kind="danger"
          small
          onClick={() => {
            listeAendern(l.id, (x, a) => punktLoeschen(x, a, p.id));
            onClose();
          }}
        >
          Löschen
        </Button>
      </div>
    </Sheet>
  );
}

function AbschnittKopf({ l, s, stichtag }: { l: Liste; s: Abschnitt; stichtag?: string }) {
  const [offen, setOffen] = useState(false);
  const [titel, setTitel] = useState(s.titel);
  const [abstand, setAbstand] = useState<number | undefined>(s.tageVorStichtag);
  return (
    <>
      <button className="abschnitt-kopf" onClick={() => setOffen(true)}>
        {s.titel}
        {s.tageVorStichtag !== undefined && stichtag ? <span className="abschnitt-datum"> · bis {datumKurz(plusTage(stichtag, -s.tageVorStichtag))}</span> : null}{' '}
        <span className="stift">✎</span>
      </button>
      <Sheet offen={offen} onClose={() => setOffen(false)} titel="Abschnitt">
        <TextField label="Titel" value={titel} onChange={setTitel} />
        <NumberField label="Fällig: Tage vor dem Stichtag der Kategorie (optional, für neue Punkte)" value={abstand} onChange={setAbstand} />
        {abstand !== undefined ? <div className="muted small">{abstandText(abstand)}{stichtag ? ` = ${datumKurz(plusTage(stichtag, -abstand))}` : ' (Stichtag in der Kategorie eintragen)'}</div> : null}
        <div className="btn-row">
          <Button
            onClick={() => {
              listeAendern(l.id, (x, a) => ({
                ...abschnittUmbenennen(x, a, s.id, titel),
                abschnitte: abschnittUmbenennen(x, a, s.id, titel).abschnitte.map((y) => (y.id === s.id ? { ...y, tageVorStichtag: abstand } : y)),
              }));
              setOffen(false);
            }}
          >
            Speichern
          </Button>
          <Button kind="secondary" small onClick={() => listeAendern(l.id, (x, a) => abschnittVerschieben(x, a, s.id, -1))}>
            ▲
          </Button>
          <Button kind="secondary" small onClick={() => listeAendern(l.id, (x, a) => abschnittVerschieben(x, a, s.id, 1))}>
            ▼
          </Button>
          <Button
            kind="danger"
            small
            onClick={() => {
              if (!bestaetige(`Abschnitt „${s.titel}“ entfernen? Die Punkte bleiben erhalten.`)) return;
              listeAendern(l.id, (x, a) => abschnittEntfernen(x, a, s.id));
              setOffen(false);
            }}
          >
            Entfernen
          </Button>
        </div>
      </Sheet>
    </>
  );
}

/** Punkte aus der Vorlage und aus früheren Listen auswählen (★ = schon früher benutzt). */
function VorschlagSheet({ l, vorschlaege, onClose }: { l: Liste; vorschlaege: Vorschlag[]; onClose: () => void }) {
  const [auswahl, setAuswahl] = useState<string[]>([]);
  const gruppen = new Map<string, Vorschlag[]>();
  for (const v of vorschlaege) gruppen.set(v.abschnitt ?? '', [...(gruppen.get(v.abschnitt ?? '') ?? []), v]);
  return (
    <Sheet offen onClose={onClose} titel="Vorschläge">
      {[...gruppen.entries()].map(([titel, vs]) => (
        <div key={titel}>
          {titel ? <div className="muted small">{titel}</div> : null}
          <div className="chips">
            {vs.map((v) => (
              <button
                key={v.text}
                className={`chip-btn ${auswahl.includes(v.text) ? 'on' : ''}`}
                onClick={() => setAuswahl(auswahl.includes(v.text) ? auswahl.filter((x) => x !== v.text) : [...auswahl, v.text])}
              >
                {v.text}
                {v.anzahl ? ' ★' : ''}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="muted small">★ = in früheren Listen benutzt</div>
      <div className="btn-row">
        <Button
          disabled={!auswahl.length}
          onClick={() => {
            listeAendern(l.id, (x, a) => vorschlaegeUebernehmen(x, a, vorschlaege.filter((v) => auswahl.includes(v.text))));
            onClose();
          }}
        >
          {auswahl.length} hinzufügen
        </Button>
        <Button kind="secondary" onClick={() => setAuswahl(auswahl.length === vorschlaege.length ? [] : vorschlaege.map((v) => v.text))}>
          {auswahl.length === vorschlaege.length ? 'Keine' : 'Alle'}
        </Button>
      </div>
    </Sheet>
  );
}

function Checkliste({ l }: { l: Liste }) {
  const { ich } = useEinstellungen();
  const z = useDaten();
  const [ausblenden, setAusblenden] = useState(false);
  const [filter, setFilter] = useState<'alle' | 'meine'>('alle');
  const nurMeine = filter === 'meine';
  const mitZuweisung = l.punkte.some((p) => !p.geloescht && p.zustaendig);
  const stichtag = stichtagFuer(z, l)?.datum;
  const hinzufuegen = (t: string, abschnittId?: string) => {
    const { text, zustaendig } = zuweisungLesen(t);
    const abstand = l.abschnitte.find((s) => s.id === abschnittId)?.tageVorStichtag;
    listeAendern(l.id, (x, a) =>
      punktHinzufuegen(x, a, text, abschnittId, { ...(zustaendig ? { zustaendig } : {}), ...(abstand !== undefined ? { faellig: { tageVorStichtag: abstand } } : {}) }),
    );
  };
  const [punkt, setPunkt] = useState<Punkt | null>(null);
  const [neuerAbschnitt, setNeuerAbschnitt] = useState<string | null>(null);
  const [vorschlagOffen, setVorschlagOffen] = useState(false);
  const vorschlaege = useMemo(() => (ich ? vorschlaegeFuer(z, l, ich) : []), [z, l, ich]);
  const f = fortschritt(l);
  const gruppen = nachAbschnitten(l);
  return (
    <>
      <div className="listen-kopf">
        <span className="muted small">{f.gesamt ? `${f.erledigt} von ${f.gesamt} erledigt` : 'Noch keine Punkte'}</span>
        {f.erledigt ? <Check label="Erledigte ausblenden" checked={ausblenden} onChange={setAusblenden} /> : null}
      </div>
      {mitZuweisung ? (
        <ChipAuswahl
          wert={filter}
          onChange={setFilter}
          optionen={[
            { value: 'alle', label: 'Alle' },
            { value: 'meine', label: 'Nur mir zugewiesen' },
          ]}
        />
      ) : null}
      {gruppen.map((g, i) => (
        <div key={g.abschnitt?.id ?? `ohne${i}`} className="abschnitt">
          {g.abschnitt ? <AbschnittKopf l={l} s={g.abschnitt} stichtag={stichtag} /> : null}
          <div className="haken-liste">
            {g.punkte
              .filter((p) => (!ausblenden || !p.erledigt) && (!nurMeine || p.zustaendig === ich || p.zustaendig === 'beide' || p.zustaendig === 'jeder'))
              .map((p) => (
                <PunktZeile key={p.id} l={l} p={p} stichtag={stichtag} onBearbeiten={() => setPunkt(p)} />
              ))}
            <NeuerPunkt platzhalter={i === 0 ? 'Neuer Punkt (z. B. „… @franzi“)' : undefined} onAdd={(t) => hinzufuegen(t, g.abschnitt?.id)} />
          </div>
        </div>
      ))}
      {vorschlaege.length ? (
        <Button small kind="secondary" onClick={() => setVorschlagOffen(true)}>
          📋 Vorschläge ({vorschlaege.length})
        </Button>
      ) : null}
      {neuerAbschnitt === null ? (
        <button className="link abschnitt-neu" onClick={() => setNeuerAbschnitt('')}>
          ＋ Abschnitt (z. B. „Vorher“, „Am Tag“)
        </button>
      ) : (
        <form
          className="haken haken-neu"
          onSubmit={(e) => {
            e.preventDefault();
            listeAendern(l.id, (x, a) => abschnittHinzufuegen(x, a, neuerAbschnitt));
            setNeuerAbschnitt(null);
          }}
        >
          <input autoFocus value={neuerAbschnitt} placeholder="Name des Abschnitts" onChange={(e) => setNeuerAbschnitt(e.target.value)} />
          <button type="submit" className="btn small" disabled={!neuerAbschnitt.trim()}>
            Anlegen
          </button>
          <button type="button" className="btn small secondary" onClick={() => setNeuerAbschnitt(null)}>
            ✕
          </button>
        </form>
      )}
      {vorschlagOffen ? <VorschlagSheet l={l} vorschlaege={vorschlaege} onClose={() => setVorschlagOffen(false)} /> : null}
      {punkt ? <PunktSheet l={l} p={l.punkte.find((x) => x.id === punkt.id) ?? punkt} stichtag={stichtag} onClose={() => setPunkt(null)} /> : null}
    </>
  );
}

/** Freitext mit automatischem Speichern (verzögert, Cursor springt nicht). */
function Notiz({ l }: { l: Liste }) {
  const [text, setText] = useState(l.text ?? '');
  const fokus = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const offen = useRef<string | null>(null);
  // Änderungen vom anderen Handy übernehmen, solange hier nicht getippt wird
  useEffect(() => {
    if (!fokus.current && offen.current === null) setText(l.text ?? '');
  }, [l.text]);
  const sichern = () => {
    clearTimeout(timer.current);
    if (offen.current !== null) {
      const t = offen.current;
      offen.current = null;
      listeAendern(l.id, (x, a) => (x.text === t ? x : { ...x, text: t, geaendert: a.jetzt, geaendertVon: a.ich }));
    }
  };
  useEffect(() => sichern, []);
  return (
    <textarea
      className="notiz-text"
      value={text}
      placeholder="Hier schreiben …"
      onFocus={() => (fokus.current = true)}
      onBlur={() => {
        fokus.current = false;
        sichern();
      }}
      onChange={(e) => {
        setText(e.target.value);
        offen.current = e.target.value;
        clearTimeout(timer.current);
        timer.current = setTimeout(sichern, 800);
      }}
    />
  );
}

function ListeBearbeiten({ l, onClose }: { l: Liste; onClose: () => void }) {
  const z = useDaten();
  const { ich } = useEinstellungen();
  const nav = useNavigate();
  const [titel, setTitel] = useState(l.titel);
  const [emoji, setEmoji] = useState(l.emoji);
  const [ort, setOrt] = useState(`${l.bereich}|${l.kategorieId ?? ''}`);
  const bereiche: BereichId[] = ['gemeinsam', ich!];
  const orte = bereiche.flatMap((b) => [
    { value: `${b}|`, label: `${BEREICH_NAME(b)} (ohne Kategorie)` },
    ...kategorienIn(z, b).flatMap((k) => [
      { value: `${b}|${k.id}`, label: `${BEREICH_NAME(b)} › ${k.name}` },
      ...kategorienIn(z, b, k.id).map((u) => ({ value: `${b}|${u.id}`, label: `${BEREICH_NAME(b)} › ${k.name} › ${u.name}` })),
    ]),
  ]);
  const geschwister = listenIn(z, l.bereich, l.kategorieId, !!l.archiviert);
  const termine = termineFuer(z, { liste: l });
  const [toast, zeige] = useToast();
  const zurueck = l.kategorieId ? `/k/${l.kategorieId}` : `/b/${l.bereich}`;
  const speichern = () => {
    const [bereich, kat] = ort.split('|');
    listeSetzen(l.id, { titel: titel.trim() || l.titel, emoji, bereich: bereich as BereichId, kategorieId: kat || undefined });
    onClose();
  };
  return (
    <Sheet offen onClose={onClose} titel={`${TYP_INFO[l.typ].label} bearbeiten`}>
      {toast}
      <TextField label="Titel" value={titel} onChange={setTitel} />
      <EmojiWahl wert={emoji} onChange={setEmoji} />
      <SelectField label="Ort" value={ort} onChange={setOrt} options={orte} />
      <Check label="📌 Auf der Startseite anheften" checked={!!l.angepinnt} onChange={(v) => listeSetzen(l.id, { angepinnt: v || undefined })} />
      <div className="btn-row">
        <Button onClick={speichern}>Speichern</Button>
        <Button kind="secondary" small onClick={() => listenSpeichern(...tauscheSortierung(geschwister, l.id, -1))}>
          ▲ nach oben
        </Button>
        <Button kind="secondary" small onClick={() => listenSpeichern(...tauscheSortierung(geschwister, l.id, 1))}>
          ▼ nach unten
        </Button>
      </div>
      {termine.length ? (
        <Button
          small
          kind="secondary"
          onClick={async () => {
            const t = await dateiTeilen(`${dateiName(l.titel)}.ics`, ics(termine, l.titel), 'text/calendar', l.titel);
            if (t) zeige(t);
          }}
        >
          📅 {termine.length} Termin{termine.length === 1 ? '' : 'e'} in den Kalender
        </Button>
      ) : null}
      <div className="btn-row" style={{ marginTop: 16 }}>
        {l.typ !== 'notiz' ? (
          <Button
            kind="secondary"
            onClick={() => {
              const n = wiederverwenden(l, akteur(), { titel: `${l.titel} (neu)` });
              listenSpeichern(n);
              onClose();
              nav(`/l/${n.id}`);
            }}
          >
            Als neue Liste wiederverwenden
          </Button>
        ) : null}
        <Button
          kind="secondary"
          onClick={() => {
            listeSetzen(l.id, { archiviert: l.archiviert ? undefined : new Date().toISOString(), angepinnt: undefined });
            onClose();
            if (!l.archiviert) nav(zurueck);
          }}
        >
          {l.archiviert ? 'Aus dem Archiv holen' : 'Archivieren'}
        </Button>
        <Button
          kind="danger"
          onClick={() => {
            if (!bestaetige(`„${l.titel}“ löschen?`)) return;
            listeLoeschen(l.id);
            onClose();
            nav(zurueck);
          }}
        >
          Löschen
        </Button>
      </div>
    </Sheet>
  );
}

function Inhalt({ l }: { l: Liste }) {
  const z = useDaten();
  const [bearbeiten, setBearbeiten] = useState(false);
  const kats = pfad(z, l.kategorieId);
  const weg = [BEREICH_NAME(l.bereich), ...kats.map((k) => k.name)].join(' › ');
  return (
    <Page
      title={
        <button className="titel-knopf" onClick={() => setBearbeiten(true)}>
          {l.emoji ?? TYP_INFO[l.typ].emoji} {l.titel} <span className="stift">✎</span>
        </button>
      }
      zurueck={l.kategorieId ? `/k/${l.kategorieId}` : `/b/${l.bereich}`}
    >
      <div className="muted small brotkrumen">
        {weg}
        {weltreiseLink(l.verknuepfung) ? (
          <a className="weltreise-link" href={weltreiseLink(l.verknuepfung)}>
            🌍 In Weltreise öffnen
          </a>
        ) : null}
      </div>
      {l.archiviert ? <Card kind="warn">Archiviert. Zum Weiterbenutzen „✎ › Aus dem Archiv holen“ oder „Als neue Liste wiederverwenden“.</Card> : null}
      {l.typ === 'notiz' ? <Notiz l={l} /> : l.typ === 'einkauf' ? <Einkauf l={l} /> : l.typ === 'vergleich' ? <Vergleich l={l} /> : <Checkliste l={l} />}
      {bearbeiten ? <ListeBearbeiten l={l} onClose={() => setBearbeiten(false)} /> : null}
    </Page>
  );
}

export default function ListePage() {
  const { id } = useParams();
  const z = useDaten();
  const l = z.listen.find((x) => x.id === id && !x.geloescht);
  if (!l)
    return (
      <Page title="Nicht gefunden" zurueck="/">
        <Empty>Diese Liste gibt es nicht (mehr).</Empty>
      </Page>
    );
  return (
    <PrivatSchutz bereich={l.bereich}>
      <Inhalt l={l} />
    </PrivatSchutz>
  );
}
