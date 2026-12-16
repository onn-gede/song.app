# SongApp v120.4 · 0.49.4 · Esc și verificare fullscreen

Pachet complet peste v120.3, fără SQL nou.

Esc în ecranul principal închide proiecția și panoul de control. În fereastra proiectată rămâne activă închiderea la Esc/ieșirea din fullscreen.

Pornirea încearcă fullscreen prin API-ul browserului. Dacă apelul eșuează deși permisiunea automată este acordată, aplicația activează fereastra și reîncearcă o singură dată după 200 ms. Nu reîncearcă automat când permisiunea este neacordată. Succesul este confirmat prin document.fullscreenElement, nu prin simpla instalare a configurării.

Mesajele disting permisiunea neacordată, fereastra fără focus, problemele ecranului ales, browserul fără API și eșecul neidentificat. Aceste mesaje sunt indicii de diagnostic; un refuz general al browserului nu identifică întotdeauna o singură cauză.

În Setări → Configurare proiecție → Verifică acest browser se afișează și adresa exactă verificată. Configurarea este pentru un cont Windows și permisiunea trebuie să fie efectivă în profilul Chrome folosit. Conectorul FreeShow și instalarea aplicației ca PWA nu acordă prin ele însele fullscreen automat.

Pentru verificarea laptopului:

1. Deschide SongApp în Chrome, pe adresa folosită la proiecție.
2. Intră în Configurare proiecție și verifică permisiunea. Dacă este Neacordat, verifică asistentul Windows și chrome://policy.
3. Repornește complet Chrome folosind chrome://restart. Apoi verifică din nou aceeași adresă în același profil.
4. Fă testul final din asistent. Cu două ecrane, folosește Extindere și acordă separat permisiunea de administrare a ecranelor.
5. Dacă testul eșuează, trimite mesajul nou și adresa verificată. Nu este necesară reinstalarea repetată a conectorului FreeShow.

Actualizare: oprește aplicația cu Ctrl+C, extrage temporar arhiva și rulează ACTUALIZEAZA-LOCAL-V120.4.ps1. Folderul rămâne D:\Apps\song.app. Scriptul face backup fișierelor înlocuite, păstrează .env.local și .git, validează și pornește local, fără deploy.

În meniul aplicației, lângă statusul FreeShow, apare statusul configurării proiecției: verde dacă Chrome acordă fullscreen automat adresei curente, roșu dacă nu este acordat, gri dacă verificarea nu este disponibilă. Hover arată adresa și explicația. Click deschide asistentul. Nu verifică fișierele sau registrul Windows și nu pretinde că detectează instalarea; confirmă permisiunea efectivă. Se reverifică la revenirea în fereastră și la schimbarea permisiunii, fără sondare localhost sau acces la rețea.

Verificări: teste Chromium pentru fullscreen real permis/refuzat, navigare și închidere cu Esc, asistent desktop/mobil și indicatorul de permisiune. Un eșec inițial simulat al apelului fullscreen este urmat de o singură reîncercare prin API-ul real, cu succes confirmat. Compilarea Webpack cu TypeScript și lint pe fișierele schimbate au trecut. Nu s-au verificat registrul Windows sau ecranele fizice ale laptopului utilizatorului.
