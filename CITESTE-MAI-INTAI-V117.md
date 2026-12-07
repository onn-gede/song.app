# SongApp v117 · 0.46.0

Optimizări de încărcare pentru desktop și mobil.

- Loginul afișează formularul fără să aștepte lista programelor publice.
- Pagina principală afișează salutul și accesul la bibliotecă după verificarea contului. Programul următor, statisticile și cele două liste se transmit independent, pe măsură ce datele sunt disponibile.
- Linkul public nu mai întârzie afișarea programului următor.
- Formularul complet de creare program (inclusiv calendarul) este descărcat la deschidere.
- Panoul de control al proiecției este descărcat doar când există o sesiune de proiecție. Ascultarea sesiunii și scurtăturile rămân active.
- Conținutul cu versete nu este inclus în pachetul inițial al paginilor care nu îl folosesc.

Loaderul de 4 secunde rămâne numai după login și după crearea cu succes a unui program, inclusiv crearea din pagina unei cântări. Navigarea normală nu pornește loaderul. Nu am introdus cache comun pentru date private și nu am redus verificările de acces.

## Instalare locală

Oprește serverul local cu Ctrl+C. Scriptul ACTUALIZEAZA-LOCAL-V117.ps1 creează o copie a surselor suprascrise în D:\Apps\SongApp-Backups, actualizează același folder, verifică și pornește aplicația. Nu creează un al doilea folder de aplicație. Aplică arhiva în folderul existent D:\Apps\song.app folosind comenzile furnizate în conversație. Nu șterge .env.local sau .git.

Rulează npm ci, apoi npm run validate și npm run local. Nu este necesar SQL nou dacă actualizările anterioare sunt deja aplicate. Importul de versuri pentru Tineri nu trebuie reaplicat.

## Verificare manuală

Verifică loginul (loader 4 secunde), pagina principală, crearea și anularea unui program, lista de cântări, scurtăturile Shift+F5 / Shift+F6 și controalele proiecției. Navigarea obișnuită trebuie să rămână fără loader cu versete.

Încărcarea pe secțiuni permite accesul mai devreme la conținut; viteza efectivă depinde și de conexiunea telefonului și de răspunsul serviciilor Netlify/Supabase. Nu sunt promise reduceri numerice fără măsurători în mediul live.

Publicarea se face separat, după confirmarea testului local.
