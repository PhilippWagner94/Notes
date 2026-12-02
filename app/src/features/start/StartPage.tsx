import { Link } from 'react-router-dom';
import { ListeZeile } from '../../components/Eintraege';
import { Card, Empty, List, Page, Section } from '../../components/ui';
import { FARBE, NAME } from '../../core/typen';
import { countdown, datumKurz, vorWann } from '../../lib/datum';
import { faelligBis, heuteIso } from '../../lib/faellig';
import { abhaken, angepinnt, darfSehen, zugewiesen, zuletztGeaendert } from '../../lib/listen';
import { listeAendern, useDaten, useEinstellungen } from '../../store/store';
import { useSync } from '../../store/sync';

export default function StartPage() {
  const z = useDaten();
  const { ich, token, letzterAbgleich } = useEinstellungen();
  const sync = useSync();
  if (!ich) return null;
  const pins = angepinnt(z, ich);
  const zuletzt = zuletztGeaendert(z, ich, 6).filter((l) => !pins.includes(l));
  const stichtage = z.kategorien
    .filter((k) => k.stichtag && !k.geloescht && !k.archiviert && darfSehen(k.bereich, ich))
    .map((k) => ({ k, cd: countdown(k.stichtag!.datum) }))
    .filter((x) => x.cd)
    .sort((a, b) => a.k.stichtag!.datum.localeCompare(b.k.stichtag!.datum));
  const meine = zugewiesen(z, ich);
  const faellig = faelligBis(z, ich, heuteIso(), 14);
  const faelligIds = new Set(faellig.map((f) => f.punkt.id));
  return (
    <Page
      title={
        <>
          📝 Notizen <span className="ich-marke" style={{ background: FARBE[ich] }}>{NAME[ich]}</span>
        </>
      }
    >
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

      {faellig.length ? (
        <Section title="📅 Fällig (nächste 14 Tage)">
          <div className="haken-liste abschnitt">
            {faellig.slice(0, 12).map(({ liste: l, punkt: p, datum, ueberfaellig }) => (
              <div key={p.id} className="haken" style={{ borderLeftColor: FARBE[p.erstelltVon] }}>
                <label className="haken-label">
                  <input type="checkbox" checked={false} onChange={() => listeAendern(l.id, (x, a) => abhaken(x, a, p.id, true))} />
                  <span>
                    <span className="punkt-text">{p.text}</span>
                    <Link className="small muted" to={`/l/${l.id}`}>
                      <span className={`faellig ${ueberfaellig ? 'ueber' : ''}`}>📅 {datumKurz(datum)}</span> · {l.titel}
                      {p.zustaendig === 'jeder' ? ' · dein Teil' : ''}
                    </Link>
                  </span>
                </label>
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {meine.filter((x) => !faelligIds.has(x.punkt.id)).length ? (
        <Section title="👤 Dir zugewiesen">
          <div className="haken-liste abschnitt">
            {meine.filter((x) => !faelligIds.has(x.punkt.id)).slice(0, 12).map(({ liste: l, punkt: p }) => (
              <div key={p.id} className="haken" style={{ borderLeftColor: FARBE[p.erstelltVon] }}>
                <label className="haken-label">
                  <input type="checkbox" checked={false} onChange={() => listeAendern(l.id, (x, a) => abhaken(x, a, p.id, true))} />
                  <span>
                    <span className="punkt-text">{p.text}</span>
                    <Link className="small muted" to={`/l/${l.id}`}>
                      {l.emoji ?? '☑️'} {l.titel}
                      {p.zustaendig === 'beide' ? ' · für beide' : p.zustaendig === 'jeder' ? ' · jeder für sich' : ''}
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

