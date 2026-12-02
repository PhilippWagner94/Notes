import { Link } from 'react-router-dom';
import { ListeZeile } from '../../components/Eintraege';
import { Card, Empty, List, Page, Section } from '../../components/ui';
import { FARBE, NAME } from '../../core/typen';
import { countdown, datumKurz, vorWann } from '../../lib/datum';
import { abhaken, angepinnt, darfSehen, zugewiesen, zuletztGeaendert } from '../../lib/listen';
import { listeAendern, useDaten, useEinstellungen, useEntsperrt } from '../../store/store';
import { useSync } from '../../store/sync';
import { hatPin } from '../../lib/pin';

export default function StartPage() {
  const z = useDaten();
  const { ich, token, letzterAbgleich } = useEinstellungen();
  const offen = useEntsperrt();
  const sync = useSync();
  if (!ich) return null;
  // Privates nur zeigen, wenn es keine PIN gibt oder der Bereich gerade entsperrt ist
  const privatSichtbar = !hatPin(z.pins[ich]) || !!offen[ich];
  const pins = angepinnt(z, ich).filter((l) => privatSichtbar || l.bereich === 'gemeinsam');
  const zuletzt = zuletztGeaendert(z, ich, 6, privatSichtbar).filter((l) => !pins.includes(l));
  const stichtage = z.kategorien
    .filter((k) => k.stichtag && !k.geloescht && !k.archiviert && darfSehen(k.bereich, ich) && (privatSichtbar || k.bereich === 'gemeinsam'))
    .map((k) => ({ k, cd: countdown(k.stichtag!.datum) }))
    .filter((x) => x.cd)
    .sort((a, b) => a.k.stichtag!.datum.localeCompare(b.k.stichtag!.datum));
  const meine = zugewiesen(z, ich, privatSichtbar);
  const reset = z.pins[ich];
  return (
    <Page
      title={
        <>
          📝 Notizen <span className="ich-marke" style={{ background: FARBE[ich] }}>{NAME[ich]}</span>
        </>
      }
    >
      {reset && !reset.hash && reset.zurueckgesetztVon && reset.zurueckgesetztVon !== ich ? (
        <Card kind="warn">
          Deine PIN wurde am {new Date(reset.gesetzt).toLocaleDateString('de-DE')} von {NAME[reset.zurueckgesetztVon]} zurückgesetzt.{' '}
          <Link to="/mehr">Neue PIN festlegen</Link>
        </Card>
      ) : null}
      {!token ? (
        <Card kind="soft">
          Noch kein Abgleich eingerichtet. <Link to="/mehr">In „Mehr“ den Token eintragen</Link>, dann seht ihr beide dieselben Listen.
        </Card>
      ) : sync.status === 'fehler' ? (
        <Card kind="warn">
          ⚠️ {sync.meldung} <Link to="/mehr">Details</Link>
        </Card>
      ) : null}

      {stichtage.length ? (
        <div className="countdowns">
          {stichtage.map(({ k, cd }) => (
            <Link key={k.id} to={`/k/${k.id}`} className="countdown-kachel">
              <span className="cd-emoji">{k.emoji ?? '📅'}</span>
              <b>{k.stichtag!.label}</b>
              <span>{cd}</span>
              <span className="small muted">{datumKurz(k.stichtag!.datum)}</span>
            </Link>
          ))}
        </div>
      ) : null}

      {meine.length ? (
        <Section title="👤 Dir zugewiesen">
          <div className="haken-liste abschnitt">
            {meine.slice(0, 12).map(({ liste: l, punkt: p }) => (
              <div key={p.id} className="haken" style={{ borderLeftColor: FARBE[p.erstelltVon] }}>
                <label className="haken-label">
                  <input type="checkbox" checked={false} onChange={() => listeAendern(l.id, (x, a) => abhaken(x, a, p.id, true))} />
                  <span>
                    <span className="punkt-text">{p.text}</span>
                    <Link className="small muted" to={`/l/${l.id}`}>
                      {l.emoji ?? '☑️'} {l.titel}
                      {p.zustaendig === 'beide' ? ' · für beide' : ''}
                    </Link>
                  </span>
                </label>
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      <Section title="📌 Angeheftet">
        {pins.length ? (
          <List>
            {pins.map((l) => (
              <ListeZeile key={l.id} l={l} zeigePfad z={z} />
            ))}
          </List>
        ) : (
          <Empty>Listen, die ihr oft braucht (z. B. die Einkaufsliste), lassen sich über ✎ im Listentitel hier anheften.</Empty>
        )}
      </Section>

      {zuletzt.length ? (
        <Section title="Zuletzt geändert">
          <List>
            {zuletzt.map((l) => (
              <ListeZeile key={l.id} l={l} zeigePfad z={z} />
            ))}
          </List>
          <p className="muted small">Abgleich: {sync.status === 'laeuft' ? 'läuft …' : vorWann(letzterAbgleich)}</p>
        </Section>
      ) : null}
    </Page>
  );
}

