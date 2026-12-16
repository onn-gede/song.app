# SongApp v120 · 0.49.0 · Import, caiete de Cor și duplicare secțiuni

## Ce include

- La editare versuri și în previzualizarea importului, fiecare secțiune are butonul ⧉ **Duplică secțiunea**. Copia apare imediat dedesubt, cu textul, tipul și eticheta originale. Poți modifica independent fiecare copie. Acțiunile încap pe un rând și pe mobil.
- Importul de pe linkuri păstrează ținta reală a redirecționărilor separat de identitatea sursei. Sunt recunoscute mai multe containere de versuri și poezii, strofe/refrene/bridge/pre-refren, text simplu și codificări uzuale. Titlurile din antet, acordurile și vizualizările duplicate nu sunt versuri.
- Exemplul Melodia „Frumoasa zi de bucurii” a fost verificat pe HTML-ul paginii: șase secțiuni în ordinea S1, R, S2, R, S3, R. Previzualizarea rămâne obligatorie înainte de salvare.
- La import din text, **Colecție** și **Număr în colecție** sunt vizibile direct. Numere precum 1 și 1b rămân distincte.
- Pentru colecția **Cor**, apare câmpul **Caiet**. Poți alege un număr existent sau introduce unul nou, între 1 și 9999. Numărul cântării se repetă în caiete diferite; în același caiet, un număr deja folosit este respins.
- Caietul se păstrează la import din text, link, fișiere, FreeShow sau prezentări originale și poate fi modificat în pagina de editare a colecției/numărului cântării. Eticheta Caiet este afișată lângă colecție/număr, inclusiv în programe și accesul guest.

Site-urile care cer autentificare, blochează citirea de pe server sau publică versurile doar ca imagini nu pot fi citite universal. Pentru acestea, folosește importul din text. Un mesaj de eroare la Melodia trebuie verificat în contextul exact al serverului local/live; previzualizarea parserului nu garantează accesul de la orice adresă IP.

## Ordinea actualizării

1. Oprește aplicația locală cu Ctrl+C. Păstrează același folder **D:\Apps\song.app**.
2. Descarcă arhiva completă v120, verifică amprenta și extrage-o temporar cu comenzile din conversație.
3. În **Supabase → proiectul SongApp → SQL Editor**, rulează **supabase/updates/UPDATE-V120.sql** din arhiva nouă. NU rula INSTALL-NEW.sql pe baza existentă. Scriptul este o migrare de schemă; nu reimportă cântări.
4. Numai după succesul SQL, rulează **ACTUALIZEAZA-LOCAL-V120.ps1** din arhiva temporară. Face backup fișierelor înlocuite în D:\Apps\SongApp-Backups, păstrează .env.local și .git, instalează dependențele, validează și pornește aplicația locală.
5. Verifică local importul Melodia, numărul la import text, două cântări cu același număr în caiete diferite și duplicarea unei secțiuni. Publicarea se face după confirmarea ta.

Baza Supabase este aceeași pentru local și live dacă .env.local indică același proiect. Migrarea este aditivă; înregistrările vechi din Cor rămân cu caiet neatribuit. Nu inventăm caiete pentru ele. Le poți atribui manual din editarea cântării. Programările, istoricul, ID-urile cântărilor și referințele surselor se păstrează. Același link reutilizat în alt caiet poate fi asociat aceleiași cântări existente, fără duplicarea versurilor.

Nu este necesară repetarea asistentului Windows pentru proiecție.

## Repornire locală după actualizare

```powershell
Set-Location "D:\Apps\song.app"
npm run local
```

Dacă ai modificat codul și ai nevoie de recompilare:

```powershell
Set-Location "D:\Apps\song.app"
npm run build
if ($LASTEXITCODE -ne 0) { throw "Compilarea a esuat." }
npm run local
```

## Verificări

Testele verifică extragerea din HTML-ul real redus al exemplului Melodia, redirecționări și adrese private interzise, poezii și tipuri de secțiuni, unicitatea pe caiet, importul atomic, suprascrierea în caietul corect, păstrarea referințelor programelor și accesul guest. Testele Chromium pentru desktop și mobil verifică duplicarea independentă, spațiul butoanelor și valorile trimise pentru colecție, caiet și număr. Testele rulează pe date de probă; baza reală nu este modificată în timpul pregătirii arhivei.
