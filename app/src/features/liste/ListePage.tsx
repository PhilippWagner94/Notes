import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EmojiWahl } from '../../components/Eintraege';
import { PrivatSchutz } from '../../components/Privat';
import { weltreiseLink } from '../../lib/verknuepfung';
import { Einkauf } from './Einkauf';
import { vorschlaegeFuer, vorschlaegeUebernehmen, type Vorschlag } from '../../lib/vorlagen';
import { bestaetige, Button, Card, Check, ChipAuswahl, Empty, Page, SelectField, Sheet, TextArea, TextField } from '../../components/ui';
import { BEREICH_NAME, FARBE, NAME, TYP_INFO, type Abschnitt, type BereichId, type Liste, type Person, type Punkt } from '../../core/typen';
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
  wiederverwenden,
  zuweisungLesen,
} from '../../lib/listen';
import { akteur, listeAendern, listeLoeschen, listenSpeichern, listeSetzen, useDaten, useEinstellungen } from '../../store/store';

/** Kleine Marke „👤 Franzi“ in der Farbe der Person */
export function Zustaendig({ wer }: { wer: Person | 'beide' }) {
  return (
    <span className="zustaendig" style={wer === 'beide' ? undefined : { color: FARBE[wer], borderColor: FARBE[wer] }}>
      👤 {wer === 'beide' ? 'Beide' : NAME[wer]}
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

function PunktZeile({ l, p, onBearbeiten }: { l: Liste; p: Punkt; onBearbeiten: () => void }) {
  return (
    <div className={`haken ${p.erledigt ? 'erledigt' : ''}`} style={{ borderLeftColor: FARBE[p.erstelltVon] }}>
      <label className="haken-label">
        <input
          type="checkbox"
          checked={!!p.erledigt}
          style={{ accentColor: p.erledigtVon ? FARBE[p.erledigtVon] : undefined }}
          onChange={(e) => listeAendern(l.id, (x, a) => abhaken(x, a, p.id, e.target.checked))}
        />
        <span>
          <span className="punkt-text">{p.text}</span>
          {p.notiz ? <span className="small muted punkt-notiz">{p.notiz}</span> : null}
          {p.zustaendig && !p.erledigt ? <Zustaendig wer={p.zustaendig} /> : null}
          {p.erledigt && p.erledigtVon ? (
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

function PunktSheet({ l, p, onClose }: { l: Liste; p: Punkt; onClose: () => void }) {
  const [text, setText] = useState(p.text);
  const [notiz, setNotiz] = useState(p.notiz ?? '');
  const [abschnitt, setAbschnitt] = useState(p.abschnittId ?? '');
  const [wer, setWer] = useState<Person | 'beide' | ''>(p.zustaendig ?? '');
  const speichern = () => {
    listeAendern(l.id, (x, a) =>
      punktAendern(x, a, p.id, { text: text.trim() || p.text, notiz: notiz.trim() || undefined, abschnittId: abschnitt || undefined, zustaendig: wer || undefined }),
    );
    onClose();
  };
  return (
    <Sheet offen onClose={onClose} titel="Punkt bearbeiten">
      <TextField label="Text" value={text} onChange={setText} />
      <TextArea label="Notiz (optional)" value={notiz} onChange={setNotiz} rows={2} />
      <div className="muted small">Zuständig</div>
      <ChipAuswahl<Person | 'beide' | ''>
        wert={wer}
        onChange={setWer}
        optionen={[{ value: '', label: 'niemand' }, { value: 'philipp', label: NAME.philipp }, { value: 'franzi', label: NAME.franzi }, { value: 'beide', label: 'Beide' }]}
      />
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

function AbschnittKopf({ l, s }: { l: Liste; s: Abschnitt }) {
  const [offen, setOffen] = useState(false);
  const [titel, setTitel] = useState(s.titel);
  return (
    <>
      <button className="abschnitt-kopf" onClick={() => setOffen(true)}>
        {s.titel} <span className="stift">✎</span>
      </button>
      <Sheet offen={offen} onClose={() => setOffen(false)} titel="Abschnitt">
        <TextField label="Titel" value={titel} onChange={setTitel} />
        <div className="btn-row">
          <Button
            onClick={() => {
              listeAendern(l.id, (x, a) => abschnittUmbenennen(x, a, s.id, titel));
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
  const [ausblenden, setAusblenden] = useState(false);
  const [filter, setFilter] = useState<'alle' | 'meine'>('alle');
  const nurMeine = filter === 'meine';
  const mitZuweisung = l.punkte.some((p) => !p.geloescht && p.zustaendig);
  const hinzufuegen = (t: string, abschnittId?: string) => {
    const { text, zustaendig } = zuweisungLesen(t);
    listeAendern(l.id, (x, a) => punktHinzufuegen(x, a, text, abschnittId, zustaendig ? { zustaendig } : {}));
  };
  const [punkt, setPunkt] = useState<Punkt | null>(null);
  const [neuerAbschnitt, setNeuerAbschnitt] = useState<string | null>(null);
  const [vorschlagOffen, setVorschlagOffen] = useState(false);
  const z = useDaten();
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
          {g.abschnitt ? <AbschnittKopf l={l} s={g.abschnitt} /> : null}
          <div className="haken-liste">
            {g.punkte
              .filter((p) => (!ausblenden || !p.erledigt) && (!nurMeine || p.zustaendig === ich || p.zustaendig === 'beide'))
              .map((p) => (
                <PunktZeile key={p.id} l={l} p={p} onBearbeiten={() => setPunkt(p)} />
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
      {punkt ? <PunktSheet l={l} p={l.punkte.find((x) => x.id === punkt.id) ?? punkt} onClose={() => setPunkt(null)} /> : null}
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
      listeAendern(l.id, (x) => (x.text === t ? x : { ...x, text: t }));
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
  const zurueck = l.kategorieId ? `/k/${l.kategorieId}` : `/b/${l.bereich}`;
  const speichern = () => {
    const [bereich, kat] = ort.split('|');
    listeSetzen(l.id, { titel: titel.trim() || l.titel, emoji, bereich: bereich as BereichId, kategorieId: kat || undefined });
    onClose();
  };
  return (
    <Sheet offen onClose={onClose} titel={`${TYP_INFO[l.typ].label} bearbeiten`}>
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
      {l.typ === 'notiz' ? <Notiz l={l} /> : l.typ === 'einkauf' ? <Einkauf l={l} /> : <Checkliste l={l} />}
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
