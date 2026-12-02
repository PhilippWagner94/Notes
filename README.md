# Notizen

Gemeinsame Listen- und Notizen-App (PWA) für Philipp und Franzi: Checklisten, Notizen, später Einkaufsliste, Vergleiche und Merklisten, dazu je ein privater Bereich mit PIN. Abgleich über das private Repo `Apps_privat`, ohne eigenen Server.

**App:** https://philippwagner94.github.io/Notes/ → im Browser öffnen und „Zum Home-Bildschirm“ hinzufügen.

## Einrichten
1. App öffnen, „Ich bin …“ wählen (oder aus Weltreise übernehmen, wenn sie im selben Browser eingerichtet ist).
2. PIN für den privaten Bereich festlegen oder „Später“.
3. Mehr › Automatischer Abgleich: denselben Token wie in Weltreise einfügen (fine-grained, nur `Apps_privat`, Contents „Read and write“).

## Entwicklung
```
cd app
npm install
npm run dev     # lokal
npm test        # Vitest
npm run build
```
Jeder Push auf `main` testet, baut und veröffentlicht über GitHub Actions (Pages-Quelle: „GitHub Actions“).

Doku: [Konzept](docs/KONZEPT.md) · [Projekt-Backup](docs/PROJEKT-BACKUP.md)
