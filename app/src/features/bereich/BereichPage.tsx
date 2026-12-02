import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { KategorieZeile, ListeZeile, NeuSheet } from '../../components/Eintraege';
import { PrivatSchutz } from '../../components/Privat';
import { Button, Empty, List, Page, Section } from '../../components/ui';
import { BEREICH_NAME, type BereichId } from '../../core/typen';
import { kategorienIn, listenIn } from '../../lib/listen';
import { useDaten } from '../../store/store';

function Inhalt({ bereich }: { bereich: BereichId }) {
  const z = useDaten();
  const [neu, setNeu] = useState(false);
  const kategorien = kategorienIn(z, bereich);
  const listen = listenIn(z, bereich);
  return (
    <Page
      title={BEREICH_NAME(bereich)}
      aktion={
        <Button small onClick={() => setNeu(true)}>
          ＋ Neu
        </Button>
      }
    >
      {!kategorien.length && !listen.length ? (
        <Empty>
          Noch nichts angelegt. Mit „＋ Neu“ eine Kategorie (z. B. „Urlaub“, „Hausbesichtigung“) oder direkt eine Liste anlegen.
        </Empty>
      ) : null}
      {kategorien.length ? (
        <Section title="Kategorien">
          <List>
            {kategorien.map((k) => (
              <KategorieZeile key={k.id} k={k} z={z} />
            ))}
          </List>
        </Section>
      ) : null}
      {listen.length ? (
        <Section title="Listen">
          <List>
            {listen.map((l) => (
              <ListeZeile key={l.id} l={l} />
            ))}
          </List>
        </Section>
      ) : null}
      <NeuSheet offen={neu} onClose={() => setNeu(false)} bereich={bereich} />
    </Page>
  );
}

export default function BereichPage() {
  const { bereich = 'gemeinsam' } = useParams();
  return (
    <PrivatSchutz bereich={bereich}>
      <Inhalt key={bereich} bereich={bereich as BereichId} />
    </PrivatSchutz>
  );
}
