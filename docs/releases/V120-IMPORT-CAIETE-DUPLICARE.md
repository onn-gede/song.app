# v120 · Import, caiete de Cor, duplicare secțiuni

Versiune aplicație: 0.49.0. Actualizare SQL necesară: `supabase/updates/UPDATE-V120.sql`, pe proiectul SongApp existent.

## Comportament

- ⧉ duplică o secțiune de versuri imediat sub original, păstrând textul, tipul și eticheta. Copia are identitate de editor independentă. Se aplică editorului de versuri și previzualizării de import.
- Importul public păstrează țintele reale ale redirecționărilor și identitatea canonică separat. Recunoaște containere suplimentare de versuri/poezii, secțiuni DOM, text simplu și codificări de text. Limitele de dimensiune/timp și validarea adreselor publice/DNS rămân active.
- Importul din text afișează direct colecția și numărul. Caietul este separat de numărul cântării și disponibil pentru Cor, cu sugestii din caietele deja folosite la import.
- Numerotarea și suprascrierea sunt limitate la colecție/caiet; numerele pot fi alfanumerice. Mutarea în alt caiet păstrează ID-ul apartenenței la colecție. Migrarea nu atribuie caiete datelor existente și nu rescrie istoricul.

## Validare

- `npm run validate`: trecut. 149 teste de logică/bază de date și utilitare; format, TypeScript, lint fără erori și compilare Turbopack reușite. Lint raportează 205 avertismente, fără blocare.
- Chromium desktop/mobil: 53 teste distincte trecute, 7 excluse în funcție de platformă. Două eșecuri inițiale ale selectorului de test pentru colecție au fost corectate folosind rolul accesibil al câmpului; suita de import a trecut apoi integral (6/6).
- `npm run build -- --webpack`: verificată separat pentru motorul folosit implicit pe Windows.
- HTML-ul real redus al exemplului Melodia este fixture: șase secțiuni, câte patru rânduri, fără acorduri, titlu de antet sau vizualizarea ascunsă duplicată. Spațiile sursei sunt păstrate, fără reformatare în interiorul fixture-ului.
- Migrarea și pachetele INSTALL/UPDATE au fost executate în baza izolată de test. Importurile în caiete diferite, respingerea duplicatelor, rollback-ul, supra­scrierea țintită, referințele programelor și permisiunile guest sunt acoperite.

Nu s-au executat migrări sau importuri în baza reală. Nu s-a testat pe un telefon fizic sau pe Windows. Paginile protejate, cu CAPTCHA, autentificare sau versuri doar în imagini pot necesita import manual din text.
