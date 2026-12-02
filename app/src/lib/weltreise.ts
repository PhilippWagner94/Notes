import type { Person } from '../core/typen';

// Beide Apps laufen unter philippwagner94.github.io und teilen sich den localStorage.
// Beim Einrichten können Token und „Ich bin“ deshalb aus der Weltreise-App übernommen werden.

export const KEY_WELTREISE = 'weltreise:einstellungen:v1';

export interface WeltreiseEinstellungen {
  ich?: Person;
  token?: string;
  tokenAblauf?: string;
}

export function leseWeltreise(speicher: Pick<Storage, 'getItem'> = localStorage): WeltreiseEinstellungen | undefined {
  try {
    const t = speicher.getItem(KEY_WELTREISE);
    if (!t) return undefined;
    const j = JSON.parse(t) as WeltreiseEinstellungen;
    const ich = j.ich === 'philipp' || j.ich === 'franzi' ? j.ich : undefined;
    const token = typeof j.token === 'string' && j.token.trim() ? j.token.trim() : undefined;
    if (!ich && !token) return undefined;
    return { ich, token, tokenAblauf: typeof j.tokenAblauf === 'string' ? j.tokenAblauf : undefined };
  } catch {
    return undefined;
  }
}
