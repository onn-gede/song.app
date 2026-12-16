# SongApp v120.2 · 0.49.2 · Previzualizare pe ecranul de control

Pachet complet peste v120.1. Nu necesită SQL nou dacă v120.1 funcționează deja local.

La pornirea proiecției versurilor, ecranul principal afișează un dreptunghi negru cu textul slide-ului proiectat, lângă comenzile existente. Previzualizarea se actualizează la navigare, în modul integral sau 2×2, și după salvarea versurilor în editor. Datele vin din fereastra proiectată, prin aceeași conexiune locală a comenzilor; nu se fac cereri suplimentare către baza de date pentru previzualizare. Textul previzualizării nu se salvează în sessionStorage.

Pe mobil, previzualizarea este deasupra comenzilor; panoul se poate derula dacă spațiul este mic. Închiderea proiecției închide și panoul de control. Previzualizarea se aplică versurilor text; nu reprezintă o captură a prezentărilor PDF/PPT originale.

Oprește aplicația cu Ctrl+C. Extrage temporar arhiva nouă și rulează ACTUALIZEAZA-LOCAL-V120.2.ps1. Aplicația rămâne în D:\Apps\song.app. Scriptul face backup fișierelor înlocuite, păstrează .env.local și .git, validează și pornește aplicația locală. Nu publică aplicația.

Verificări: teste Chromium desktop/mobil pentru navigarea sincronizată cu fereastra proiectată, păstrarea textului doar în memoria sesiunii și închiderea panoului. Testele editorului au verificat și actualizarea previzualizării după salvarea versurilor. Formatul și lint pentru fișierele schimbate au trecut. Compilarea de producție Webpack verifică și TypeScript. Nu este test fizic pe Windows, iPhone sau Android.
