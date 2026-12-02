import { describe, expect, it } from 'vitest';
import { countdown, datumKurz, tageBis, vorWann } from './datum';

describe('Datum', () => {
  const jetzt = new Date(2026, 11, 2, 23, 30);
  it('Countdown in ganzen Tagen, auch spät abends', () => {
    expect(tageBis('2026-12-03', jetzt)).toBe(1);
    expect(countdown('2026-12-02', jetzt)).toBe('heute');
    expect(countdown('2026-12-03', jetzt)).toBe('morgen');
    expect(countdown('2027-02-05', jetzt)).toBe('noch 65 Tage');
    expect(countdown('2026-12-01', jetzt)).toBeUndefined();
  });
  it('Formate', () => {
    expect(datumKurz('2027-08-14')).toBe('14.08.2027');
    expect(vorWann(new Date(jetzt.getTime() - 5 * 60000).toISOString(), jetzt)).toBe('vor 5 Min.');
    expect(vorWann(undefined)).toBe('noch nie');
  });
});
