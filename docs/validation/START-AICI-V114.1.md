# Verificare v114.1 / 0.43.1 — 5 decembrie 2026

Corecție peste v114, după verificarea logului rulat pe Windows. Aplicația pornea, cele 139 de teste treceau, dar jurnalul de navigare repeta `Navigation audit unavailable`.

Cauza este confirmată în sursă: tabelul `activity_log_v48` are `occurred_at`, iar funcția nouă `record_navigation_v114` folosea `created_at`. Testele inițiale nu apelau această funcție direct. Corecția este într-o migrație nouă, fără rescrierea celei inițiale. UPDATE-V114 include acum ambele migrații și poate fi reaplicat peste v114.

## Rezultate

- Lint: zero erori, 210 avertismente istorice.
- TypeScript: trecut.
- Teste unitare și integrare: **140/140 trecute**. Testul nou verifică înregistrarea navigării, deduplicarea, normalizarea căii fără query string sensibil, reînregistrarea după expirarea ferestrei, separarea utilizatorilor, refuzul pentru inactive și grantul anonim revocat.
- Testele existente verifică și executarea repetată a UPDATE-V114 și instalarea completă a schemei.
- Build de producție cu **Webpack**: trecut; `module.createRequire failed parsing argument` nu mai apare. Nu s-a testat direct pe un sistem Windows în acest mediu; logul utilizatorului a identificat avertismentul, iar verificarea buildului s-a făcut pe Linux cu același compilator Webpack.
- Extragere PDF valid și refuz PDF invalid: trecute, inclusiv cu dependențele copiate din trasarea buildului. Bibliotecile native canvas sunt prezente în trasare.
- Cele 8 scenarii desktop/mobil trecute la v114 nu au fost reluate pentru acest hotfix: nu s-au modificat interfețele, navigarea client sau proiecția.

Nu s-a aplicat SQL pe baza live, nu s-a făcut push/deploy și nu se confirmă încă dispariția mesajului în mediul utilizatorului. După reaplicarea SQL-ului corectat, acesta trebuie verificat prin navigare și în Jurnal de activitate.

Instrucțiunile sunt în `CITESTE-MAI-INTAI-V114.1.md`. Limitările și configurările generale din raportul v114 rămân valabile.
