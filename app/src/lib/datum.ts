/** Tage von heute bis zu einem ISO-Datum (lokale Zeit, ganze Tage). */
export function tageBis(datum: string, jetzt = new Date()): number {
  const [y, m, d] = datum.split('-').map(Number);
  const ziel = new Date(y, m - 1, d).getTime();
  const heute = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate()).getTime();
  return Math.round((ziel - heute) / 86400000);
}

/** „heute“, „morgen“, „noch 12 Tage“; vorbei → undefined */
export function countdown(datum: string, jetzt = new Date()): string | undefined {
  const t = tageBis(datum, jetzt);
  if (t < 0) return undefined;
  if (t === 0) return 'heute';
  if (t === 1) return 'morgen';
  return `noch ${t} Tage`;
}

export function datumKurz(datum: string): string {
  const [y, m, d] = datum.split('-');
  return `${d}.${m}.${y}`;
}

/** „vor 5 Min.“ bzw. Datum mit Uhrzeit */
export function vorWann(iso?: string, jetzt = new Date()): string {
  if (!iso) return 'noch nie';
  const min = Math.round((jetzt.getTime() - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'gerade eben';
  if (min < 60) return `vor ${min} Min.`;
  return new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' Uhr';
}
