# Entwicklungsplan Speechineer × formcycle

Dec 11, 2026 · @Aicendence

## Ziel und Ergebnis

Bis Ende Januar 2027 steht eine Demo für die Stadt Heilbronn. Ein Adapter `speechineer-formcycle.js` füllt formcycle-Formulare per Sprache. Gezeigt wird er zweimal: live auf dem echten Formular der Stadt (ohne Eingriff) und eingebaut mit zwei Zeilen Code in einem Demo-Formular.

Die Botschaft an die Stadt: Speechineer lässt sich ohne XIMA, ohne Plugin-Installation auf dem Server und ohne Umbau der Formulare in formcycle integrieren.

**Lieferergebnisse**

- Adapter `speechineer-formcycle.js`: liest die Felder eines formcycle-Formulars, baut daraus ein Speechineer-Inline-Formular und trägt die erkannten Werte ein
- Chrome-Plugin als Hülle um denselben Adapter, für Formulare, die wir nicht verändern dürfen
- Demo-Formular „§ 45 StVO (Demo)“ im eigenen Explore-Konto, mit dem Adapter im JavaScript-Tab
- Demo-Drehbuch mit festen Diktat-Texten und einer Fallback-Aufnahme

**Nicht im Umfang**

- Formulare per Sprache bauen (Designer-Steuerung)
- Offline-App von formcycle
- Produktivbetrieb bei der Stadt (signierte Tokens, Datenschutz-Folgenabschätzung)
- Absenden echter Anträge auf `heilbronn.form.cloud`

## Ausgangslage

Die Stadt Heilbronn betreibt eine eigene formcycle-Cloud unter `heilbronn.form.cloud`, das Landratsamt Heilbronn nicht. Das Landratsamt verlinkt seine Online-Formulare auf `formulare.virtuelles-rathaus.de` (anderer Anbieter), dazu PDFs und ViBa-BW für Bauanträge. Ansprechpartner für die Demo ist deshalb die Stadt.

**formcycle-Formulare der Stadt Heilbronn (Auswahl)**

| Formular | Nutzergruppe | Eignung für die Demo |
| --- | --- | --- |
| [Verkehrsregelnde Maßnahmen nach § 45 StVO](https://heilbronn.form.cloud/formcycle/form/alias/1/verkehrsregelnde_Massnahmen/) | Baufirmen | Hauptbeispiel: 54 Felder, Daten, Auswahlfelder, Freitext |
| [Sondernutzungserlaubnis nach § 16 StrG](https://heilbronn.form.cloud/formcycle/form/provide/462/) | Baufirmen | Zweites Formular: zeigt, dass der Adapter generisch ist |
| [Wahlhelfermeldung](https://heilbronn.form.cloud/formcycle/form/provide/1180/) | Bürger | Kurzer Einstieg, sofort verständlich |
| [Beratungsanfrage Bauangelegenheiten](https://heilbronn.form.cloud/formcycle/form/provide/561/) | Bürger, Architekten | Freitextlastig |
| [Gelbe Tonne](https://heilbronn.form.cloud/formcycle/form/provide/465/) | Eigentümer, Hausverwaltungen | Viele Bedingungen, gut für Tests |
| [Benutzungsantrag Stadtarchiv](https://heilbronn.form.cloud/formcycle/form/alias/1/Benutzungsantrag/) | Forschende | Reserve |

**Technische Befunde aus der Analyse**

- Ausgefüllte Formulare haben eine offiziell dokumentierte JavaScript-Schnittstelle: jQuery, `$.xutil` und `XFC_METADATA`. Auf dem § 45-Formular sind alle drei aktiv.
- Feldnamen sind sprechend (`tf_AntragS_Strasse`, `tf_vMassnahme_Datum_Beginn`, `sel_Vbeschraenkung_Gehweg`). Beschriftungen hängen per `label for` am Feld.
- Jedes Formular hat im Designer einen eigenen JavaScript- und CSS-Tab. Dort läuft eigener Code ohne Mitwirkung von XIMA.
- Die Server-Sicherheitsregeln (Content Security Policy) begrenzen nur das Einbetten (`frame-ancestors`). Externe Skripte und Verbindungen zu Speechineer sind erlaubt, das Mikrofon ist nicht gesperrt.
- Die öffentliche REST-API kann Formulare und Vorgänge nur lesen. Befüllen geht nur im Browser.
- Im Designer ist jedes Formular intern ein JSON-Modell (Elementtypen wie `XTextField`, `XSelect` mit `name`, `label`, `datatype`, `required`, `options`). Diese Funktionen sind nicht dokumentiert und für den Adapter nicht nötig.
- formcycle hat einen eigenen „KI-Chat-Assistenten“ pro Formular und „Prompt-Verbindungen“. XIMA arbeitet also selbst an KI-Funktionen.

**Speechineer-SDK**

- Kern-Paket `@speechineer/js` funktioniert ohne Framework: `createClient()`, dann `client.speechToForm()`; Sitzungen haben `start()`, `stop()`, `end()`, `subscribe()`, `getState()`.
- Inline-Formulare werden im Code deklariert, mit den Feldtypen `text`, `textarea`, `integer`, `date`, `datetime`, `select`.
- Entwicklung: Workspace-`apiKey` plus `account`. Produktion: pro Nutzer serverseitig signiertes `token`.

Quellen: [formcycle JavaScript-Doku](https://docs.formcycle.eu/8.3.5/javascript/en/), [formcycle REST-API](https://help8.formcycle.eu/en/support/solutions/articles/103000398971-accessing-the-rest-api), [speechineer-js](https://github.com/Speechineer/speechineer-js), [Formulare Landkreis Heilbronn](https://www.landkreis-heilbronn.de/formulare-und-downloads.9.htm).

## Architektur

Ein einziger Adapter enthält die ganze Logik. Formular-Skript und Chrome-Plugin sind nur Hüllen, die ihn laden. So wird für die Demo nichts doppelt gebaut, und der Produktivweg ist derselbe Code.

&#91;embedded content: Architektur · ein Adapter, zwei Auslieferungswege\]

Der Scanner liest das Formular, der Mapper baut daraus das Speechineer-Schema, die Sitzung schickt Audio an Speechineer, und der Filler trägt die Werte zurück ins Formular.

**Module**

- **Scanner:** sucht alle sichtbaren, beschreibbaren Felder. Liest `name`, Beschriftung (`label for`), Hilfetext, Typ, Prüfregel, Pflichtfeld und Optionen. Beobachtet das Formular (MutationObserver) und meldet neu sichtbare Felder.
- **Schema-Mapper:** übersetzt jedes Feld in ein Inline-Feld des SDK (Regeln im Abschnitt Feld-Mapping). Hängt Format-Hinweise an (Datum TT.MM.JJJJ, PLZ fünfstellig).
- **Sitzung:** erzeugt den Client mit `createClient()`, startet `speechToForm()` mit dem Inline-Schema und abonniert die Werte. Zeigt einen schwebenden Mikrofon-Button mit Status (bereit, hört zu, verbindet, Fehler).
- **Filler:** setzt jeden Wert über die Formular-Schnittstelle, löst `input` und `change` aus, markiert das Feld kurz farbig und schützt vom Nutzer getippte Werte.

**Auslieferungswege**

| Weg | Wann | Einbau | Wer muss mitmachen |
| --- | --- | --- | --- |
| Formular-Skript | Demo Teil 2, später Produktion | Zwei Zeilen im JavaScript-Tab, später zentral für den Mandanten | Betreiber des Formulars |
| Chrome-Plugin | Demo Teil 1 auf dem echten Formular | Content-Script lädt den Adapter auf `*.form.cloud`-Formularen | niemand |
| formcycle-Server-Plugin | nach einem Pilot | Element „Sprachdiktat“ im Designer, Tokens vom Server | Betreiber, eventuell XIMA |

**Einbau im JavaScript-Tab (Zielbild)**

```js
import('https://cdn.speechineer.example/formcycle/v1.js')
  .then(sf => sf.init({ apiKey: 'DEV_KEY', account: 'heilbronn-demo', language: 'de' }));
```

Die CDN-Adresse ist ein Platzhalter. Der Adapter wird als einzelne ES-Modul-Datei gebaut und braucht außer dem SDK keine Abhängigkeiten, jQuery bringt formcycle mit.

**Anmeldung bei Speechineer**

- Demo: Entwicklungs-Schlüssel plus Account, nur im privaten Demo-Formular und im Plugin.
- Produktion: Der Adapter holt pro Sitzung ein signiertes Token von einem kleinen Token-Server. `init` nimmt dann statt `apiKey` eine Funktion `token()`.

## Feld-Mapping formcycle → Speechineer

Der Adapter baut das Schema aus der Seite, nicht aus dem Designer-Modell. So funktioniert er auf jedem veröffentlichten Formular, auch ohne Zugang zum Designer. Schlüssel ist immer der Feldname (`name`), Beschreibung ist die Beschriftung plus Hilfetext.

| formcycle-Feld (im Formular) | Erkennung | Speechineer-Typ | Eintragen |
| --- | --- | --- | --- |
| Eingabefeld, Text | `input[type=text]` | `text` | Wert setzen, `input` und `change` auslösen |
| Eingabefeld, Zahl | Prüfregel `integer`, `posinteger` | `integer` | wie Text |
| Eingabefeld, Datum | Prüfregel `dateDE` oder Datumsauswahl | `date` | als TT.MM.JJJJ formatieren |
| E-Mail, Telefon, PLZ | Prüfregel `email`, `phone`, `plzDE` | `text` mit Format-Hinweis | wie Text, vorher prüfen |
| Textarea | `textarea` | `textarea` | wie Text |
| Auswahl (Dropdown) | `select` | `select` mit Optionstexten | passende Option per `value` wählen |
| Optionsfelder | Gruppe `input[type=radio]` gleichen Namens | `select` | passendes Feld anklicken |
| Checkbox-Gruppe | Gruppe `input[type=checkbox]` | `select` je Option (ja/nein) | passende Felder anklicken |
| „Wiederholen“-Feld (z.B. E-Mail wiederholen) | Eigenschaft „gleich wie“ | kein eigenes Feld | Wert aus dem Ursprungsfeld kopieren |
| Einzelne Bestätigungs-Checkbox (Datenschutz, Kenntnisnahme) | eine Checkbox mit Rechtstext | nicht übergeben | bleibt bewusst manuell |
| Upload, Unterschrift, Captcha | `input[type=file]`, Widget-Klassen | nicht übergeben | überspringen |
| Wiederholbare Bereiche | Namen mit `_dyn_` | v1: nur erste Instanz | später: „weitere hinzufügen“ per Sprache |
| Versteckte oder gesperrte Felder | nicht sichtbar, `disabled`, `readonly` | nicht übergeben | nach jeder Eingabe neu scannen |

**Regeln für das Eintragen**

- Nach jedem Wert die Ereignisse auslösen, die formcycle erwartet. Nur dann laufen Bedingungen (`hiddenif`, `requiredif`), Formeln und die Pflichtfeldprüfung.
- Felder, die der Nutzer schon selbst ausgefüllt hat, werden nicht überschrieben. Ausnahme: Er korrigiert sie ausdrücklich per Sprache.
- Befüllte Felder bekommen kurz eine farbige Markierung, damit der Nutzer sieht, was die Sprache eingetragen hat.
- Nach einer Änderung, die neue Felder sichtbar macht (etwa „Gehwegsperrung: ja“), wird das Schema neu gebaut und die Sitzung läuft weiter.

## Arbeitspakete und Zeitplan

Die Demo braucht etwa 20 Personentage und ist ab dem 25. Januar 2027 vorführbar. Die Vorbereitung eines echten Piloten kostet danach weitere rund 8 Personentage. Alle Aufwände sind Schätzungen für eine Person mit JavaScript-Erfahrung.

&#91;embedded content: Zeitplan · Dezember 2026 bis Februar 2027\]

Gate vor dem Termin: Alle Abnahmekriterien (Abschnitt Tests) sind bis zum 22. Januar erfüllt, sonst wird der Termin verschoben.

| AP | Inhalt | Aufwand (PT) | Ergebnis |
| --- | --- | --- | --- |
| 0 Zugang und Durchstich | Speechineer-Workspace und Schlüssel, Repo, Testformular mit allen Elementtypen im Explore-Konto | 2 | Ein Diktat füllt ein Feld |
| 1 Scanner | Felder, Beschriftungen, Gruppen, Prüfregeln, Sichtbarkeit; MutationObserver | 3 | Feldliste für alle 4 Testformulare korrekt |
| 2 Schema-Mapper | Typ-Regeln, Format-Hinweise, Neuaufbau bei neuen Feldern | 2 | Inline-Schema je Formular |
| 3 Sitzung und UI | `createClient`, `speechToForm`, Mikrofon-Button, Status- und Fehleranzeige | 2 | Start, Stopp, Fehlermeldung |
| 4 Filler | Werte setzen, Ereignisse auslösen, Datum formatieren, Optionsfelder, „Wiederholen“-Felder, Schutz getippter Werte, Markierung | 3 | § 45-Formular wird korrekt befüllt |
| 5 Chrome-Plugin | Manifest V3, Content-Script für `*.form.cloud`, lädt den Adapter, Schlüssel in den Plugin-Einstellungen | 2 | Demo Teil 1 läuft auf dem echten Formular |
| 6 Demo-Formular | Gekürztes § 45-Formular (ca. 15 Felder) im Explore-Konto, als „Demo“ beschriftet, Adapter im JavaScript-Tab | 1 | Demo Teil 2 läuft, auch auf dem Handy |
| 7 Tests | Unit-Tests, Playwright mit festen Transkripten, Testmatrix | 3 | Abnahmekriterien erfüllt |
| 8 Drehbuch und Probe | Diktattexte, Fallback-Video, zwei Generalproben | 2 | Demo-Paket fertig |
| 9 Pilot-Vorbereitung (nach der Demo) | Token-Server, Auslieferung über CDN, Einbindung für den ganzen Mandanten, Datenschutz-Einseiter | 8 | Angebot für einen Pilot mit 2 bis 3 Formularen |

## Demo-Drehbuch Stadt Heilbronn

Die Demo dauert etwa 6 Minuten und zeigt in drei Teilen: es funktioniert auf euren Formularen, der Einbau ist trivial, und auch die Verwaltung intern profitiert. Alle Namen und Firmen im Diktat sind erfunden.

**Teil 1: Euer echtes Formular, unverändert (2 Minuten)**

1. Das echte § 45-Formular auf `heilbronn.form.cloud` öffnen. Satz: „Das ist euer Formular, so wie es heute online ist.“
2. Im Chrome-Plugin auf das Mikrofon klicken.
3. Diktat: „Muster Tiefbau GmbH, Industriestraße 5, 74076 Heilbronn. Ansprechpartner Max Beispiel, Telefon 07131 123456, max.beispiel@example.com. Baustelle Allee 12. Wir verlegen eine Wasserleitung vom 3. bis 14. März. Der Gehweg ist gesperrt, Umleitung über die gegenüberliegende Straßenseite, die Fahrbahn bleibt frei.“
4. Zeigen: Etwa 15 Felder sind ausgefüllt, „E-Mail wiederholen“ ist mit befüllt, die Umleitungsfelder für den Gehweg erscheinen und sind gefüllt.
5. Korrektur per Sprache: „Nein, bis zum 21. März.“ Das Enddatum ändert sich.
6. Nicht absenden. Satz: „Die Datenschutz-Bestätigung klickt weiterhin der Mensch.“

**Teil 2: So baut ihr es ein (2 Minuten)**

1. Explore-Konto öffnen, Formular „§ 45 StVO (Demo)“ im Designer zeigen.
2. JavaScript-Tab aufklappen: zwei Zeilen (Skript laden, `init` mit Schlüssel).
3. Satz: „Kein Server-Plugin, kein Eingriff von XIMA, keine Änderung an euren Feldern.“
4. Vorschau öffnen, auf dem Handy per QR-Code zeigen, kurzes Diktat.

**Teil 3: Sachbearbeitung am Telefon (1 Minute, optional)**

1. Im Postfach einen neuen Vorgang anlegen.
2. Rollenspiel: Eine Bürgerin ruft an, der Mitarbeiter diktiert parallel ein. Das Formular füllt sich während des Gesprächs.

**Abschluss (1 Minute)**

- Datenschutz in einem Satz: Verarbeitung in der EU, DSGVO-konform, keine Speicherung der Audiodaten (vorher mit Speechineer-Doku abgleichen).
- Angebot: Pilot mit 2 bis 3 Formularen, die Stadt wählt sie aus.

**Absicherung**

- Bildschirmaufnahme der kompletten Demo als Fallback, falls Netz oder Mikrofon versagen.
- Externes USB-Mikrofon mitbringen, Mikrofonfreigabe im Browser vorher erteilen.
- Diktattexte einmal pro Tag vor dem Termin durchlaufen lassen, weil sich das Live-Formular ändern kann.

## Tests und Abnahmekriterien

Die Demo ist freigegeben, wenn alle Kriterien unten auf dem echten § 45-Formular und im Demo-Formular erfüllt sind. Getestet wird ohne Absenden.

**Abnahmekriterien**

- [ ] Diktat aus dem Drehbuch füllt mindestens 14 von 15 erwarteten Feldern korrekt, in 5 von 5 Durchläufen
- [ ] Erster Wert erscheint spätestens 2 Sekunden nach dem Ende des Satzes
- [ ] Datumsfelder im Format TT.MM.JJJJ, Pflichtfeldprüfung meldet keinen Fehler
- [ ] Bedingte Felder (Umleitungsstrecke) erscheinen und werden in derselben Sitzung befüllt
- [ ] Korrektur per Sprache überschreibt genau ein Feld
- [ ] Vom Nutzer getippte Werte bleiben unverändert
- [ ] Datenschutz-Checkboxen, Uploads und Captcha bleiben unberührt
- [ ] Läuft in Chrome und Edge am Rechner sowie in Chrome auf Android und Safari auf iOS (Demo-Formular)
- [ ] Verweigerte Mikrofonfreigabe zeigt eine verständliche Meldung statt eines Fehlers in der Konsole
- [ ] Keine Fehler in der Browser-Konsole des Formulars

**Testmatrix**

| Formular | Was es prüft |
| --- | --- |
| § 45 StVO (live und Demo) | Hauptszenario, Bedingungen, Datumsbereiche |
| Sondernutzungserlaubnis | Generik: zweites Formular ohne Anpassung |
| Wahlhelfermeldung | Kurzes Formular, Geburtsdatum, Auswahl Geschlecht |
| Gelbe Tonne | Viele Bedingungen, Optionsfelder, Zahlenfelder |
| Leeres Formular im Explore-Konto | Alle Elementtypen einzeln (Text, Zahl, Datum, Auswahl, Optionsfeld, Checkbox, Textarea, Upload) |

**Automatisierung**

- Unit-Tests für Scanner und Mapping gegen gespeicherte HTML-Kopien der Testformulare
- Ein Playwright-Test pro Formular, der statt Audio ein festes Transkript über `textToForm` einspeist. So lässt sich die Befüllung ohne Mikrofon prüfen.

## Risiken und offene Fragen

Das größte Risiko ist nicht die Technik, sondern dass die Stadt die Live-Demo auf ihrem Formular als Eingriff empfindet. Deshalb wird dort nie abgesendet, und Teil 2 zeigt den sauberen Weg über den JavaScript-Tab.

| Risiko | Auswirkung | Gegenmaßnahme |
| --- | --- | --- |
| Stadt empfindet Live-Demo auf ihrem Formular als übergriffig | Gespräch kippt | Vorher ankündigen, nichts absenden, Teil 2 als eigentliche Lösung zeigen |
| Stadt ändert das § 45-Formular vor dem Termin | Diktat füllt falsche oder keine Felder | Adapter ist generisch; Drehbuch am Vortag testen; Demo-Formular als Fallback |
| Erkennungsqualität bei Adressen, Telefonnummern, Datumsbereichen | Falsche Werte vor Publikum | Beschreibungen und Format-Hinweise im Schema; feste Diktattexte; Korrektur per Sprache zeigen |
| Mikrofon in eingebetteten Formularen (iframe auf heilbronn.de) | `MICROPHONE_DENIED` | Formular direkt auf `heilbronn.form.cloud` zeigen; für Produktion `allow="microphone"` am iframe |
| Entwicklungs-Schlüssel im Formular-Code sichtbar | Missbrauch des Kontingents | Nur im privaten Demo-Formular; Schlüssel nach der Demo rotieren; Produktion mit signierten Tokens |
| Mehrfachauswahl im SDK unklar | Checkbox-Gruppen nicht abbildbar | Als einzelne Ja/Nein-Felder abbilden, bis geklärt |
| Datenschutzfragen der Stadt | Pilot verzögert sich | Einseiter vorbereiten: Hosting, Speicherdauer, Auftragsverarbeitung |
| formcycle-Update ändert die Seitenstruktur | Scanner findet Felder nicht | Nur dokumentierte Schnittstellen und Standard-HTML nutzen, keine Designer-Interna |

**Offene Fragen**

- [ ] Unterstützt `select` im Speechineer-SDK Mehrfachauswahl?
- [ ] Speichert Speechineer Audio oder Transkripte, und wie lange? (Satz für den Datenschutz-Teil)
- [ ] Bettet die Stadt ihre Formulare auf `heilbronn.de` per iframe ein oder verlinkt sie nur?
- [ ] Erlaubt `formcycle.cloud` eigene Server-Plugins pro Mandant? (relevant erst nach der Demo)
- [ ] Wer ist bei der Stadt Ansprechpartner: Digitalisierung, IT oder das Fachamt Straßenwesen?
- [ ] Liegen bei mehrseitigen formcycle-Formularen alle Seiten im DOM? (am Wasserversorgungs-Formular prüfen)

## Repo einrichten unter Windows

Das Repo liegt im Benutzerordner unter `%USERPROFILE%\dev\speechineer-formcycle` (also `C:\Users\<Benutzer>\dev\speechineer-formcycle`). Es wird mit Git versioniert und enthält diesen Plan als `docs\entwicklungsplan.md`. Alle Befehle laufen in PowerShell 7 (`pwsh`), nicht in der alten Windows PowerShell 5.1: Nur PowerShell 7 schreibt UTF-8 ohne BOM.

**1. Werkzeuge installieren (einmalig)**

```powershell
winget install --id Microsoft.PowerShell -e
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id GitHub.cli -e
winget install --id Microsoft.VisualStudioCode -e
```

Danach ein neues `pwsh`-Fenster öffnen und prüfen:

```powershell
git --version; node --version; npm --version; gh --version
```

**2. Ordner und Git-Repo anlegen**

```powershell
$repo = Join-Path $env:USERPROFILE 'dev\speechineer-formcycle'
New-Item -ItemType Directory -Path $repo -Force | Out-Null
Set-Location $repo
git init -b main
```

**3. Ordnerstruktur anlegen**

```powershell
'src\ui','extension','test\fixtures','test\unit','test\e2e','demo','docs' |
  ForEach-Object { New-Item -ItemType Directory -Path $_ -Force | Out-Null }
```

```text
speechineer-formcycle\
  src\            index.ts (init), scanner.ts, mapper.ts, session.ts, filler.ts
  src\ui\         mic-button.ts
  extension\      Chrome-Plugin (Manifest V3): manifest.json, content.js
  test\fixtures\  HTML-Kopien der Heilbronner Formulare
  test\unit\      Tests für Scanner, Mapper, Filler
  test\e2e\       Playwright-Tests mit festen Transkripten
  demo\           Export des Demo-Formulars aus formcycle (JSON)
  docs\           entwicklungsplan.md
```

**4. Node-Projekt und Abhängigkeiten**

```powershell
npm init -y
npm pkg set name=speechineer-formcycle type=module private=true
npm install @speechineer/js
npm install -D typescript esbuild vitest jsdom @playwright/test
npx tsc --init
npm pkg set scripts.build='esbuild src/index.ts --bundle --format=esm --minify --outfile=dist/speechineer-formcycle.js'
npm pkg set scripts.dev='esbuild src/index.ts --bundle --format=esm --outfile=dist/speechineer-formcycle.js --watch'
npm pkg set scripts.test='vitest run'
npm pkg set scripts.e2e='playwright test'
```

**5. Grunddateien anlegen**

```powershell
@'
node_modules/
dist/
.env
*.log
playwright-report/
test-results/
'@ | Set-Content .gitignore

'* text=auto eol=lf' | Set-Content .gitattributes

@'
SPEECHINEER_API_KEY=
SPEECHINEER_ACCOUNT=heilbronn-demo
'@ | Set-Content .env.example

'export function init(options: { apiKey?: string; account?: string; language?: string }) {}' |
  Set-Content src\index.ts
```

Der echte Schlüssel kommt in eine lokale `.env` (Kopie von `.env.example`) und wird nie eingecheckt.

**6. Plan und Agenten-Kontext ablegen**

- Dieses Dokument als Markdown exportieren und als `docs\entwicklungsplan.md` speichern.
- `README.md` mit Zweck, Setup (dieser Abschnitt) und den npm-Befehlen anlegen.
- `CLAUDE.md` für Coding-Agenten anlegen, mit diesem Inhalt:

```markdown
# speechineer-formcycle
Adapter, der formcycle-Formulare per Sprache mit Speechineer befüllt.
Plan und Regeln: docs/entwicklungsplan.md (Abschnitte Architektur, Feld-Mapping, Tests).
- Nur dokumentierte formcycle-Schnittstellen (Standard-HTML, jQuery, $.xutil), keine Designer-Interna.
- Nie auf heilbronn.form.cloud absenden.
- Keine Schlüssel im Code oder im Repo; .env nutzen.
- Build: npm run build, Tests: npm test und npm run e2e.
```

**7. Erster Commit und GitHub**

```powershell
npm run build
git add .
git commit -m 'Projektgerüst speechineer-formcycle'
gh auth login
gh repo create <org>/speechineer-formcycle --private --source . --remote origin --push
```

`<org>` durch die GitHub-Organisation von Speechineer ersetzen, oder weglassen für ein Repo im eigenen Konto. Das Repo bleibt privat.

**Prüfung:** `npm run build` erzeugt `dist\speechineer-formcycle.js`, `git status` zeigt keine offenen Änderungen, und das Repo ist auf GitHub sichtbar.

## Nächste Schritte

Diese Woche geht es um Zugang und den ersten Durchstich: ein Diktat füllt ein Feld im Explore-Testformular.

- [ ] Speechineer-Workspace „formcycle-Demo“ anlegen, Entwicklungs-Schlüssel und Account erzeugen
- [ ] Repo `speechineer-formcycle` anlegen nach Abschnitt „Repo einrichten unter Windows“
- [ ] Testformular im Explore-Konto mit allen Elementtypen bauen
- [ ] HTML-Kopien von § 45, Sondernutzung, Wahlhelfer und Gelbe Tonne für die Unit-Tests sichern
- [ ] Durchstich: Mikrofon an, „Vorname Max“, Feld gefüllt
- [ ] Offene Frage zur Mehrfachauswahl im SDK klären
- [ ] Ansprechpartner bei der Stadt Heilbronn recherchieren und Termin ab 25. Januar 2027 anfragen
