import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BEREICH_NAME, TYP_INFO, type BereichId, type Kategorie, type Liste, type ListenTyp, type Zustand } from '../core/typen';
import { fortschritt, listenUnter, pfad } from '../lib/listen';
import { kategorieAnlegen, listeAnlegen } from '../store/store';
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

/** Neue Kategorie oder Liste anlegen. `elternId` gesetzt = wir sind in einer Hauptkategorie (Unterkategorie möglich). */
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
  const [typ, setTyp] = useState<ListenTyp>('checkliste');
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState<string | undefined>();
  const kategorieErlaubt = !kategorie || !kategorie.elternId;
  const anlegen = () => {
    const n = name.trim();
    if (!n) return;
    if (art === 'kategorie' && kategorieErlaubt) {
      const k = kategorieAnlegen({ bereich, name: n, emoji, ...(kategorie ? { elternId: kategorie.id } : {}) });
      nav(`/k/${k.id}`);
    } else {
      const l = listeAnlegen({ bereich, titel: n, typ, emoji, ...(kategorie ? { kategorieId: kategorie.id } : {}) });
      nav(`/l/${l.id}`);
    }
    setName('');
    setEmoji(undefined);
    onClose();
  };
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
      {art === 'liste' || !kategorieErlaubt ? (
        <ChipAuswahl
          wert={typ}
          onChange={setTyp}
          optionen={(Object.keys(TYP_INFO) as ListenTyp[]).filter((t) => TYP_INFO[t].phase1).map((t) => ({ value: t, label: `${TYP_INFO[t].emoji} ${TYP_INFO[t].label}` }))}
        />
      ) : null}
      <TextField label="Name" value={name} onChange={setName} placeholder={art === 'kategorie' ? 'z. B. Hausbesichtigung' : 'z. B. Packliste'} />
      <EmojiWahl wert={emoji} onChange={setEmoji} />
      <div className="btn-row">
        <Button onClick={anlegen} disabled={!name.trim()}>
          Anlegen
        </Button>
        <Button kind="secondary" onClick={onClose}>
          Abbrechen
        </Button>
      </div>
    </Sheet>
  );
}
