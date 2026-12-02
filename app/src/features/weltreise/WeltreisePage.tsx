import { useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button, Card, Page, SelectField } from '../../components/ui';
import { KATEGORIE_VORLAGEN, listenVorlage } from '../../data/vorlagen';
import { kategorienIn, listenUnter } from '../../lib/listen';
import { aehnlicheKategorie, FESTE_TAGE, kategorieZumWunsch, ortFuerAusflug, passendeListe, zielFuer } from '../../lib/verknuepfung';
import { holeDaten, kategorieAendern, kategorieAusVorlageAnlegen, listeAusVorlageAnlegen, listeSetzen, useDaten } from '../../store/store';

// Einstieg aus der Weltreise-App, siehe docs/VERBINDUNG-WELTREISE.md
//   #/weltreise/<reiseId>                 → Kategorie der Reise
//   #/weltreise/<reiseId>/<tagId>         → Checkliste des Tages (oder „vorbereitung“, „packliste“)
//   Parameter: reise=<Reisetitel>, titel=<Listentitel>, kreuzfahrt=1

const LISTEN_VORLAGE: Record<string, string> = { vorbereitung: 'urlaub-vorbereitung', packliste: 'packliste' };

function reiseAnlegen(reiseId: string, name: string, kreuzfahrt: boolean): string {
  const v = KATEGORIE_VORLAGEN.find((k) => k.id === (kreuzfahrt ? 'kreuzfahrt' : 'reise'))!;
  return kategorieAusVorlageAnlegen(v, { bereich: 'gemeinsam', name, verknuepfung: { app: 'weltreise', reiseId } });
}

export function WeltreisePage() {
  const { reiseId = '', tagId } = useParams();
  const [q] = useSearchParams();
  const z = useDaten();
  const nav = useNavigate();
  const [vorhandene, setVorhandene] = useState('');
  const reiseTitel = q.get('reise') ?? 'Reise';
  const titel = q.get('titel') ?? (tagId === 'packliste' ? 'Packliste' : tagId === 'vorbereitung' ? 'Vorbereitung' : 'Ausflug');
  const kreuzfahrt = q.get('kreuzfahrt') === '1';
  const ziel = zielFuer(z, reiseId, tagId);

  if (ziel.art === 'liste') return <Navigate to={`/l/${ziel.id}`} replace />;
  if (ziel.art === 'kategorie') return <Navigate to={`/k/${ziel.id}`} replace />;

  const ohneVerknuepfung = kategorienIn(z, 'gemeinsam').filter((k) => !k.verknuepfung?.reiseId);
  // Passt eine vorhandene Kategorie bzw. Liste? (z. B. ältere Importfassung ohne Verknüpfung) → verbinden statt doppelt anlegen
  const katVorschlag = !ziel.kategorie ? aehnlicheKategorie(z, reiseTitel) : undefined;
  const listeVorschlag = ziel.kategorie && tagId ? passendeListe(z, ziel.kategorie, titel) : undefined;
  const offeneListen = ziel.kategorie && tagId ? listenUnter(z, ziel.kategorie.id).filter((l) => !l.verknuepfung?.tagId) : [];

  const anlegen = () => {
    const reiseKat = ziel.kategorie?.id ?? reiseAnlegen(reiseId, reiseTitel, kreuzfahrt);
    if (!tagId) return nav(`/k/${reiseKat}`, { replace: true });
    // Vorlagen legen Vorbereitung und Packliste schon an: dann nur verknüpfen
    const d = holeDaten();
    const kat = d.kategorien.find((k) => k.id === reiseKat)!;
    const fest = (FESTE_TAGE as readonly string[]).includes(tagId);
    const vorhanden = fest ? d.listen.find((l) => !l.geloescht && l.kategorieId === reiseKat && l.vorlage === LISTEN_VORLAGE[tagId] && !l.verknuepfung) : undefined;
    if (vorhanden) return listeVerbinden(vorhanden.id);
    const ort = fest ? reiseKat : ortFuerAusflug(d, kat);
    const v = listenVorlage(LISTEN_VORLAGE[tagId] ?? 'ausflug')!;
    const l = listeAusVorlageAnlegen(v, { bereich: 'gemeinsam', kategorieId: ort, titel, verknuepfung: { app: 'weltreise', reiseId, tagId } });
    nav(`/l/${l.id}`, { replace: true });
  };
  const listeVerbinden = (id: string) => {
    listeSetzen(id, { verknuepfung: { app: 'weltreise', reiseId, tagId } });
    nav(`/l/${id}`, { replace: true });
  };
  const kategorieVerbinden = (id: string) => {
    kategorieAendern(id, { verknuepfung: { app: 'weltreise', reiseId } });
    setVorhandene('');
  };

  return (
    <Page title="🌍 Aus Weltreise" zurueck="/">
      {katVorschlag ? (
        <>
          <Card kind="soft">
            Gehört die Reise <b>{reiseTitel}</b> zu eurer Kategorie <b>{katVorschlag.name}</b>? Dann einmal verbinden, danach finden alle Links aus
            Weltreise den richtigen Platz.
          </Card>
          <Button block onClick={() => kategorieVerbinden(katVorschlag.id)}>
            Mit „{katVorschlag.name}“ verbinden
          </Button>
        </>
      ) : listeVorschlag ? (
        <>
          <Card kind="soft">
            Ist <b>{listeVorschlag.titel}</b> die Checkliste für <b>{titel}</b>?
          </Card>
          <Button block onClick={() => listeVerbinden(listeVorschlag.id)}>
            Ja, verbinden
          </Button>
        </>
      ) : (
        <Card kind="soft">
          {tagId ? (
            <>
              Für <b>{titel}</b> gibt es hier noch keine Checkliste.
              {ziel.kategorie ? ` Sie kommt in „${ziel.kategorie.name}“.` : ` Dabei wird auch die Kategorie „${reiseTitel}“ angelegt.`}
            </>
          ) : (
            <>
              Für die Reise <b>{reiseTitel}</b> gibt es hier noch keine Kategorie.
            </>
          )}
        </Card>
      )}
      <Button block kind={katVorschlag || listeVorschlag ? 'secondary' : undefined} onClick={anlegen}>
        {katVorschlag ? `Nein, neue Kategorie „${reiseTitel}“ anlegen` : tagId ? `${listeVorschlag ? 'Nein, neue ' : ''}Checkliste „${titel}“ anlegen` : `Kategorie „${reiseTitel}“ anlegen`}
      </Button>
      {!ziel.kategorie && ohneVerknuepfung.length ? (
        <>
          <p className="muted small">Oder eine andere vorhandene Kategorie mit dieser Reise verbinden:</p>
          <SelectField
            label="Vorhandene Kategorie"
            value={vorhandene}
            onChange={setVorhandene}
            options={[{ value: '', label: '– wählen –' }, ...ohneVerknuepfung.map((k) => ({ value: k.id, label: `${k.emoji ?? '📁'} ${k.name}` }))]}
          />
          <Button kind="secondary" block disabled={!vorhandene} onClick={() => kategorieVerbinden(vorhandene)}>
            Verbinden
          </Button>
        </>
      ) : null}
      {offeneListen.length ? (
        <>
          <p className="muted small">Oder eine andere Liste aus „{ziel.kategorie!.name}“ verbinden:</p>
          <SelectField
            label="Vorhandene Liste"
            value={vorhandene}
            onChange={setVorhandene}
            options={[{ value: '', label: '– wählen –' }, ...offeneListen.map((l) => ({ value: l.id, label: `${l.emoji ?? '☑️'} ${l.titel}` }))]}
          />
          <Button kind="secondary" block disabled={!vorhandene} onClick={() => listeVerbinden(vorhandene)}>
            Verbinden
          </Button>
        </>
      ) : null}
    </Page>
  );
}

/** #/neu?vorlage=reise|kreuzfahrt&titel=<Ziel>&wunsch=<wunschId> – „In Notizen planen“ bei einem ❤️ Match */
export function NeuAusWunschPage() {
  const [q] = useSearchParams();
  const z = useDaten();
  const nav = useNavigate();
  const wunsch = q.get('wunsch') ?? undefined;
  const titel = q.get('titel') ?? 'Neue Reise';
  const v = KATEGORIE_VORLAGEN.find((k) => k.id === (q.get('vorlage') ?? 'reise')) ?? KATEGORIE_VORLAGEN[0];
  const da = wunsch ? kategorieZumWunsch(z, wunsch) : undefined;
  if (da) return <Navigate to={`/k/${da.id}`} replace />;
  return (
    <Page title="❤️ Reise planen" zurueck="/">
      <Card kind="soft">
        Neue Kategorie <b>{titel}</b> mit der Vorlage „{v.name}“ ({v.beschreibung}) anlegen?
      </Card>
      <Button
        block
        onClick={() => {
          const id = kategorieAusVorlageAnlegen(v, { bereich: 'gemeinsam', name: titel, ...(wunsch ? { verknuepfung: { app: 'weltreise', wunschId: wunsch } } : {}) });
          nav(`/k/${id}`, { replace: true });
        }}
      >
        Anlegen
      </Button>
    </Page>
  );
}
