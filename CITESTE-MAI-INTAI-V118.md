# SongApp v118 · 0.47.0

Optimizare suplimentară la deschiderea ecranului de intrare și decor de Nașterea Domnului Isus.

## Încărcare

- Clientul de date al listei programelor publice este descărcat numai când utilizatorul apasă Reîncearcă; afișarea inițială folosește datele deja primite de la server.
- Linkul către biblioteca pentru vizitatori nu mai preîncarcă automat pagina și componentele ei de pe login.
- Iconițele noi, cu nume care includ versiunea, pot fi refolosite din cache fără revalidare la fiecare deschidere.
- Se păstrează optimizările v117: încărcare pe secțiuni, formulare la cerere și loader doar după login sau creare de program.

## Aspect

Iconița păstrează simbolul muzical și are beculețe aurii. În login, meniu și antet apar decoruri SVG mici cu steaua, staulul și ieslea. Nu există animații, Moș Crăciun sau brazi. Decorul este ascuns la print și nu este afișat pe ecranul de proiecție.

Pe iPhone, o iconiță deja adăugată pe ecranul principal poate rămâne în memoria sistemului. Dacă nu se schimbă după publicare, elimină doar scurtătura și adaugă din nou aplicația pe ecranul principal. Nu este necesar să ștergi datele browserului.

## Instalare

Oprește aplicația cu Ctrl+C. Rulează scriptul ACTUALIZEAZA-LOCAL-V118.ps1 din arhiva extrasă temporar, folosind comenzile din conversație. Face backup surselor suprascrise în D:\Apps\SongApp-Backups și actualizează același D:\Apps\song.app. Păstrează .env.local și .git.

Nu există SQL nou, nu se reaplică importul versurilor și nu se introduce un mod offline. Publicarea rămâne separată, după verificarea locală.

Măsurătorile din raport sunt simulări de browser Chromium/Pixel 7 și WebKit/iPhone 13 într-un mediu de laborator. Nu sunt măsurători efectuate pe telefoanele fizice ale utilizatorului. Timpii site-ului live includ rețeaua și proxy-ul mediului de test; comparația codului înainte/după este separată, cu același server local și același compilator Webpack.
