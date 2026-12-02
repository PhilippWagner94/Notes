/** Datei über das Teilen-Menü des Handys weitergeben, sonst herunterladen. Liefert eine kurze Rückmeldung. */
export async function dateiTeilen(name: string, text: string, mime: string, titel: string): Promise<string> {
  const datei = new File([text], name, { type: mime });
  if (navigator.canShare?.({ files: [datei] })) {
    try {
      await navigator.share({ files: [datei], title: titel });
      return 'Geteilt.';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return '';
    }
  }
  const url = URL.createObjectURL(datei);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'Datei gespeichert.';
}

/** Dateiname ohne Sonderzeichen */
export const dateiName = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase() || 'termine';
