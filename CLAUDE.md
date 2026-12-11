# speechineer-formcycle
Adapter, der formcycle-Formulare per Sprache mit Speechineer befüllt.
Plan und Regeln: docs/entwicklungsplan.md (Abschnitte Architektur, Feld-Mapping, Tests).
- Nur dokumentierte formcycle-Schnittstellen (Standard-HTML, jQuery, $.xutil), keine Designer-Interna.
- Nie auf heilbronn.form.cloud absenden.
- Keine Schlüssel im Code oder im Repo; .env nutzen.
- Build: npm run build, Tests: npm test und npm run e2e.
- SDK `@speechineer/js` 0.9: `account` ist ein Objekt `{ key, pseudonym? }`, nicht ein String.
  Feldtypen über `FormField`: text, textarea, email, phone, url, integer, float, checkbox, select, multiselect, date, time, datetime, slider.
