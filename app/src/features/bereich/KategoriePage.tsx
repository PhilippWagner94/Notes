import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EmojiWahl, KategorieZeile, ListeZeile, NeuSheet } from '../../components/Eintraege';
import { PrivatSchutz } from '../../components/Privat';
import { weltreiseLink } from '../../lib/verknuepfung';
import { bestaetige, Button, Card, Empty, List, Page, Section, Sheet, TextField, useToast } from '../../components/ui';
import { dateiName, dateiTeilen } from '../../components/teilen';
import { ics, termineFuer } from '../../lib/faellig';
import { BEREICH_NAME, type Kategorie } from '../../core/typen';
import { kategorienIn, listenIn, listenUnter, pfad, tauscheSortierung } from '../../lib/listen';
import { countdown, datumKurz } from '../../lib/datum';
import { kategorieAendern, kategorieLoeschen, kategorienSpeichern, useDaten } from '../../store/store';

function Bearbeiten({ k, onClose }: { k: Kategorie; onClose: () => void }) {
  const z = useDaten();
  const nav = useNavigate();
  const [name, setName] = useState(k.name);
  const [emoji, setEmoji] = useState(k.emoji);
  const [stichtag, setStichtag] = useState(k.stichtag?.datum ?? '');
  const [label, setLabel] = useState(k.stichtag?.label ?? '');
  const geschwister = kategorienIn(z, k.bereich, k.elternId);
  const speichern = () => {
    kategorieAendern(k.id, {
      name: name.trim() || k.name,
      emoji,
      stichtag: stichtag ? { datum: stichtag, label: label.trim() || name.trim() || k.name } : undefined,
    });
    onClose();
  };
  const anzahl = listenUnter(z, k.id).length;
  const termine = termineFuer(z, { kategorie: k });
  const [toast, zeige] = useToast();
  return (
    <Sheet offen onClose={onClose} titel="Kategorie bearbeiten">
      <TextField label="Name" value={name} onChange={setName} />
      <EmojiWahl wert={emoji} onChange={setEmoji} />
      <TextField label="Stichtag (optional, z. B. Abreise oder Hochzeit; Fälligkeiten rechnen davon aus)" type="date" value={stichtag} onChange={setStichtag} />
      {stichtag ? <TextField label="Bezeichnung für den Countdown" value={label} onChange={setLabel} placeholder={name} /> : null}
      <div className="btn-row">
        <Button onClick={speichern}>Speichern</Button>
        <Button kind="secondary" small onClick={() => kategorienSpeichern(...tauscheSortierung(geschwister, k.id, -1))}>
          ▲ nach oben
        </Button>
        <Button kind="secondary" small onClick={() => kategorienSpeichern(...tauscheSortierung(geschwister, k.id, 1))}>
          ▼ nach unten
        </Button>
      </div>
      {termine.length ? (
        <Button
          small
          kind="secondary"
          onClick={async () => {
            const t = await dateiTeilen(`${dateiName(k.name)}.ics`, ics(termine, k.name), 'text/calendar', k.name);
            if (t) zeige(t);
          }}
        >
          📅 {termine.length} Termin{termine.length === 1 ? '' : 'e'} in den Kalender
        </Button>
      ) : null}
      {toast}
      <div className="btn-row" style={{ marginTop: 16 }}>
        <Button
          kind="secondary"
          onClick={() => {
            kategorieAendern(k.id, { archiviert: new Date().toISOString() });
            onClose();
            nav(k.elternId ? `/k/${k.elternId}` : `/b/${k.bereich}`);
          }}
        >
          Archivieren
        </Button>
        <Button
          kind="danger"
          onClick={() => {
            if (!bestaetige(`„${k.name}“ löschen?${anzahl ? ` Dabei werden ${anzahl} Liste${anzahl === 1 ? '' : 'n'} mit gelöscht.` : ''}`)) return;
            kategorieLoeschen(k.id);
            onClose();
            nav(k.elternId ? `/k/${k.elternId}` : `/b/${k.bereich}`);
          }}
        >
          Löschen
        </Button>
      </div>
    </Sheet>
  );
}

function Inhalt({ k }: { k: Kategorie }) {
  const z = useDaten();
  const [neu, setNeu] = useState(false);
  const [bearbeiten, setBearbeiten] = useState(false);
  const unter = k.elternId ? [] : kategorienIn(z, k.bereich, k.id);
  const listen = listenIn(z, k.bereich, k.id);
  const weg = [BEREICH_NAME(k.bereich), ...pfad(z, k.elternId).map((x) => x.name)].join(' › ');
  const cd = k.stichtag ? countdown(k.stichtag.datum) : undefined;
  return (
    <Page
      title={
        <button className="titel-knopf" onClick={() => setBearbeiten(true)}>
          {k.emoji ?? '📁'} {k.name} <span className="stift">✎</span>
        </button>
      }
      zurueck={k.elternId ? `/k/${k.elternId}` : `/b/${k.bereich}`}
      aktion={
        <Button small onClick={() => setNeu(true)}>
          ＋ Neu
        </Button>
      }
    >
      <div className="muted small brotkrumen">
        {weg}
        {weltreiseLink(k.verknuepfung) ? (
          <a className="weltreise-link" href={weltreiseLink(k.verknuepfung)}>
            🌍 In Weltreise öffnen
          </a>
        ) : null}
      </div>
      {k.archiviert ? <Card kind="warn">Diese Kategorie ist archiviert. Zurückholen über „Mehr › Archiv“.</Card> : null}
      {k.stichtag ? (
        <Card kind="soft">
          {k.stichtag.label}: {datumKurz(k.stichtag.datum)}
          {cd ? ` · ${cd}` : ''}
        </Card>
      ) : null}
      {!unter.length && !listen.length ? <Empty>Noch leer. Mit „＋ Neu“ eine Liste{k.elternId ? '' : ' oder Unterkategorie'} anlegen.</Empty> : null}
      {unter.length ? (
        <Section title="Unterkategorien">
          <List>
            {unter.map((u) => (
              <KategorieZeile key={u.id} k={u} z={z} />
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
      <NeuSheet offen={neu} onClose={() => setNeu(false)} bereich={k.bereich} kategorie={k} />
      {bearbeiten ? <Bearbeiten k={k} onClose={() => setBearbeiten(false)} /> : null}
    </Page>
  );
}

export default function KategoriePage() {
  const { id } = useParams();
  const z = useDaten();
  const k = z.kategorien.find((x) => x.id === id && !x.geloescht);
  if (!k)
    return (
      <Page title="Nicht gefunden" zurueck="/">
        <Empty>Diese Kategorie gibt es nicht (mehr).</Empty>
      </Page>
    );
  return (
    <PrivatSchutz bereich={k.bereich}>
      <Inhalt k={k} />
    </PrivatSchutz>
  );
}
