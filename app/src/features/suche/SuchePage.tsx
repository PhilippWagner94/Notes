import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Empty, List, Page, Row } from '../../components/ui';
import { BEREICH_NAME, TYP_INFO } from '../../core/typen';
import { pfad, suche } from '../../lib/listen';
import { hatPin } from '../../lib/pin';
import { useDaten, useEinstellungen, useEntsperrt } from '../../store/store';

export default function SuchePage() {
  const z = useDaten();
  const { ich } = useEinstellungen();
  const offen = useEntsperrt();
  const [q, setQ] = useState('');
  if (!ich) return null;
  const mitPrivat = !hatPin(z.pins[ich]) || !!offen[ich];
  const treffer = suche(z, ich, q, mitPrivat);
  return (
    <Page title="Suche">
      <input className="suchfeld" type="search" autoFocus value={q} placeholder="Listen und Punkte durchsuchen …" onChange={(e) => setQ(e.target.value)} />
      {!mitPrivat ? (
        <p className="muted small">
          Dein privater Bereich ist gesperrt und wird nicht durchsucht. <Link to="/privat">Entsperren</Link>
        </p>
      ) : null}
      {q.trim().length >= 2 && !treffer.length ? <Empty>Nichts gefunden.</Empty> : null}
      {treffer.length ? (
        <List>
          {treffer.map(({ liste: l, punkte }) => (
            <Row
              key={l.id}
              to={`/l/${l.id}`}
              title={
                <>
                  {l.emoji ?? TYP_INFO[l.typ].emoji} {l.titel}
                  {l.archiviert ? <span className="small muted"> (Archiv)</span> : null}
                </>
              }
              sub={
                <>
                  {[BEREICH_NAME(l.bereich), ...pfad(z, l.kategorieId).map((k) => k.name)].join(' › ')}
                  {punkte.length ? (
                    <span className="treffer-punkte">
                      {punkte.slice(0, 3).map((p) => (
                        <span key={p.id}>
                          {p.erledigt ? '☑' : '☐'} {p.text}
                        </span>
                      ))}
                      {punkte.length > 3 ? <span>… und {punkte.length - 3} weitere</span> : null}
                    </span>
                  ) : null}
                </>
              }
            />
          ))}
        </List>
      ) : null}
    </Page>
  );
}
