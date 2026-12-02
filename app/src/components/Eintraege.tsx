import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BEREICH_NAME, TYP_INFO, type BereichId, type Kategorie, type Liste, type ListenTyp, type Zustand } from '../core/typen';
import { fortschritt, listenUnter, pfad } from '../lib/listen';
import { KATEGORIE_VORLAGEN, LISTEN_VORLAGEN, listenVorlage } from '../data/vorlagen';
import { kategorieAnlegen, kategorieAusVorlageAnlegen, listeAnlegen, listeAusVorlageAnlegen } from '../store/store';
import { Button, ChipAuswahl, Row, Sheet, TextField } from './ui';

export const EMOJIS = ['🛒', '✅', '📝', '🏝️', '🚢', '✈️', '🧳', '💍', '🏠', '🎁', '🎄', '🎂', '🍽️', '🎬', '📚', '💡', '🛋️', '🧹', '🚗', '❤️'];

/** Erstes Zeichen (inklusive zusammengesetzter Emojis) */
export function erstesZeichen(t: string): string | undefined {
  const s = t.trim();
  if (!s) return undefined;
  const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: object) => { segment(t: string): Iterable<{ segment: string }> } }).Segmenter;
  if (Seg) for (const x of new Seg('de', { granularity: 'grapheme' }).segment(s)) return x.segment;
  return [...s][0];
}

export function EmojiWahl({ wert, onChange }: { wert?: string; onChange: (e?: string) => void }) {
  return (
    <div className="emoji-wahl">
      {EMOJIS.map((e) => (
        <button key={e} type="button" className={e === wert ? 'on' : ''} onClick={() => onChange(e === wert ? undefined : e)}>
          {e}
        </button>
      ))}
      <input
        aria-label="Eigenes Emoji"
        placeholder="…"
        value={wert && !EMOJIS.includes(wert) ? wert : ''}
        onChange={(ev) => onChange(erstesZeichen(ev.target.value))}
      />
    </div>
  );
}

export function ListeZeile({ l, zeigePfad, z }: { l: Liste; zeigePfad?: boolean; z?: Zustand }) {
  const f = fortschritt(l);
  const ort = zeigePfad && z ? [BEREICH_NAME(l.bereich), ...pfad(z, l.kategorieId).map((k) => k.name)].join(' › ') : undefined;
  const sub =
    l.typ === 'notiz'
      ? (l.text ?? '').split('\n')[0].slice(0, 60) || 'leer'
      : f.gesamt
        ? `${f.erledigt} von ${f.gesamt} erledigt`
        : 'noch leer';
  return (
    <Row
      to={`/l/${l.id}`}
      title={
        <>
          {l.emoji ?? TYP_INFO[l.typ].emoji} {l.titel}
          {l.angepinnt ? <span className="pin-marke"> 📌</span> : null}
        </>
      }
      sub={ort ? `${ort} · ${sub}` : sub}
      right={l.typ !== 'notiz' && f.gesamt ? <Ring wert={f.erledigt} max={f.gesamt} /> : undefined}
    />
  );
}

/** Kleiner Fortschrittsring */
export function Ring({ wert, max }: { wert: number; max: number }) {
  const r = 9;
  const u = 2 * Math.PI * r;
  const fertig = wert >= max;
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" className={`ring ${fertig ? 'fertig' : ''}`} aria-label={`${wert} von ${max}`}>
      <circle cx="12" cy="12" r={r} className="ring-grund" />
      <circle cx="12" cy="12" r={r} className="ring-wert" strokeDasharray={`${(u * wert) / max} ${u}`} transform="rotate(-90 12 12)" />
      {fertig ? (
        <text x="12" y="16" textAnchor="middle" fontSize="11">
          ✓
        </text>
      ) : null}
    </svg>
  );
}

export function KategorieZeile({ k, z }: { k: Kategorie; z: Zustand }) {
  const n = listenUnter(z, k.id).filter((l) => !l.archiviert).length;
  const unter = z.kategorien.filter((x) => x.elternId === k.id && !x.geloescht && !x.archiviert).length;
  return (
    <Row
      to={`/k/${k.id}`}
      title={
        <>
          {k.emoji ?? '📁'} {k.name}
        </>
      }
      sub={[unter ? `${unter} Unterkategorie${unter === 1 ? '' : 'n'}` : '', `${n} Liste${n === 1 ? '' : 'n'}`].filter(Boolean).join(' · ')}
    />
  );
}

type Wahl = `leer:${ListenTyp}` | `vorlage:${string}`;

/** Neue Kategorie oder Liste anlegen, leer oder aus einer Vorlage. In einer Hauptkategorie geht auch eine Unterkategorie. */
export function NeuSheet({
  offen,
  onClose,
  bereich,
  kategorie,
}: {
  offen: boolean;
  onClose: () => void;
  bereich: BereichId;
  kategorie?: Kategorie;
}) {
  const nav = useNavigate();
  const [art, setArt] = useState<'liste' | 'kategorie'>('liste');
  const [wahl, setWahl] = useState<Wahl>('leer:checkliste');
  const [katWahl, setKatWahl] = useState<string>('');
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState<string | undefined>();
  const kategorieErlaubt = !kategorie || !kategorie.elternId;
  const istKategorie = art === 'kategorie' && kategorieErlaubt;
  const vorlage = wahl.startsWith('vorlage:') ? listenVorlage(wahl.slice(8)) : undefined;
  const katVorlage = KATEGORIE_VORLAGEN.find((k) => k.id === katWahl);
  const vorschlagName = istKategorie ? katVorlage?.name : vorlage?.titel;
  const fertigName = name.trim() || vorschlagName || '';

  const anlegen = () => {
    if (!fertigName) return;
    if (istKategorie) {
      const id = katVorlage
        ? kategorieAusVorlageAnlegen(katVorlage, { bereich, name: fertigName, emoji, ...(kategorie ? { elternId: kategorie.id } : {}) })
        : kategorieAnlegen({ bereich, name: fertigName, emoji, ...(kategorie ? { elternId: kategorie.id } : {}) }).id;
      nav(`/k/${id}`);
    } else {
      const ziel = { bereich, ...(kategorie ? { kategorieId: kategorie.id } : {}) };
      const l = vorlage
        ? listeAusVorlageAnlegen(vorlage, { ...ziel, titel: fertigName, emoji })
        : wahl === 'leer:vergleich'
          ? listeAusVorlageAnlegen(listenVorlage('vergleich')!, { ...ziel, titel: fertigName, emoji })
          : listeAnlegen({ ...ziel, titel: fertigName, typ: wahl.slice(5) as ListenTyp, emoji });
      nav(`/l/${l.id}`);
    }
    setName('');
    setEmoji(undefined);
    onClose();
  };

  const leer: ListenTyp[] = ['checkliste', 'einkauf', 'notiz', 'vergleich'];
  return (
    <Sheet offen={offen} onClose={onClose} titel="Neu anlegen">
      {kategorieErlaubt ? (
        <ChipAuswahl
          wert={art}
          onChange={setArt}
          optionen={[
            { value: 'liste', label: 'Liste' },
            { value: 'kategorie', label: kategorie ? 'Unterkategorie' : 'Kategorie' },
          ]}
        />
      ) : null}
      {istKategorie ? (
        <>
          <div className="muted small">Vorlage</div>
          <div className="chips">
            <button className={`chip-btn ${!katWahl ? 'on' : ''}`} onClick={() => setKatWahl('')}>
              📁 Leer
            </button>
            {KATEGORIE_VORLAGEN.map((k) => (
              <button key={k.id} className={`chip-btn ${katWahl === k.id ? 'on' : ''}`} onClick={() => setKatWahl(k.id)}>
                {k.emoji} {k.name}
              </button>
            ))}
          </div>
          {katVorlage ? <p className="muted small">{katVorlage.beschreibung}</p> : null}
        </>
      ) : (
        <>
          <div className="muted small">Leer</div>
          <div className="chips">
            {leer.map((t) => (
              <button key={t} className={`chip-btn ${wahl === `leer:${t}` ? 'on' : ''}`} onClick={() => setWahl(`leer:${t}`)}>
                {TYP_INFO[t].emoji} {TYP_INFO[t].label}
              </button>
            ))}
          </div>
          <div className="muted small">Aus Vorlage</div>
          <div className="chips">
            {LISTEN_VORLAGEN.filter((v) => !['einkauf', 'todo', 'vergleich'].includes(v.id)).map((v) => (
              <button key={v.id} className={`chip-btn ${wahl === `vorlage:${v.id}` ? 'on' : ''}`} onClick={() => setWahl(`vorlage:${v.id}`)}>
                {v.emoji} {v.titel}
              </button>
            ))}
          </div>
          {vorlage ? <p className="muted small">{vorlage.beschreibung}</p> : null}
        </>
      )}
      <TextField label="Name" value={name} onChange={setName} placeholder={vorschlagName ?? (istKategorie ? 'z. B. Hausbesichtigung' : 'z. B. App testen')} />
      <EmojiWahl wert={emoji} onChange={setEmoji} />
      <div className="btn-row">
        <Button onClick={anlegen} disabled={!fertigName}>
          Anlegen
        </Button>
        <Button kind="secondary" onClick={onClose}>
          Abbrechen
        </Button>
      </div>
    </Sheet>
  );
}
