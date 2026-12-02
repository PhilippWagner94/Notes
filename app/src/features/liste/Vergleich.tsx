import { useState } from 'react';
import { Link } from 'react-router-dom';
import { bestaetige, Button, Check, ChipAuswahl, SelectField, Sheet, TextArea, TextField } from '../../components/ui';
import { FARBE, NAME, PERSONEN, type Feld, type Liste, type Punkt } from '../../core/typen';
import { listenVorlage } from '../../data/vorlagen';
import { fortschritt, punktAendern, punktHinzufuegen, punktLoeschen } from '../../lib/listen';
import {
  bewerten,
  bewertungVon,
  feldEntfernen,
  feldHinzufuegen,
  feldVerschieben,
  match,
  objekteSortiert,
  summe,
  tabelle,
  wertAnzeige,
  wertSetzen,
  zahlLesen,
  type Bewertung,
} from '../../lib/vergleich';
import { akteur, holeDaten, listeAendern, listeAusVorlageAnlegen, useDaten, useEinstellungen } from '../../store/store';

function Sterne({ wert, onChange, farbe }: { wert?: Bewertung; onChange?: (w: Bewertung) => void; farbe: string }) {
  return (
    <span className="sterne" style={{ color: farbe }}>
      {[1, 2, 3].map((n) =>
        onChange ? (
          <button key={n} aria-label={`${n} Sterne`} onClick={() => onChange((wert === n ? n - 1 : n) as Bewertung)}>
            {(wert ?? 0) >= n ? '★' : '☆'}
          </button>
        ) : (
          <span key={n}>{(wert ?? 0) >= n ? '★' : '☆'}</span>
        ),
      )}
    </span>
  );
}

function ObjektKarte({ l, o, onBearbeiten }: { l: Liste; o: Punkt; onBearbeiten: () => void }) {
  const z = useDaten();
  const { ich } = useEinstellungen();
  const felder = (l.felder ?? []).filter((f) => o.werte?.[f.id] !== undefined).slice(0, 4);
  const verbunden = o.listeId ? z.listen.find((x) => x.id === o.listeId && !x.geloescht) : undefined;
  const f = verbunden ? fortschritt(verbunden) : undefined;
  return (
    <div className="abschnitt objekt" style={{ borderLeftColor: FARBE[o.erstelltVon] }}>
      <button className="objekt-kopf" onClick={onBearbeiten}>
        <b>
          {match(o) ? '❤️ ' : ''}
          {o.text}
        </b>
        <span className="stift">✎</span>
      </button>
      {felder.length ? (
        <div className="small muted objekt-werte">
          {felder.map((fe) => (
            <span key={fe.id}>
              {fe.name}: <b>{wertAnzeige(fe, o.werte?.[fe.id])}</b>
            </span>
          ))}
        </div>
      ) : (
        <div className="small muted">Noch keine Angaben, über ✎ eintragen.</div>
      )}
      {o.notiz ? <div className="small punkt-notiz">{o.notiz}</div> : null}
      <div className="objekt-bewertung">
        {PERSONEN.map((x) => (
          <span key={x}>
            <span className="small" style={{ color: FARBE[x], fontWeight: 600 }}>
              {NAME[x]}
            </span>{' '}
            <Sterne wert={bewertungVon(o, x)} farbe={FARBE[x]} onChange={x === ich ? (w) => listeAendern(l.id, (y, a) => bewerten(y, a, o.id, w)) : undefined} />
          </span>
        ))}
      </div>
      {verbunden ? (
        <Link className="small objekt-liste" to={`/l/${verbunden.id}`}>
          📋 {verbunden.titel} ({f!.erledigt}/{f!.gesamt})
        </Link>
      ) : null}
    </div>
  );
}

function ObjektSheet({ l, o, onClose }: { l: Liste; o: Punkt; onClose: () => void }) {
  const z = useDaten();
  const [name, setName] = useState(o.text);
  const [notiz, setNotiz] = useState(o.notiz ?? '');
  const [werte, setWerte] = useState<Record<string, string>>(() =>
    Object.fromEntries((l.felder ?? []).map((f) => [f.id, o.werte?.[f.id] === undefined ? '' : f.art === 'janein' ? (o.werte[f.id] ? 'ja' : 'nein') : String(o.werte[f.id])])),
  );
  const [listeId, setListeId] = useState(o.listeId ?? '');
  const kandidaten = z.listen.filter((x) => !x.geloescht && x.id !== l.id && x.typ !== 'vergleich' && x.kategorieId === l.kategorieId && x.bereich === l.bereich);
  const speichern = () => {
    listeAendern(l.id, (y, a) => {
      let r = punktAendern(y, a, o.id, { text: name.trim() || o.text, notiz: notiz.trim() || undefined, listeId: listeId || undefined });
      for (const f of l.felder ?? []) {
        const t = werte[f.id]?.trim() ?? '';
        const w = t === '' ? undefined : f.art === 'janein' ? t === 'ja' : f.art === 'text' ? t : zahlLesen(t);
        r = wertSetzen(r, a, o.id, f.id, w);
      }
      return r;
    });
    onClose();
  };
  return (
    <Sheet offen onClose={onClose} titel="Objekt">
      <TextField label="Name (z. B. Adresse)" value={name} onChange={setName} />
      {(l.felder ?? []).map((f) =>
        f.art === 'janein' ? (
          <div key={f.id}>
            <div className="muted small">{f.name}</div>
            <ChipAuswahl
              wert={werte[f.id] ?? ''}
              onChange={(v) => setWerte({ ...werte, [f.id]: v })}
              optionen={[
                { value: '', label: '–' },
                { value: 'ja', label: 'ja' },
                { value: 'nein', label: 'nein' },
              ]}
            />
          </div>
        ) : (
          <label key={f.id} className="field">
            <span>
              {f.name}
              {f.art === 'euro' ? ' (€)' : f.einheit ? ` (${f.einheit})` : ''}
            </span>
            <input inputMode={f.art === 'text' ? 'text' : 'decimal'} value={werte[f.id] ?? ''} onChange={(e) => setWerte({ ...werte, [f.id]: e.target.value })} />
          </label>
        ),
      )}
      <TextArea label="Notiz (Eindruck, Fragen)" value={notiz} onChange={setNotiz} rows={2} />
      <SelectField
        label="Verbundene Liste (z. B. Besichtigungs-Checkliste)"
        value={listeId}
        onChange={setListeId}
        options={[{ value: '', label: '– keine –' }, ...kandidaten.map((x) => ({ value: x.id, label: `${x.emoji ?? '☑️'} ${x.titel}` }))]}
      />
      <div className="btn-row">
        <Button onClick={speichern}>Speichern</Button>
        <Button
          kind="danger"
          small
          onClick={() => {
            if (!bestaetige(`„${o.text}“ entfernen?`)) return;
            listeAendern(l.id, (y, a) => punktLoeschen(y, a, o.id));
            onClose();
          }}
        >
          Entfernen
        </Button>
      </div>
    </Sheet>
  );
}

function FelderSheet({ l, onClose }: { l: Liste; onClose: () => void }) {
  const [name, setName] = useState('');
  const [art, setArt] = useState<Feld['art']>('text');
  const [einheit, setEinheit] = useState('');
  const [besser, setBesser] = useState<'' | 'hoch' | 'niedrig'>('');
  return (
    <Sheet offen onClose={onClose} titel="Felder">
      <div className="haken-liste">
        {(l.felder ?? []).map((f) => (
          <div key={f.id} className="haken">
            <span style={{ flex: 1 }}>
              {f.name}
              <span className="small muted">
                {' '}
                · {f.art === 'euro' ? 'Euro' : f.art === 'zahl' ? `Zahl${f.einheit ? ` (${f.einheit})` : ''}` : f.art === 'janein' ? 'ja/nein' : 'Text'}
                {f.besser ? ` · ${f.besser === 'hoch' ? 'mehr ist besser' : 'weniger ist besser'}` : ''}
              </span>
            </span>
            <button className="haken-stift" onClick={() => listeAendern(l.id, (y, a) => feldVerschieben(y, a, f.id, -1))}>
              ▲
            </button>
            <button className="haken-stift" onClick={() => listeAendern(l.id, (y, a) => feldVerschieben(y, a, f.id, 1))}>
              ▼
            </button>
            <button className="haken-stift" onClick={() => bestaetige(`Feld „${f.name}“ entfernen?`) && listeAendern(l.id, (y, a) => feldEntfernen(y, a, f.id))}>
              ✕
            </button>
          </div>
        ))}
      </div>
      <p className="muted small">Neues Feld</p>
      <TextField label="Name" value={name} onChange={setName} placeholder="z. B. Balkon" />
      <ChipAuswahl<Feld['art']>
        wert={art}
        onChange={setArt}
        optionen={[
          { value: 'text', label: 'Text' },
          { value: 'zahl', label: 'Zahl' },
          { value: 'euro', label: 'Euro' },
          { value: 'janein', label: 'ja/nein' },
        ]}
      />
      {art === 'zahl' ? <TextField label="Einheit (optional)" value={einheit} onChange={setEinheit} placeholder="z. B. m²" /> : null}
      {art !== 'text' ? (
        <ChipAuswahl
          wert={besser}
          onChange={setBesser}
          optionen={[
            { value: '', label: 'nicht hervorheben' },
            { value: 'hoch', label: 'mehr ist besser' },
            { value: 'niedrig', label: 'weniger ist besser' },
          ]}
        />
      ) : null}
      <div className="btn-row">
        <Button
          disabled={!name.trim()}
          onClick={() => {
            listeAendern(l.id, (y, a) => feldHinzufuegen(y, a, { name: name.trim(), art, ...(einheit.trim() && art === 'zahl' ? { einheit: einheit.trim() } : {}), ...(besser ? { besser } : {}) }));
            setName('');
            setEinheit('');
            setBesser('');
          }}
        >
          Feld hinzufügen
        </Button>
        <Button kind="secondary" onClick={onClose}>
          Fertig
        </Button>
      </div>
    </Sheet>
  );
}

function Tabelle({ l, objekte }: { l: Liste; objekte: Punkt[] }) {
  const zeilen = tabelle(l.felder ?? [], objekte);
  return (
    <div className="vergleich-scroll">
      <table className="vergleich-tabelle">
        <thead>
          <tr>
            <th />
            {objekte.map((o) => (
              <th key={o.id}>
                {match(o) ? '❤️ ' : ''}
                {o.text}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PERSONEN.map((x) => (
            <tr key={x}>
              <th style={{ color: FARBE[x] }}>{NAME[x]}</th>
              {objekte.map((o) => (
                <td key={o.id}>
                  <Sterne wert={bewertungVon(o, x)} farbe={FARBE[x]} />
                </td>
              ))}
            </tr>
          ))}
          <tr className="summe">
            <th>Gesamt</th>
            {objekte.map((o) => (
              <td key={o.id}>{summe(o)} / 6</td>
            ))}
          </tr>
          {zeilen.map((z) => (
            <tr key={z.feld.id}>
              <th>{z.feld.name}</th>
              {z.werte.map((w, i) => (
                <td key={objekte[i].id} className={z.beste.includes(i) ? 'beste' : ''}>
                  {wertAnzeige(z.feld, w)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Vergleich({ l }: { l: Liste }) {
  const [ansicht, setAnsicht] = useState<'objekte' | 'tabelle'>('objekte');
  const [neu, setNeu] = useState('');
  const [mitCheckliste, setMitCheckliste] = useState(l.vorlage === 'haus-vergleich');
  const [bearbeiten, setBearbeiten] = useState<string | null>(null);
  const [felder, setFelder] = useState(false);
  const objekte = objekteSortiert(l);
  const o = bearbeiten ? l.punkte.find((x) => x.id === bearbeiten) : undefined;

  const hinzufuegen = () => {
    const name = neu.trim();
    if (!name) return;
    const a = akteur();
    let r = punktHinzufuegen(holeDaten().listen.find((x) => x.id === l.id)!, a, name);
    const pid = r.punkte[r.punkte.length - 1].id;
    if (mitCheckliste) {
      const c = listeAusVorlageAnlegen(listenVorlage('hausbesichtigung')!, { bereich: l.bereich, kategorieId: l.kategorieId, titel: `Besichtigung ${name}` });
      r = punktAendern(r, a, pid, { listeId: c.id });
    }
    listeAendern(l.id, () => r);
    setNeu('');
  };

  return (
    <>
      <ChipAuswahl
        wert={ansicht}
        onChange={setAnsicht}
        optionen={[
          { value: 'objekte', label: `Objekte (${objekte.length})` },
          { value: 'tabelle', label: '⚖️ Nebeneinander' },
        ]}
      />
      {ansicht === 'objekte' ? (
        <>
          <form
            className="einkauf-eingabe"
            onSubmit={(e) => {
              e.preventDefault();
              hinzufuegen();
            }}
          >
            <input value={neu} placeholder="Neues Objekt, z. B. Adresse" onChange={(e) => setNeu(e.target.value)} />
            <button type="submit" className="btn" disabled={!neu.trim()}>
              ＋
            </button>
          </form>
          <Check label="Besichtigungs-Checkliste dazu anlegen" checked={mitCheckliste} onChange={setMitCheckliste} />
          {objekte.map((x) => (
            <ObjektKarte key={x.id} l={l} o={x} onBearbeiten={() => setBearbeiten(x.id)} />
          ))}
          {!objekte.length ? <p className="muted small">Noch keine Objekte. Jeder vergibt später bis zu 3 Sterne, bei beiden ab 2 Sternen gibt es ein ❤️.</p> : null}
        </>
      ) : objekte.length ? (
        <Tabelle l={l} objekte={objekte} />
      ) : (
        <p className="muted small">Zum Vergleichen zuerst Objekte anlegen.</p>
      )}
      <Button small kind="secondary" onClick={() => setFelder(true)}>
        ⚙️ Felder ({(l.felder ?? []).length})
      </Button>
      {o ? <ObjektSheet l={l} o={o} onClose={() => setBearbeiten(null)} /> : null}
      {felder ? <FelderSheet l={l} onClose={() => setFelder(false)} /> : null}
    </>
  );
}
