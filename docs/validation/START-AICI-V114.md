# Verificare v114 / 0.43.0

Pachet unic de performanță și securitate, bazat pe sursa publicată v113, commit `f59e34185fbba6805de748369212140121fc8140`. Nu au fost publicate schimbări și nu s-a executat SQL pe baza live.

## Rezultate — 5 decembrie 2026

- `npm audit --audit-level=moderate`: **0 vulnerabilități**.
- `npm run validate`: **trecut**, inclusiv lint fără erori (210 avertismente), Prettier, TypeScript, **139 teste** și build de producție. După completarea listei de fișiere incluse pentru workerul PDF, verificările configurației, TypeScript și buildul au fost repetate cu succes.
- `npm run test:e2e`: **8/8 trecute**, Chromium desktop și mobil. Rularea este serială pentru a evita concurența asupra focusului ferestrelor de proiecție și a serverului de dezvoltare.
- Server optimizat local: pagină recuperare parolă 200, bibliotecă privată redirecționată la login, endpoint versiune privat 401 pentru anon, cele trei rute de test 404 inclusiv cu variabila de test activată, antete CSP prezente.
- Worker PDF rulat separat numai cu dependențele copiate din trasarea buildului: extragere PDF valid și refuz PDF invalid **trecute**. Sunt incluse și pachetele native canvas necesare pe platforma de build; nu se presupune existența întregului `node_modules` de dezvoltare pe server.

## Acoperire

| Zonă                  | Intervenție                                                                              | Verificare                                                                                                                             |
| --------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Autorizare programe   | Trigger pentru creator/admin, inclusiv UPDATE direct și RPC vechi                        | Editor neproprietar refuzat, admin permis, editarea elementelor păstrată                                                               |
| Integritate versuri   | RPC atomic și token de concurență                                                        | Eșec forțat după DELETE face rollback complet; versiune veche refuzată; draft păstrat în formular                                      |
| Programări/bibliotecă | Filtrare SQL, istoric doar pentru pagina cerută când se poate, redare progresivă         | Teste de sortare, numărare, programări, filtre/Back și restaurarea unui rând îndepărtat                                                |
| Proiecție/public      | Versiuni mici, refresh doar la schimbare, recuperarea semnalului pierdut la inițializare | Schimbarea versurilor avansează versiunea; link privat nu dezvăluie versiune/conținut; salvare → proiecție, Shift+F5 și ESC în browser |
| Sesiuni/audit         | `getClaims()` verificat de SDK și profil activ separat; telemetrie după răspuns          | Verificări TypeScript/build, testele SQL pentru roluri; contract resetare parolă acceptat doar prin service role                       |
| Importuri             | Buget ZIP/PPTX și worker PDF                                                             | ZIP prea mare/invalid/expirat refuzat; numărare octeți reali; PDF valid extras și PDF invalid refuzat                                  |
| YouTube               | Buget durabil pe utilizator, cache comun și coalescență în instanță                      | A 13-a cerere/minut refuzată; anon refuzat; cereri identice reutilizate; eșecuri neținute în cache                                     |
| Backup/SQL            | Revizia tehnică nu produce diferențe de conținut; arhive vechi fără câmpul nou acceptate | Suita export/preview/restore; UPDATE-V114 repetat și instalare nouă din pachet                                                         |
| Bundle/CSS/CSP        | JSZip la utilizare, CSS intrare separat, reguli CSP suplimentare                         | Build; scenarii browser; antete verificate pe serverul local optimizat                                                                 |

## Limite și configurare

- Baza SongApp live nu este accesibilă prin conexiunea administrativă disponibilă aici. Testele SQL folosesc PostgreSQL PGlite temporar, construit din migrațiile proiectului. Nu reprezintă o inspecție a granturilor, RLS sau configurării Auth efectiv instalate în live.
- Testele Playwright rulează componentele reale în scenarii izolate de dezvoltare, cu o acțiune de salvare de test și fără credențiale live. Autorizarea și tranzacțiile reale sunt testate separat în SQL. Sunt acoperite viewporturi desktop și mobil Chromium; aceasta nu certifică toate browserele, telefoanele, ecranele sau FreeShow fizic.
- Rutele de test sunt blocate cu 404 în producție, chiar dacă variabila `SONGAPP_E2E_FIXTURES` ar fi setată accidental. Nu seta această variabilă pe Netlify.
- `getClaims()` verifică semnătura și expirarea JWT prin SDK. Cheile asimetrice permit verificarea locală cu JWKS în cache; proiectele cu chei vechi pot necesita verificare la Auth. Nu se folosește un JWT doar decodat. Profilul activ și rolul rămân citite din baza de date. Revocarea unei sesiuni poate depinde de expirarea JWT, conform mecanismului Supabase; dezactivarea profilului este verificată separat.
- CSP extinsă este **Report-Only**: regulile pentru scripturi, conexiuni și frame-uri raportează în consola browserului, fără să blocheze fluxuri care încă necesită verificare live. Nu există colector extern de rapoarte. Politica aplicată include `frame-ancestors`, `base-uri`, `object-src` și `form-action`. O CSP strictă cu nonce și eliminarea `unsafe-inline` rămâne condiționată de testarea fluxurilor reale, inclusiv Netlify și FreeShow.
- Import ZIP/PPTX: maximum 2.000 de intrări, 25 MB per intrare, 200 MB total decomprimat, 30 secunde pentru bugetul de parsare/decomprimare, maximum 500 slide-uri PPTX. Limitele sunt validate înaintea parsării directorului și pe octeții decomprimați efectiv. Importurile depășite cer împărțirea lotului.
- PDF: maximum 25 MB, 200 pagini, 1.000.000 caractere, 15 secunde; worker separat cu limite V8 de 128 MB old generation și 32 MB young generation. Aceste limite nu constituie o limită totală RSS a procesului sau a bufferelor native. Pachetul server include dependențele necesare workerului.
- Cache-ul YouTube comun se scrie doar prin cheia privată server `SUPABASE_SERVICE_ROLE_KEY` deja folosită de administrare. Fără ea, sugestiile pot funcționa cu cache în instanță și bugetul durabil, dar cache-ul comun nu se populează. Cheile nu sunt incluse în arhivă și nu se pun în variabile NEXT_PUBLIC.
- Nu sunt promise reduceri procentuale ale timpilor de încărcare: latențele reale, volumele de date și planurile SQL trebuie măsurate în proiectul live. Nu au fost adăugate indexuri speculative. Scriptul `V114-LIVE-READONLY.sql` permite verificări fără modificări de date.
- Lint are avertismente istorice, în principal tipuri `any`; acestea nu sunt prezentate ca fiind eliminate. Criteriul validării este zero erori de lint, împreună cu formatarea, TypeScript, teste și build trecute.

## Comenzi reproductibile

```powershell
npm ci
npm audit --audit-level=moderate
npm run validate
npx playwright install chromium
npm run test:e2e
```

Instrucțiunile de actualizare în același folder și SQL-ul unic necesar sunt în `CITESTE-MAI-INTAI-V114.md`.
