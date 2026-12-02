import { useState, type ReactNode } from 'react';
import { NAME, type Person } from '../core/typen';
import { hatPin, neuerPin, pinGueltig, pinPruefen } from '../lib/pin';
import { entsperren, holeEinstellungen, pinSpeichern, setzeEinstellungen, useDaten, useEinstellungen, useEntsperrt } from '../store/store';
import { Button, Card, Page } from './ui';

/** Ziffernfeld für die PIN (numerische Tastatur, verdeckt). */
function PinFeld({ wert, onChange, onEnter, autoFocus }: { wert: string; onChange: (v: string) => void; onEnter?: () => void; autoFocus?: boolean }) {
  return (
    <input
      className="pin-feld"
      type="password"
      inputMode="numeric"
      autoComplete="off"
      maxLength={8}
      autoFocus={autoFocus}
      value={wert}
      placeholder="••••"
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
      onKeyDown={(e) => e.key === 'Enter' && onEnter?.()}
    />
  );
}

/** PIN neu festlegen (zweimal eingeben). */
export function PinFestlegen({ person, onFertig, onSpaeter }: { person: Person; onFertig: () => void; onSpaeter?: () => void }) {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [fehler, setFehler] = useState('');
  const speichern = async () => {
    if (!pinGueltig(a)) return setFehler('Bitte 4 bis 8 Ziffern.');
    if (a !== b) return setFehler('Die beiden Eingaben sind verschieden.');
    pinSpeichern(person, await neuerPin(a));
    entsperren(person);
    setzeEinstellungen({ pinGefragt: { ...holeEinstellungen().pinGefragt, [person]: true } });
    onFertig();
  };
  return (
    <div className="pin-box">
      <PinFeld wert={a} onChange={setA} autoFocus />
      <PinFeld wert={b} onChange={setB} onEnter={speichern} />
      <div className="muted small">Zweimal eingeben. 4 bis 8 Ziffern.</div>
      {fehler ? <div className="err">{fehler}</div> : null}
      <Button block onClick={speichern}>
        PIN für {NAME[person]} speichern
      </Button>
      {onSpaeter ? (
        <Button block kind="secondary" onClick={onSpaeter}>
          Später
        </Button>
      ) : null}
    </div>
  );
}

/** Einmalige Frage nach einer PIN, wenn sich eine Person zum ersten Mal auswählt. */
export function PinFrage({ person }: { person: Person }) {
  const spaeter = () => setzeEinstellungen({ pinGefragt: { ...holeEinstellungen().pinGefragt, [person]: true } });
  return (
    <div className="start">
      <h1>🔒 PIN für {NAME[person]}?</h1>
      <p>
        Die PIN schützt deinen privaten Bereich vor versehentlichem Hineinschauen. Sie gilt auf beiden Handys und lässt sich später in
        „Mehr“ ändern.
      </p>
      <PinFestlegen person={person} onFertig={() => undefined} onSpaeter={spaeter} />
    </div>
  );
}

/** Zeigt den Inhalt eines privaten Bereichs nur der richtigen Person und erst nach der PIN. */
export function PrivatSchutz({ bereich, children }: { bereich: string; children: ReactNode }) {
  const { ich } = useEinstellungen();
  const daten = useDaten();
  const offen = useEntsperrt();
  const [pin, setPin] = useState('');
  const [fehler, setFehler] = useState(false);
  if (bereich === 'gemeinsam') return <>{children}</>;
  if (bereich !== ich)
    return (
      <Page title="Privat" zurueck="/">
        <Card kind="soft">Dieser Bereich ist privat.</Card>
      </Page>
    );
  const eintrag = daten.pins[ich];
  if (!hatPin(eintrag) || offen[ich]) return <>{children}</>;
  const pruefen = async () => {
    if (await pinPruefen(pin, eintrag)) {
      entsperren(ich);
      setPin('');
    } else {
      setFehler(true);
      setPin('');
    }
  };
  return (
    <Page title={`🔒 ${NAME[ich]} privat`}>
      <div className="pin-box">
        <p>PIN eingeben</p>
        <PinFeld wert={pin} onChange={(v) => (setPin(v), setFehler(false))} onEnter={pruefen} autoFocus />
        {fehler ? <div className="err">Falsche PIN.</div> : null}
        <Button block onClick={pruefen} disabled={pin.length < 4}>
          Entsperren
        </Button>
        <div className="muted small">PIN vergessen? In „Mehr“ lässt sie sich zurücksetzen.</div>
      </div>
    </Page>
  );
}
