# SongApp v120.3 · 0.49.3 · Previzualizare sincronizată

Pachet complet peste v120.2. Nu necesită SQL nou.

Previzualizarea folosește dimensiunile zonei de text și fontul efectiv din fereastra proiectată. Imaginea este scalată proporțional, fără recalcularea independentă a fontului. A− și A+ modifică textul proiectat și previzualizarea împreună. Schimbarea slide-ului, actualizarea versurilor și redimensionarea zonei proiectate se transmit către ecranul principal.

Lângă miniatură apare slide-ul curent / total. Săgețile stânga/dreapta din ecranul principal controlează proiecția. Nu intervin în câmpuri de editare, selectoare sau dialoguri. Nu dublează comenzile existente din pagina de prezentare.

Oprește aplicația cu Ctrl+C. Extrage temporar arhiva și rulează ACTUALIZEAZA-LOCAL-V120.3.ps1. Aplicația rămâne în D:\Apps\song.app. Scriptul face backup fișierelor înlocuite, păstrează .env.local și .git, validează și pornește local, fără publicare.

Verificări: șase teste Chromium desktop/mobil trecute, pentru sincronizarea textului după editare, navigarea din comenzi și taste, indicatorul de slide, schimbarea dimensiunii fontului și protejarea câmpurilor de editare. Lint pe fișierele schimbate și compilarea Webpack de producție cu TypeScript au trecut. Nu este test fizic pe Windows sau pe telefoane.
