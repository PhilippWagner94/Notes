import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EmojiWahl } from '../../components/Eintraege';
import { PrivatSchutz } from '../../components/Pin';
import { bestaetige, Button, Card, Check, Empty, Page, SelectField, Sheet, TextArea, TextField } from '../../components/ui';
import { BEREICH_NAME, FARBE, NAME, TYP_INFO, type Abschnitt, type BereichId, type Liste, type Punkt } from '../../core/typen';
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
} from '../../lib/listen';
import { akteur, listeAendern, listeLoeschen, listenSpeichern, listeSetzen, useDaten, useEinstellungen } from '../../store/store';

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
  const speichern = () => {
    listeAendern(l.id, (x, a) => punktAendern(x, a, p.id, { text: text.trim() || p.text, notiz: notiz.trim() || undefined, abschnittId: abschnitt || undefined }));
    onClose();
  };
  return (
    <Sheet offen onClose={onClose} titel="Punkt bearbeiten">
      <TextField label="Text" value={text} onChange={setText} />
      <TextArea label="Notiz (optional)" value={notiz} onChange={setNotiz} rows={2} />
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

function Checkliste({ l }: { l: Liste }) {
  const [ausblenden, setAusblenden] = useState(false);
  const [punkt, setPunkt] = useState<Punkt | null>(null);
  const [neuerAbschnitt, setNeuerAbschnitt] = useState<string | null>(null);
  const f = fortschritt(l);
  const gruppen = nachAbschnitten(l);
  return (
    <>
      <div className="listen-kopf">
        <span className="muted small">{f.gesamt ? `${f.erledigt} von ${f.gesamt} erledigt` : 'Noch keine Punkte'}</span>
        {f.erledigt ? <Check label="Erledigte ausblenden" checked={ausblenden} onChange={setAusblenden} /> : null}
      </div>
      {gruppen.map((g, i) => (
        <div key={g.abschnitt?.id ?? `ohne${i}`} className="abschnitt">
          {g.abschnitt ? <AbschnittKopf l={l} s={g.abschnitt} /> : null}
          <div className="haken-liste">
            {g.punkte
              .filter((p) => !ausblenden || !p.erledigt)
              .map((p) => (
                <PunktZeile key={p.id} l={l} p={p} onBearbeiten={() => setPunkt(p)} />
              ))}
            <NeuerPunkt onAdd={(t) => listeAendern(l.id, (x, a) => punktHinzufuegen(x, a, t, g.abschnitt?.id))} />
          </div>
        </div>
      ))}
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
      <div className="muted small brotkrumen">{weg}</div>
      {l.archiviert ? <Card kind="warn">Archiviert. Zum Weiterbenutzen „✎ › Aus dem Archiv holen“ oder „Als neue Liste wiederverwenden“.</Card> : null}
      {l.typ === 'notiz' ? <Notiz l={l} /> : <Checkliste l={l} />}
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
