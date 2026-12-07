# SongApp v115.1 / 0.44.1 — izolarea importului PDF

Această arhivă completă înlocuiește v115 și include toate modificările sale. Folosești același folder `D:\Apps\song.app`, păstrând `.env.local` și `.git`. Nu este nevoie de alt folder.

În logul Windows, verificările de formatare și TypeScript au trecut, dar procesul care execută testele PDF s-a închis fără o eroare detaliată. Buildul nu a mai început. Cele 206 avertismente ESLint nu sunt cauza opririi.

Extragerea PDF rulează acum într-un proces Node separat. Bibliotecile native PDF/canvas nu mai sunt încărcate într-un worker din procesul serverului. Rezultatul este acceptat numai după distrugerea parserului și închiderea normală a procesului. O oprire neașteptată returnează un mesaj cu codul de ieșire. Limitele de 25 MB, 200 de pagini, un milion de caractere, 15 secunde și limitele heapului V8 sunt păstrate. Memoria nativă nu reprezintă un plafon total garantat de aceste limite V8.

Logul nu dovedește precis cauza nativă a opririi pe Windows; aceasta este o corecție a izolării și închiderii procesării PDF, urmată de retestare pe PC-ul tău. Nu se ocolește și nu se elimină testul care a eșuat.

## Aplicare locală

1. Oprește serverul local cu Ctrl+C, dacă rulează.
2. Extrage conținutul arhivei peste `D:\Apps\song.app`, confirmând suprascrierea. `package.json` trebuie să fie direct în acest folder.
3. SQL-ul nu s-a modificat față de v115. Dacă ai rulat deja `supabase/updates/UPDATE-V115.sql`, nu mai rulezi alt SQL. Dacă nu l-ai rulat, urmează instrucțiunile din `CITESTE-MAI-INTAI-V115.md` și aplică doar acel fișier cumulativ pe proiectul Supabase SongApp.
4. Rulează comenzile de mai jos. Primul test izolează imediat zona care a eșuat în log, înaintea validării complete.

```powershell
$ErrorActionPreference = "Stop"
Set-Location "D:\Apps\song.app"

if ((Get-Content .\package.json -Raw | ConvertFrom-Json).version -ne "0.44.1") {
    throw "Arhiva v115.1 nu este extrasa in acest folder."
}

npm ci
if ($LASTEXITCODE -ne 0) { throw "Instalarea nu a reusit." }

npm run worker:build
if ($LASTEXITCODE -ne 0) { throw "Compilarea testelor nu a trecut." }

node --test --test-reporter=tap .\dist-worker\tests\import-budget.test.js
if ($LASTEXITCODE -ne 0) { throw "Testul PDF nu a trecut. Trimite rezultatul de mai sus si node --version." }

npm run validate
if ($LASTEXITCODE -ne 0) { throw "Validarea nu a trecut." }

npm run local
```

Nu s-a făcut push, deploy sau modificare în baza live.
