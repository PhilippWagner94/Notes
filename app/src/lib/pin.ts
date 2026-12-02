import type { PinEintrag, Person } from '../core/typen';

// PIN als Sichtschutz für den privaten Bereich (docs/KONZEPT.md Abschnitt 2).
// Gespeichert wird nur ein PBKDF2-Hash mit Salt, der mit abgeglichen wird.

const RUNDEN = 100_000;

function hex(b: ArrayBuffer | Uint8Array): string {
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

function ausHex(h: string): Uint8Array<ArrayBuffer> {
  const a = new Uint8Array(h.length / 2);
  for (let i = 0; i < a.length; i++) a[i] = parseInt(h.slice(2 * i, 2 * i + 2), 16);
  return a;
}

export const pinGueltig = (pin: string) => /^\d{4,8}$/.test(pin);

export async function pinHash(pin: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: ausHex(salt), iterations: RUNDEN }, key, 256);
  return hex(bits);
}

export async function neuerPin(pin: string, jetzt = new Date()): Promise<PinEintrag> {
  if (!pinGueltig(pin)) throw new Error('Die PIN muss 4 bis 8 Ziffern haben.');
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return { hash: await pinHash(pin, salt), salt, gesetzt: jetzt.toISOString() };
}

export async function pinPruefen(pin: string, e: PinEintrag | undefined): Promise<boolean> {
  if (!e || !e.hash) return true;
  return (await pinHash(pin, e.salt)) === e.hash;
}

/** Zurücksetzen: Eintrag ohne Hash, aber mit Zeitpunkt, damit es sich beim Abgleich durchsetzt. */
export function pinZurueckgesetzt(von: Person, jetzt = new Date()): PinEintrag {
  return { hash: '', salt: '', gesetzt: jetzt.toISOString(), zurueckgesetztVon: von };
}

export const hatPin = (e: PinEintrag | undefined) => !!e?.hash;

/** Wie lange der private Bereich nach dem Entsperren offen bleibt, während die App im Hintergrund ist. */
export const SPERRE_NACH_MS = 5 * 60_000;
