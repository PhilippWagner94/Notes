import { useMemo, useRef, useState } from 'react';
import { bestaetige, Button, SelectField, Sheet, TextArea, TextField, useToast } from '../../components/ui';
import { FARBE, NAME, type Liste, type Punkt } from '../../core/typen';
import { EINKAUF_GRUPPEN, GRUPPE_EMOJI } from '../../data/einkauf';
import { einkaufAnsicht, erledigteLeeren, gruppeRaten, mengeLesen, offenerPunkt, verlauf, vorschlaege } from '../../lib/einkauf';
import { abhaken, punktAendern, punktHinzufuegen, punktLoeschen } from '../../lib/listen';
import { listeAendern, useDaten } from '../../store/store';

function Zeile({ l, p, onBearbeiten }: { l: Liste; p: Punkt; onBearbeiten: () => void }) {
  return (
    <div className={`haken einkauf-zeile ${p.erledigt ? 'erledigt' : ''}`} style={{ borderLeftColor: FARBE[p.erstelltVon] }}>
      <label className="haken-label">
        <input
          type="checkbox"
          checked={!!p.erledigt}
          style={{ accentColor: p.erledigtVon ? FARBE[p.erledigtVon] : undefined }}
          onChange={(e) => listeAendern(l.id, (x, a) => abhaken(x, a, p.id, e.target.checked))}
        />
        <span>
          <span className="punkt-text">
            {p.menge ? <b className="menge">{p.menge} </b> : null}
            {p.text}
          </span>
          {p.notiz ? <span className="small muted punkt-notiz">{p.notiz}</span> : null}
        </span>
      </label>
      <button className="haken-stift" aria-label="Bearbeiten" onClick={onBearbeiten}>
        ✎
      </button>
    </div>
  );
}

function ArtikelSheet({ l, p, onClose }: { l: Liste; p: Punkt; onClose: () => void }) {
  const [text, setText] = useState(p.text);
  const [menge, setMenge] = useState(p.menge ?? '');
  const [gruppe, setGruppe] = useState<string>(p.gruppe ?? 'Sonstiges');
  const [notiz, setNotiz] = useState(p.notiz ?? '');
  return (
    <Sheet offen onClose={onClose} titel="Artikel">
      <TextField label="Artikel" value={text} onChange={setText} />
      <TextField label="Menge (optional)" value={menge} onChange={setMenge} placeholder="z. B. 2, 500g, 1 Pck." />
      <SelectField label="Gruppe (merkt sich die App für das nächste Mal)" value={gruppe} onChange={setGruppe} options={EINKAUF_GRUPPEN.map((g) => ({ value: g, label: `${GRUPPE_EMOJI[g]} ${g}` }))} />
      <TextArea label="Notiz (optional)" value={notiz} onChange={setNotiz} rows={2} placeholder="z. B. Marke, laktosefrei" />
      <div className="muted small" style={{ marginBottom: 10 }}>
        Auf die Liste gesetzt von <b style={{ color: FARBE[p.erstelltVon] }}>{NAME[p.erstelltVon]}</b>
      </div>
      <div className="btn-row">
        <Button
          onClick={() => {
            listeAendern(l.id, (x, a) => punktAendern(x, a, p.id, { text: text.trim() || p.text, menge: menge.trim() || undefined, gruppe, notiz: notiz.trim() || undefined }));
            onClose();
          }}
        >
          Speichern
        </Button>
        <Button
          kind="danger"
          small
          onClick={() => {
            listeAendern(l.id, (x, a) => punktLoeschen(x, a, p.id));
            onClose();
          }}
        >
          Entfernen
        </Button>
      </div>
    </Sheet>
  );
}

export function Einkauf({ l }: { l: Liste }) {
  const z = useDaten();
  const [eingabe, setEingabe] = useState('');
  const [bearbeiten, setBearbeiten] = useState<string | null>(null);
  const [toast, zeige] = useToast();
  const ref = useRef<HTMLInputElement>(null);
  const v = useMemo(() => verlauf(z), [z]);
  const { gruppen, imWagen } = einkaufAnsicht(l);
  const offen = gruppen.reduce((n, g) => n + g.punkte.length, 0);

  const hinzufuegen = (roh: string) => {
    const { text, menge } = mengeLesen(roh);
    if (!text) return;
    const da = offenerPunkt(l, text);
    if (da) {
      if (menge && menge !== da.menge) listeAendern(l.id, (x, a) => punktAendern(x, a, da.id, { menge }));
      zeige(`„${da.text}“ steht schon drauf${menge ? `, Menge jetzt ${menge}` : ''}.`);
    } else {
      const bekannt = v.get(text.toLocaleLowerCase('de'))?.text;
      listeAendern(l.id, (x, a) => punktHinzufuegen(x, a, bekannt ?? text, undefined, { gruppe: gruppeRaten(text, v), ...(menge ? { menge } : {}) }));
    }
    setEingabe('');
    ref.current?.focus();
  };

  const s = eingabe.trim().toLocaleLowerCase('de');
  const chips = s
    ? [...v.values()].filter((e) => e.text.toLocaleLowerCase('de').includes(s) && !offenerPunkt(l, e.text)).sort((a, b) => b.anzahl - a.anzahl).slice(0, 6)
    : vorschlaege(z, l, 10, v);
  const p = bearbeiten ? l.punkte.find((x) => x.id === bearbeiten) : undefined;

  return (
    <>
      <form
        className="einkauf-eingabe"
        onSubmit={(e) => {
          e.preventDefault();
          hinzufuegen(eingabe);
        }}
      >
        <input ref={ref} value={eingabe} enterKeyHint="done" placeholder="Was fehlt? z. B. „2 Milch“" onChange={(e) => setEingabe(e.target.value)} />
        <button type="submit" className="btn" disabled={!eingabe.trim()}>
          ＋
        </button>
      </form>
      {chips.length ? (
        <div className="chips vorschlag-chips">
          {chips.map((c) => (
            <button key={c.text} className="chip-btn" onClick={() => hinzufuegen(c.text)}>
              ＋ {c.text}
            </button>
          ))}
        </div>
      ) : null}

      <div className="listen-kopf">
        <span className="muted small">{offen ? `${offen} offen` : imWagen.length ? 'Alles im Wagen 🎉' : 'Die Liste ist leer.'}</span>
      </div>
      {gruppen.map((g) => (
        <div key={g.gruppe} className="abschnitt">
          <div className="abschnitt-kopf einkauf-gruppe">
            {GRUPPE_EMOJI[g.gruppe]} {g.gruppe}
          </div>
          <div className="haken-liste">
            {g.punkte.map((x) => (
              <Zeile key={x.id} l={l} p={x} onBearbeiten={() => setBearbeiten(x.id)} />
            ))}
          </div>
        </div>
      ))}
      {imWagen.length ? (
        <div className="abschnitt im-wagen">
          <div className="abschnitt-kopf einkauf-gruppe">🛒 Im Wagen ({imWagen.length})</div>
          <div className="haken-liste">
            {imWagen.map((x) => (
              <Zeile key={x.id} l={l} p={x} onBearbeiten={() => setBearbeiten(x.id)} />
            ))}
          </div>
          <Button
            small
            kind="secondary"
            onClick={() => bestaetige(`${imWagen.length} erledigte Artikel von der Liste nehmen?`) && listeAendern(l.id, (x, a) => erledigteLeeren(x, a))}
          >
            Erledigte leeren
          </Button>
        </div>
      ) : null}
      {p ? <ArtikelSheet l={l} p={p} onClose={() => setBearbeiten(null)} /> : null}
      {toast}
    </>
  );
}
