import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { bestaetige, Button, Card, List, Page, Row, Section, Sheet, TextField, useToast } from '../../components/ui';
import { FARBE, NAME, PERSONEN, type Person, type Zustand } from '../../core/typen';
import { alsDatei, DateiFehler, dateiname, leseDateiMitKopf } from '../../lib/datei';
import { claudeFassung, vorschauZeilen, type VorschauZeile } from '../../lib/importieren';
import { vorWann } from '../../lib/datum';
import { REPO, SyncFehler, testeVerbindung } from '../../lib/githubSync';
import { leseWeltreise } from '../../lib/weltreise';
import { holeDaten, setzeEinstellungen, uebernehmen, useDaten, useEinstellungen, vorschau } from '../../store/store';
import { jetztAbgleichen, tageBisAblauf, useSync } from '../../store/sync';

async function teilen(von: Person | undefined): Promise<string> {
  const text = JSON.stringify(alsDatei(holeDaten(), von));
  const datei = new File([text], dateiname(), { type: 'application/json' });
  if (navigator.canShare?.({ files: [datei] })) {
    try {
      await navigator.share({ files: [datei], title: 'Notizen-Daten' });
      return 'Geteilt.';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return '';
    }
  }
  const url = URL.createObjectURL(datei);
  const a = document.createElement('a');
  a.href = url;
  a.download = datei.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'Datei gespeichert.';
}

const mehrzahl = (n: number, eins: string, viele: string) => `${n} ${n === 1 ? eins : viele}`;

function GithubAbgleich({ zeige }: { zeige: (t: string) => void }) {
  const { token, tokenAblauf, letzterAbgleich } = useEinstellungen();
  const sync = useSync();
  const [eingabe, setEingabe] = useState('');
  const [prueft, setPrueft] = useState(false);
  const weltreise = leseWeltreise();
  const tage = tageBisAblauf(tokenAblauf);

  const verbinden = async (t: string, ablauf?: string) => {
    setPrueft(true);
    try {
      const v = await testeVerbindung(t);
      setzeEinstellungen({ token: t.trim(), tokenAblauf: v.ablauf ?? ablauf });
      setEingabe('');
      const e = await jetztAbgleichen();
      zeige(e?.vonFern.neu ? `Verbunden. ${mehrzahl(e.vonFern.neu, 'Eintrag', 'Einträge')} vom anderen Handy übernommen.` : 'Verbunden.');
    } catch (err) {
      zeige(err instanceof SyncFehler ? err.message : 'Verbindung fehlgeschlagen.');
    } finally {
      setPrueft(false);
    }
  };

  if (!token) {
    return (
      <Card kind="soft">
        <p style={{ marginTop: 0 }}>
          Mit dem gemeinsamen Token gleicht die App automatisch über das private Repo <b>{REPO.name}</b> ab (Datei <code>{REPO.pfad}</code>). Der
          Token bleibt nur auf diesem Gerät.
        </p>
        {weltreise?.token ? (
          <Button block disabled={prueft} onClick={() => verbinden(weltreise.token!, weltreise.tokenAblauf)}>
            Token aus Weltreise übernehmen
          </Button>
        ) : null}
        <TextField label="Token (github_pat_…)" type="password" value={eingabe} onChange={setEingabe} />
        <Button block kind={weltreise?.token ? 'secondary' : undefined} disabled={prueft || !eingabe.trim()} onClick={() => verbinden(eingabe)}>
          {prueft ? 'Prüfe …' : 'Verbinden'}
        </Button>
      </Card>
    );
  }
  return (
    <>
      <List>
        <Row
          title={sync.status === 'laeuft' ? 'Gleiche ab …' : sync.status === 'fehler' ? '⚠️ Abgleich fehlgeschlagen' : '✓ Verbunden'}
          sub={sync.status === 'fehler' ? sync.meldung : `Zuletzt abgeglichen: ${vorWann(letzterAbgleich)}`}
        />
        {tokenAblauf ? (
          <Row
            title="Token gültig bis"
            right={new Date(tokenAblauf + 'T12:00:00').toLocaleDateString('de-DE')}
            sub={tage !== undefined && tage <= 30 ? (tage < 0 ? '⚠️ abgelaufen – bitte erneuern' : `⚠️ läuft in ${tage} Tagen ab – bitte erneuern`) : undefined}
          />
        ) : null}
      </List>
      <div className="btn-row" style={{ marginTop: 10 }}>
        <Button
          disabled={sync.status === 'laeuft'}
          onClick={async () => {
            const e = await jetztAbgleichen();
            if (e) {
              const n = e.vonFern.neu + e.vonFern.geaendert + e.vonFern.geloescht;
              zeige(n ? `${mehrzahl(n, 'Änderung', 'Änderungen')} vom anderen Handy übernommen.` : e.hochgeladen ? 'Deine Änderungen sind hochgeladen.' : 'Alles aktuell.');
            }
          }}
        >
          Jetzt abgleichen
        </Button>
        <Button
          kind="secondary"
          onClick={() => bestaetige('Token von diesem Gerät entfernen? Die Listen bleiben gespeichert.') && setzeEinstellungen({ token: undefined, tokenAblauf: undefined })}
        >
          Token entfernen
        </Button>
      </div>
    </>
  );
}

export default function MehrPage() {
  const daten = useDaten();
  const { ich } = useEinstellungen();
  const [toast, zeige] = useToast();
  const eingabe = useRef<HTMLInputElement>(null);
  const [import_, setImport] = useState<{ zustand: Zustand; claude: boolean; zeilen: VorschauZeile[]; neu: number; geaendert: number; geloescht: number } | null>(null);
  const [wechseln, setWechseln] = useState(false);
  const [bestaetigung, setBestaetigung] = useState('');

  const einlesen = async (f: File | undefined) => {
    if (!f) return;
    try {
      const datei = leseDateiMitKopf(await f.text());
      const claude = datei.von === 'claude';
      // Eine Datei von Claude gilt als neueste Fassung (Haken und eigene Punkte bleiben), siehe docs/IMPORT-FORMAT.md
      const zustand = claude ? claudeFassung(holeDaten(), datei.zustand, new Date().toISOString(), ich ?? 'philipp') : datei.zustand;
      const v = vorschau(zustand);
      const zeilen = vorschauZeilen(holeDaten(), v.zustand);
      if (!zeilen.length && (claude || v.neu + v.geaendert + v.geloescht === 0)) zeige('Alles schon auf dem neuesten Stand.');
      else setImport({ zustand, claude, zeilen, neu: v.neu, geaendert: v.geaendert, geloescht: v.geloescht });
    } catch (err) {
      zeige(err instanceof DateiFehler ? err.message : 'Die Datei konnte nicht gelesen werden.');
    } finally {
      if (eingabe.current) eingabe.current.value = '';
    }
  };

  const listen = daten.listen.filter((l) => !l.geloescht && (l.bereich === 'gemeinsam' || l.bereich === ich));
  return (
    <Page title="Mehr">
      <List>
        <Row title="🗄️ Archiv" to="/archiv" sub="Fertige Listen und Kategorien, zum Zurückholen oder Wiederverwenden" />
      </List>

      <Section title="Automatischer Abgleich" />
      <GithubAbgleich zeige={zeige} />

      <Section title="Datei (Sicherung oder Import von Claude)" />
      <Card kind="soft">
        <p style={{ marginTop: 0 }}>
          Als Datei teilen sichert den ganzen Stand. Beim Einlesen werden beide Stände zusammengeführt, nichts wird doppelt und eure Haken
          bleiben erhalten.
        </p>
        <div className="btn-row">
          <Button onClick={async () => zeige(await teilen(ich))}>Als Datei teilen</Button>
          <Button kind="secondary" onClick={() => eingabe.current?.click()}>
            Datei einlesen
          </Button>
        </div>
        <input ref={eingabe} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={(e) => einlesen(e.target.files?.[0])} />
      </Card>

      <Section title="Farben" />
      <div className="farben">
        {PERSONEN.map((p) => (
          <span key={p}>
            <span className="farbpunkt" style={{ background: FARBE[p] }} /> {NAME[p]}
          </span>
        ))}
        <span className="muted small">Linker Rand = wer den Punkt angelegt hat, Haken = wer ihn erledigt hat.</span>
      </div>

      <Section title="Info" />
      <List>
        <Row title="Listen (sichtbar)" right={String(listen.length)} />
        <Row title="Version" right={__APP_VERSION__} />
        <Row title="Auf diesem Handy" right={ich ? NAME[ich] : '–'} onClick={() => setWechseln(!wechseln)} />
      </List>
      {wechseln && ich ? (
        <Card kind="warn">
          {PERSONEN.filter((p) => p !== ich).map((p) => (
            <div key={p}>
              <p style={{ marginTop: 0 }}>
                Dieses Handy gehört <b>{NAME[ich]}</b>. Zum Wechseln bitte <b>{NAME[p]}</b> eintippen. Danach ist hier der private Bereich von {NAME[p]} zu
                sehen.
              </p>
              <TextField label={`Name eintippen: ${NAME[p]}`} value={bestaetigung} onChange={setBestaetigung} />
              <div className="btn-row">
                <Button
                  disabled={bestaetigung.trim().toLowerCase() !== NAME[p].toLowerCase()}
                  onClick={() => {
                    setzeEinstellungen({ ich: p });
                    setWechseln(false);
                    setBestaetigung('');
                  }}
                >
                  Wechseln zu {NAME[p]}
                </Button>
                <Button kind="secondary" onClick={() => (setWechseln(false), setBestaetigung(''))}>
                  Abbrechen
                </Button>
              </div>
            </div>
          ))}
        </Card>
      ) : null}
      <p className="muted small">
        Alle Daten bleiben auf euren Handys und im privaten Repo {REPO.name}. <Link to="/">Zur Startseite</Link>
      </p>

      <Sheet offen={!!import_} onClose={() => setImport(null)} titel="Datei einlesen">
        {import_ ? (
          <>
            <p style={{ marginTop: 0 }}>
              {import_.claude ? 'Neue Fassung von Claude. Eure Haken und selbst ergänzten Punkte bleiben erhalten. ' : ''}Das würde sich ändern:
            </p>
            <List>
              {import_.zeilen.slice(0, 12).map((z, i) => (
                <Row key={i} title={z.titel} sub={z.was === 'kategorie' ? 'Kategorie' : 'Liste'} right={<span className={`chip ${z.art === 'neu' ? '' : z.art === 'geloescht' ? 'red' : 'warn'}`}>{z.art === 'neu' ? 'neu' : z.art === 'geloescht' ? 'gelöscht' : 'geändert'}</span>} />
              ))}
              {import_.zeilen.length > 12 ? <Row title={`… und ${import_.zeilen.length - 12} weitere`} /> : null}
              {!import_.zeilen.length ? <Row title="Nur Kleinigkeiten (z. B. Haken)" /> : null}
            </List>
            <div className="btn-row" style={{ marginTop: 12 }}>
              <Button
                onClick={() => {
                  const e = uebernehmen(import_.zustand, 'datei');
                  setImport(null);
                  zeige(`Übernommen: ${e.neu} neu, ${e.geaendert} geändert.`);
                }}
              >
                Übernehmen
              </Button>
              <Button kind="secondary" onClick={() => setImport(null)}>
                Abbrechen
              </Button>
            </div>
          </>
        ) : null}
      </Sheet>
      {toast}
    </Page>
  );
}
