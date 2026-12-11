# speechineer-formcycle

Adapter `speechineer-formcycle.js`, der formcycle-Formulare per Sprache mit [Speechineer](https://speechineer.com) befüllt.
Er liest die Felder eines veröffentlichten Formulars, baut daraus ein Speechineer-Inline-Formular und trägt die erkannten Werte ein.

Ausgeliefert wird er auf zwei Wegen:

- **Formular-Skript:** zwei Zeilen im JavaScript-Tab des formcycle-Designers
- **Chrome-Plugin** (`extension/`): für Formulare, die wir nicht verändern dürfen

Plan, Feld-Mapping und Abnahmekriterien: [docs/entwicklungsplan.md](docs/entwicklungsplan.md).

## Setup

Voraussetzungen: Git, Node.js LTS (≥ 20).

```powershell
npm install
Copy-Item .env.example .env   # Schlüssel eintragen, .env wird nie eingecheckt
```

## Befehle

| Befehl | Zweck |
| --- | --- |
| `npm run build` | `dist/speechineer-formcycle.js` (ES-Modul, minifiziert) |
| `npm run dev` | wie build, unminifiziert mit Watch |
| `npm run typecheck` | TypeScript prüfen |
| `npm test` | Unit-Tests (Vitest, jsdom) |
| `npm run e2e` | Playwright-Tests mit festen Transkripten |

## Struktur

```text
src/            index.ts (init), scanner.ts, mapper.ts, session.ts, filler.ts
src/ui/         mic-button.ts
extension/      Chrome-Plugin (Manifest V3)
test/fixtures/  HTML-Kopien der Heilbronner Formulare
test/unit/      Tests für Scanner, Mapper, Filler
test/e2e/       Playwright-Tests
demo/           Export des Demo-Formulars aus formcycle (JSON)
docs/           entwicklungsplan.md
```

Regel: Auf `heilbronn.form.cloud` wird nie abgesendet.
