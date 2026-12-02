import { describe, expect, it } from 'vitest';
import { leseWeltreise } from './weltreise';

const speicher = (wert?: string) => ({ getItem: () => wert ?? null });

describe('Übernahme aus Weltreise', () => {
  it('liest Person und Token', () => {
    expect(leseWeltreise(speicher(JSON.stringify({ ich: 'franzi', token: ' github_pat_x ', tokenAblauf: '2027-12-01', letzterAbgleich: 'x' })))).toEqual({
      ich: 'franzi',
      token: 'github_pat_x',
      tokenAblauf: '2027-12-01',
    });
  });
  it('nichts da oder kaputt → undefined', () => {
    expect(leseWeltreise(speicher())).toBeUndefined();
    expect(leseWeltreise(speicher('{kaputt'))).toBeUndefined();
    expect(leseWeltreise(speicher(JSON.stringify({ ich: 'jemand' })))).toBeUndefined();
  });
});
