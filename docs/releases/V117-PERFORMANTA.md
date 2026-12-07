# V117 · Performanță desktop și mobil

## Schimbări

Pagina de login transmite formularul fără să aștepte lista programelor publice. După autentificare, pagina principală transmite separat programul următor, statisticile și cele două liste. Salutul și accesul la bibliotecă nu mai depind de aceste interogări. Linkul public al programului este transmis separat de cardul programului.

Formularul complet pentru program, calendarul său, interfața comenzilor proiecției și conținutul cu versete sunt încărcate la cerere. Verificarea sesiunii, abonarea la comenzile proiecției și scurtăturile rămân disponibile. Nu s-au introdus cache-uri comune pentru date autentificate sau reduceri ale verificărilor de acces.

Loaderul este pornit exclusiv de cookie-ul de login și de evenimentul emis după crearea cu succes a unui program. Termenul de închidere se păstrează la remontarea efectelor React. Încărcarea componentei cu versete are propria limită Suspense, astfel încât să nu blocheze afișarea cadrului loaderului. Focusul formularului este gestionat după deschiderea dialogului și restaurat după eliminarea sa din DOM.

## Validare

- 143 de teste automate de logică și integrare au trecut.
- Regresiile de browser acoperă navigarea, biblioteca publică, editarea, scurtăturile, proiecția și comenzile pe desktop și pe profil mobil Chromium.
- Teste suplimentare verifică deschiderea, anularea și redeschiderea formularului; durata reală de aproximativ 4 secunde a loaderului de login; absența acestuia la navigarea obișnuită.
- Build de producție Turbopack și verificare separată Webpack pentru calea de compilare folosită pe Windows.

Nu s-a măsurat încă latența reală Netlify/Supabase pe telefonul utilizatorului. Câștigul urmărit este afișarea mai devreme a conținutului util și reducerea codului necesar inițial; nu se promite un procent de accelerare. Testele Chromium cu profil mobil nu înlocuiesc verificarea pe iPhone/Android fizic.

Nu există migrare SQL nouă și nu s-a publicat automat această versiune.
