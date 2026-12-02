import { ListeZeile } from '../../components/Eintraege';
import { bestaetige, Button, Empty, List, Page, Row, Section } from '../../components/ui';
import { BEREICH_NAME } from '../../core/typen';
import { darfSehen, listenUnter, pfad } from '../../lib/listen';
import { hatPin } from '../../lib/pin';
import { kategorieAendern, kategorieLoeschen, useDaten, useEinstellungen, useEntsperrt } from '../../store/store';

export default function ArchivPage() {
  const z = useDaten();
  const { ich } = useEinstellungen();
  const offen = useEntsperrt();
  if (!ich) return null;
  const sichtbar = (b: string) => darfSehen(b as never, ich) && (b === 'gemeinsam' || !hatPin(z.pins[ich]) || !!offen[ich]);
  const kategorien = z.kategorien
    .filter((k) => k.archiviert && !k.geloescht && sichtbar(k.bereich) && !pfad(z, k.elternId).some((p) => p.geloescht))
    .sort((a, b) => (b.archiviert ?? '').localeCompare(a.archiviert ?? ''));
  const listen = z.listen
    .filter((l) => l.archiviert && !l.geloescht && sichtbar(l.bereich) && !pfad(z, l.kategorieId).some((p) => p.geloescht))
    .sort((a, b) => (b.archiviert ?? '').localeCompare(a.archiviert ?? ''));
  return (
    <Page title="Archiv" zurueck="/mehr">
      {!kategorien.length && !listen.length ? <Empty>Noch nichts archiviert. Fertige Listen über ✎ › „Archivieren“ hierher verschieben.</Empty> : null}
      {kategorien.length ? (
        <Section title="Kategorien">
          <List>
            {kategorien.map((k) => (
              <Row
                key={k.id}
                to={`/k/${k.id}`}
                title={`${k.emoji ?? '📁'} ${k.name}`}
                sub={`${BEREICH_NAME(k.bereich)} · ${listenUnter(z, k.id).length} Listen · archiviert am ${new Date(k.archiviert!).toLocaleDateString('de-DE')}`}
                right={
                  <span className="btn-row" onClick={(e) => e.preventDefault()}>
                    <Button small kind="secondary" onClick={() => kategorieAendern(k.id, { archiviert: undefined })}>
                      Zurückholen
                    </Button>
                    <Button small kind="danger" onClick={() => bestaetige(`„${k.name}“ mit allen Listen löschen?`) && kategorieLoeschen(k.id)}>
                      ✕
                    </Button>
                  </span>
                }
              />
            ))}
          </List>
        </Section>
      ) : null}
      {listen.length ? (
        <Section title="Listen">
          <List>
            {listen.map((l) => (
              <ListeZeile key={l.id} l={l} zeigePfad z={z} />
            ))}
          </List>
          <p className="muted small">
            Tipp: Eine archivierte Liste öffnen und über ✎ „Als neue Liste wiederverwenden“ wählen, dann gibt es eine frische Kopie ohne
            Haken.
          </p>
        </Section>
      ) : null}
    </Page>
  );
}
