import type { ReactNode } from 'react';
import { useEinstellungen } from '../store/store';
import { Card, Page } from './ui';

/**
 * Zeigt den Inhalt eines privaten Bereichs nur der Person, der dieses Handy gehört.
 * Seit 0.2.1 ohne PIN: Das Handy ist bei der Einrichtung fest einer Person zugeordnet,
 * Wechseln geht nur über „Mehr“ mit Eintippen des Namens.
 */
export function PrivatSchutz({ bereich, children }: { bereich: string; children: ReactNode }) {
  const { ich } = useEinstellungen();
  if (bereich === 'gemeinsam' || bereich === ich) return <>{children}</>;
  return (
    <Page title="Privat" zurueck="/">
      <Card kind="soft">Dieser Bereich ist privat.</Card>
    </Page>
  );
}
