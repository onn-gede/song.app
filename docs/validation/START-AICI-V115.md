# Verificare v115 / 0.44.0 — 6 decembrie 2026

## Scenarii

- Prezentare pe dispozitiv tactil în același tab, cu navigare vizibilă înainte/înapoi; glisare și taste pentru vizualizarea curată.
- Font măsurat pe conținutul tuturor slide-urilor și pe dimensiunea reală a zonei disponibile; verificare dimensiune identică la trecerea de la o strofă scurtă la una cu nouă rânduri și încadrare în zonă.
- Proiecție separată fără butoane sau linkuri de control în conținut; indicatori de slide; comenzi la sursă și avansare exact cu o poziție.
- Păstrarea proiecției în timpul editării/salvării și recuperarea comenzilor după reîncărcarea paginii sursă.
- Viewer PDF real de două pagini, worker PDF.js, control de la sursă și proiecție fără toolbar. Este folosit modulul minificat din aceeași versiune PDF.js pentru compatibilitate Webpack; workerul are aceeași versiune. Nu se modifică dependențele sau documentele originale.
- Bară mobilă de salvare/întoarcere fără suprapunere între butoane, cu bara proiecției sau cu un badge de hosting simulat în aceeași poziție ca în capturi.
- Zero cereri către conector la montarea indicatorului; o cerere numai după apăsare explicită, urmată de starea activă.
- Bibliotecă guest: UI fără editare, titluri/numere/colecții/versuri și formular de căutare; ruta publică nu cere login, în timp ce ruta internă a cântărilor îl cere.
- În baza PostgreSQL temporară: căutare cu diacritice, după versuri și număr normalizat; numai cântări/colecții active; fără metadate interne; citirea directă a tabelului rămâne blocată pentru anon și scrierea nu este permisă. UPDATE-V115 este repetat și este verificată instalarea completă a schemei.

## Rezultatele verificării

Validarea funcțională din 6 decembrie a trecut: 141 de teste unitare și de integrare, verificarea TypeScript, ESLint, Prettier și buildul optimizat. În Chromium au trecut 20 de scenarii aplicabile; două execuții desktop ale scenariilor dedicate mobilului sunt omise intenționat. Auditul dependențelor a raportat zero vulnerabilități cunoscute.

La finalizarea pachetului, în 7 decembrie, a trecut și buildul de producție Webpack pe Linux, folosind aceeași opțiune de compilare aleasă pe Windows. Verificarea HTTP a buildului pornit confirmă: fixture-uri 404 chiar cu flagul de test activ, descărcări private 401 fără cont, biblioteca internă redirecționată la login și ruta publică guest fără redirecționare la login. Headerele de securitate sunt prezente. Trasarea buildului include PDF.js, pdf-parse și biblioteca nativă canvas. Nu s-au făcut cereri sau modificări în baza live.

## Limite ale verificării

Testele de interfață folosesc Chromium desktop și viewport/touch mobil, cu fixture-uri de dezvoltare. Testele SQL folosesc PGlite și schema proiectului; nu o copie a bazei live. Aceste verificări nu certifică Safari pe un iPhone fizic, autorizarea fizică a mai multor monitoare sau aplicația FreeShow de pe PC-ul bisericii.

Funcțiile publice noi sunt intenționat SECURITY DEFINER, cu câmpuri explicite și filtre pe colecțiile/cântările active. Nu se acordă anon acces larg la tabele. Rutele fixture rămân blocate în producție. Nici chei private, nici date live nu sunt incluse în arhivă.

Dimensiunea și familia fontului sunt controlabile pentru versurile text. Fonturile, titlurile și elementele deja încorporate în PPT/PDF-uri rămân cele din document. Badge-ul Netlify nu este șters și nu au fost schimbate setările hostingului: layoutul rezervă spațiu pentru el în paginile de lucru. Ecranul complet nativ al componentei afișează numai conținutul acesteia.

Referințe tehnice folosite pentru verificare: [funcții și privilegii Supabase](https://supabase.com/docs/guides/database/functions), [permisiunile browserului pentru aplicații locale](https://support.mozilla.org/en-US/kb/control-personal-device-local-network-permissions-firefox), [problema PDF.js/Webpack raportată upstream](https://github.com/vercel/next.js/issues/89177).
