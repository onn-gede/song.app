# SongApp v114 / 0.43.0 — performanță și securitate

O singură arhivă completă, peste versiunea publicată v113. Include toate intervențiile din audit, sursele și un singur SQL de actualizare. Nu creezi alt folder și nu rulezi actualizările istorice din arhivă.

## Actualizare în folderul existent

1. Oprește serverul local cu Ctrl+C. Păstrează `.env.local`, `.git` și eventualele fișiere locale. Salvează prin Git modificările proprii pe care vrei să le păstrezi înainte de suprascriere.
2. Extrage conținutul arhivei direct peste `D:\Apps\song.app`, confirmând suprascrierea. `package.json` trebuie să fie direct în acest folder, fără un subfolder suplimentar.
3. Din Setări → Backup, descarcă un backup al datelor. În SQL Editor din **proiectul Supabase SongApp existent**, rulează o dată conținutul `supabase/updates/UPDATE-V114.sql`. Nu folosi `INSTALL-NEW.sql` pe baza existentă. Scriptul este tranzacțional, păstrează datele și poate fi rulat din nou.
4. Rulează local comenzile de mai jos. Aceste comenzi nu publică aplicația.

```powershell
$ErrorActionPreference = "Stop"
Set-Location "D:\Apps\song.app"

npm ci
if ($LASTEXITCODE -ne 0) { throw "Instalarea nu a reusit." }

npm run validate
if ($LASTEXITCODE -ne 0) { throw "Validarea nu a trecut." }

npm run local
```

Aplicația locală folosește baza din `.env.local`. Actualizarea SQL afectează acea bază, inclusiv aplicația publicată dacă folosesc același proiect. Modificările de schemă sunt compatibile cu v113; noile optimizări cer însă și codul v114. Conectorul FreeShow instalat pe PC rămâne compatibil și nu necesită reinstalare pentru acest pachet.

## Ce include

- Salvare atomică pentru versuri și secțiuni, cu detectarea editărilor simultane. Eroarea rămâne în editor, cu textul introdus păstrat.
- Regula creator/admin pentru detaliile programului, aplicată și în baza de date, inclusiv pentru apelurile directe. Echipa poate continua să editeze cântările din program.
- Programări filtrate în SQL după cântările afișate; calculul istoricului limitat la pagină când sortarea permite; un singur RPC pentru numărările dashboardului.
- În lista fără paginare, afișare progresivă a câte 60 de cântări, cu scroll continuu și restaurarea poziției.
- Proiecția verifică o versiune mică la 15 secunde și încarcă din nou conținutul doar când există o schimbare. Comunicarea imediată între ferestrele aceleiași adrese este păstrată. Pollingul public nu mai construiește întreg programul cu versuri.
- Verificare JWT prin mecanismul verificat al SDK-ului, profil activ controlat în continuare. Auditul navigării rulează după răspuns și este deduplicat; erorile sale nu mai blochează navigarea. Auditul operațiilor sensibile este păstrat.
- Limite de decomprimare ZIP/PPTX și extragere PDF într-un worker cu timeout, limită de pagini și memorie.
- Sugestii YouTube limitate la 12 cereri/minut/utilizator și rezultate reutilizate până la 6 ore. Cache comun în baza de date plus reutilizarea cererilor simultane pe aceeași instanță. Nicio căutare în fundal în biblioteca existentă. Cheia server existentă este păstrată.
- Protecții CSP suplimentare, politică extinsă în Report-Only pentru verificarea compatibilității, CSS pentru pagina de intrare încărcat separat și JSZip încărcat la utilizare în exportul backupului.
- Parserele importurilor și salvarea versurilor separate în module; contractul auditului resetării parolelor corectat; backupurile vechi acceptate în continuare.

## Verificare locală înainte de publicare

Testează salvarea pe mobil, editarea în două ferestre, proiecția deschisă în timpul salvării, Shift+F5, ESC, filtrele/Back, tonalitățile, un import PPTX/PDF și exportul/restaurarea unui backup în mediul de test. Un editor neproprietar nu trebuie să poată modifica titlul/datele întâlnirii altui utilizator; trebuie să poată edita elementele programului.

Detaliile verificărilor și limitele auditului sunt în `docs/validation/START-AICI-V114.md`. Publicarea rămâne un pas separat, după confirmarea locală.
