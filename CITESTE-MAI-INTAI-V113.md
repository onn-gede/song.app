# SongApp v113 / 0.42.0

Arhivă completă, bazată pe main după v112 și remedierea cross-spawn. Nu necesită SQL nou.

## Instalare în același folder

1. Oprește serverul local cu Ctrl+C. Păstrează `.env.local` și folderul `.git`.
2. Extrage conținutul arhivei direct peste `D:\Apps\song.app`, confirmând suprascrierea. `package.json` trebuie să fie direct în acest folder.
3. Rulează:

```powershell
$ErrorActionPreference = "Stop"
Set-Location "D:\Apps\song.app"
npm ci
if ($LASTEXITCODE -ne 0) { throw "Instalarea nu a reusit." }
npm run validate
if ($LASTEXITCODE -ne 0) { throw "Validarea nu a trecut." }
npm run local
```

Publicarea se face după verificarea locală.

## Verificare locală

- Deschide proiecția unei cântări în fereastră separată. Deschide editarea versurilor în fereastra principală, schimbă textul și salvează. Proiecția primește actualizarea automat, fără refresh manual și fără pierderea poziției numerice a slide-ului. Dacă slide-urile au fost eliminate, poziția este limitată la noul ultim slide.
- Actualizarea imediată folosește comunicarea între ferestrele aceleiași adrese SongApp, în același browser/profil. Pentru alte dispozitive, prezentarea verifică actualizările la 15 secunde și la revenirea în fereastră. Nu sincronizează proiecția din localhost cu cea de pe domeniul public.
- Fereastra de proiecție rămâne deschisă când intri în editarea cântării. ESC o închide.
- Selectează o cântare prin click/focus în rândul ei din program sau bibliotecă: un contur verde arată selecția. Shift+F5 lansează acea cântare într-o fereastră separată, folosind ecranul memorat dacă există. În pagina unei cântări sau în editarea ei, Shift+F5 folosește cântarea deschisă. F5 păstrează prezentarea programului prin butonul principal.
- În import și editarea versurilor, Enter simplu adaugă un rând. Un rând gol (Enter de două ori la final) creează o casetă separată cu același tip și aceeași etichetă. Cursorul trece în caseta nouă; Strofa 1 rămâne Strofa 1, Refren 2 rămâne Refren 2.
- Etichetele manuale existente sunt păstrate la deschiderea editorului. Poți continua să schimbi tipul, eticheta și ordinea cu săgeți sau drag & drop. Textul este vizibil integral și casetele rămân redimensionabile.
- Loaderul cu verset apare patru secunde după login și după crearea cu succes a unui program. Nu mai apare automat la deschiderea aplicației, navigare, Back sau încărcări lente.

## Verificări tehnice

Rezultatele testelor și limitările sunt în `docs/validation/START-AICI-V113.md`.
