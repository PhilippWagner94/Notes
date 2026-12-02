import { useEffect, useState } from 'react';
import { HashRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { PinFrage } from './components/Pin';
import { Button, Card } from './components/ui';
import { FARBE, NAME, PERSONEN, type Person } from './core/typen';
import { leseWeltreise } from './lib/weltreise';
import ArchivPage from './features/archiv/ArchivPage';
import BereichPage from './features/bereich/BereichPage';
import KategoriePage from './features/bereich/KategoriePage';
import ListePage from './features/liste/ListePage';
import MehrPage from './features/mehr/MehrPage';
import StartPage from './features/start/StartPage';
import SuchePage from './features/suche/SuchePage';
import { setzeEinstellungen, useDaten, useEinstellungen } from './store/store';
import { jetztAbgleichen, starteAutoSync, tageBisAblauf, useSync } from './store/sync';

/** Beim ersten Öffnen: Wer benutzt dieses Handy? Wenn möglich alles aus Weltreise übernehmen. */
function Einrichtung() {
  const [weltreise] = useState(() => leseWeltreise());
  const waehle = (ich: Person, mitToken: boolean) => {
    setzeEinstellungen({ ich, ...(mitToken && weltreise?.token ? { token: weltreise.token, tokenAblauf: weltreise.tokenAblauf } : {}) });
    if (mitToken && weltreise?.token) void jetztAbgleichen();
  };
  return (
    <div className="start">
      <h1>📝 Notizen</h1>
      <p>Unsere gemeinsamen Listen und Notizen. Wer benutzt dieses Handy?</p>
      {weltreise?.ich ? (
        <Card kind="soft">
          <p style={{ marginTop: 0 }}>
            In der Weltreise-App bist du als <b>{NAME[weltreise.ich]}</b> eingerichtet{weltreise.token ? ', mit Abgleich' : ''}. Das kann ich
            übernehmen.
          </p>
          <Button block onClick={() => waehle(weltreise.ich!, true)}>
            Aus Weltreise übernehmen
          </Button>
        </Card>
      ) : null}
      {PERSONEN.map((p) => (
        <Button key={p} block kind={weltreise?.ich ? 'secondary' : undefined} onClick={() => waehle(p, !!weltreise?.token)}>
          <span className="farbpunkt" style={{ background: FARBE[p] }} /> Ich bin {NAME[p]}
        </Button>
      ))}
    </div>
  );
}

export default function App() {
  const { ich, token, tokenAblauf, pinGefragt, letzterAbgleich } = useEinstellungen();
  const daten = useDaten();
  const sync = useSync();
  useEffect(() => {
    if (ich) starteAutoSync();
  }, [ich]);
  if (!ich) return <Einrichtung />;
  // PIN-Frage erst nach dem ersten Abgleich, damit eine schon vorhandene PIN vom anderen Handy nicht überschrieben wird
  const ersterAbgleichLaeuft = !!token && (sync.status === 'laeuft' || sync.status === 'ok') && !letzterAbgleich;
  if (!daten.pins[ich] && !pinGefragt?.[ich]) {
    if (ersterAbgleichLaeuft) return <div className="start"><p>Lade euren gemeinsamen Stand …</p></div>;
    return <PinFrage person={ich} />;
  }
  const tage = tageBisAblauf(tokenAblauf);
  const warnung = sync.status === 'fehler' || (token && tage !== undefined && tage <= 30);
  const tabs = [
    { to: '/', ico: '🏠', label: 'Start', end: true },
    { to: '/b/gemeinsam', ico: '📋', label: 'Gemeinsam', end: false },
    { to: `/b/${ich}`, ico: '🔒', label: 'Privat', end: false },
    { to: '/suche', ico: '🔎', label: 'Suche', end: false },
    { to: '/mehr', ico: warnung ? '⚠️' : '⋯', label: 'Mehr', end: false },
  ];
  return (
    <HashRouter>
      <div className="app" style={{ ['--ich' as string]: FARBE[ich] }}>
        <Routes>
          <Route path="/" element={<StartPage />} />
          <Route path="/privat" element={<Navigate to={`/b/${ich}`} replace />} />
          <Route path="/b/:bereich" element={<BereichPage />} />
          <Route path="/k/:id" element={<KategoriePage />} />
          <Route path="/l/:id" element={<ListePage />} />
          <Route path="/suche" element={<SuchePage />} />
          <Route path="/archiv" element={<ArchivPage />} />
          <Route path="/mehr" element={<MehrPage />} />
          <Route path="*" element={<StartPage />} />
        </Routes>
        <nav className="nav">
          {tabs.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? 'active' : '')}>
              <span className="ico">{t.ico}</span>
              {t.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </HashRouter>
  );
}

