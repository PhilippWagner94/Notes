import { describe, expect, it } from 'vitest';
import { hatPin, neuerPin, pinGueltig, pinPruefen, pinZurueckgesetzt } from './pin';

describe('PIN', () => {
  it('nur 4 bis 8 Ziffern', () => {
    expect(pinGueltig('1234')).toBe(true);
    expect(pinGueltig('123')).toBe(false);
    expect(pinGueltig('12a4')).toBe(false);
  });

  it('speichert nur Hash und Salt, prüft richtig', async () => {
    const e = await neuerPin('2408');
    expect(JSON.stringify(e)).not.toContain('2408');
    expect(e.salt).toHaveLength(32);
    expect(await pinPruefen('2408', e)).toBe(true);
    expect(await pinPruefen('2409', e)).toBe(false);
    // gleicher PIN, anderes Salt → anderer Hash
    expect((await neuerPin('2408')).hash).not.toBe(e.hash);
  });

  it('ohne PIN oder nach Zurücksetzen ist alles offen', async () => {
    expect(await pinPruefen('', undefined)).toBe(true);
    const r = pinZurueckgesetzt('franzi');
    expect(hatPin(r)).toBe(false);
    expect(r.zurueckgesetztVon).toBe('franzi');
    expect(await pinPruefen('', r)).toBe(true);
  });
});
