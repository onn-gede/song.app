# SongApp v120.1 · 0.49.1 · Butoane și import de pe linkuri

Acesta este pachetul complet care înlocuiește v120. Dacă nu ai rulat v120, folosește direct această arhivă. Păstrează aplicația în **D:\Apps\song.app**.

## Corecții

- Cele cinci acțiuni ale unei secțiuni de versuri (duplicare, sus, jos, adăugare, ștergere) au un rând propriu în interiorul chenarului, pe desktop și mobil. Include duplicarea din v120.
- În program, butoanele de mutare/backup/editare/ștergere au spațiu rezervat. Pe mobil sunt sub informațiile cântării, aliniate la dreapta, cel mult două rânduri. Nu ocupă același spațiu cu tagurile.
- Mânerul de drag-and-drop are o coloană proprie, mai lată decât înainte. Titlul și observațiile momentelor au spațiu separat, fără numerotare.
- Tagul structurii nu mai apare în rândul cântării, nici în programul public. Structura salvată și editorul ei rămân disponibile prin editarea piesei/solistului și a observațiilor.
- Citirea/adăugarea de pe linkuri întoarce mesaje explicite pentru erorile previzibile, în loc de un mesaj React #441 în producție. Linkul și textul din preview rămân disponibile pentru reîncercare. Detaliile interne neprevăzute nu sunt expuse browserului.
- Importul îmbunătățit Melodia, numărul vizibil la import text și caietele pentru Cor sunt incluse integral din v120. Exemplul Melodia din HTML-ul real are S1, R, S2, R, S3, R, fără acorduri sau vizualizări duplicate. O sursă care blochează cererile de pe server poate necesita import manual; acest caz este afișat explicit.

- Print/PDF compact: fiecare cântare afișează numai poziția în program, numărul cântării din colecție și titlul. Momentele au doar titlul, fără numere. Titlurile lungi se pot continua pentru a nu fi tăiate.

## Actualizare

1. Oprește aplicația locală cu Ctrl+C.
2. Descarcă arhiva v120.1 și extrage-o temporar cu comenzile din conversație.
3. Rulează **supabase/updates/UPDATE-V120.sql** în **SQL Editor din proiectul Supabase SongApp**, dacă nu ai rulat deja acest update. Nu este SQL suplimentar față de v120. Nu folosi INSTALL-NEW.sql pe baza existentă.
4. După succesul SQL, rulează **ACTUALIZEAZA-LOCAL-V120.1.ps1** din arhiva temporară. Scriptul face backup fișierelor înlocuite, păstrează .env.local și .git, validează și pornește local.
5. Verifică butoanele și importul Melodia în varianta locală. Publicarea se face după confirmarea ta.

Dacă local și live folosesc același proiect Supabase, actualizarea SQL se aplică aceleiași baze. Ea nu reimportă cântări, nu schimbă ID-urile cântărilor și nu rescrie istoricul programelor. Caietele vechi din Cor rămân neatribuite până le alegi manual. Nu trebuie repetată configurarea Chrome pentru proiecție.

## Repornire locală

```powershell
Set-Location "D:\Apps\song.app"
npm run local
```
