import { describe, expect, it, vi } from 'vitest';

// localStorage gibt es in Node nicht: kleiner Ersatz, damit der Speicher wie im Browser arbeitet
vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
});
import { zusammenfuehren } from '../lib/merge';
import { holeDaten, listeAendern, listeAnlegen } from './store';

describe('Speicher: jede Änderung bekommt einen neuen Zeitstempel', () => {
  it('Notiztext kommt beim anderen Handy an (Fehler 03.12.2026)', async () => {
    const l = listeAnlegen({ bereich: 'gemeinsam', titel: 'WLAN', typ: 'notiz' });
    const vorher = structuredClone(holeDaten());
    await new Promise((r) => setTimeout(r, 5));
    // so speichert die Notiz-Ansicht: nur der Text ändert sich
    listeAendern(l.id, (x) => ({ ...x, text: 'Passwort: geheim' }));
    const nachher = holeDaten().listen.find((x) => x.id === l.id)!;
    expect(nachher.geaendert > l.geaendert).toBe(true);
    // das andere Handy hat noch den alten Stand und gleicht ab
    const beimAnderen = zusammenfuehren(vorher, holeDaten()).zustand.listen.find((x) => x.id === l.id)!;
    expect(beimAnderen.text).toBe('Passwort: geheim');
  });
});
