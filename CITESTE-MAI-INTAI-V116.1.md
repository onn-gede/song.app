# SongApp v116.1 / 0.45.1 — scurtături pentru prezentare

Arhivă completă, cu toate modificările v116 și corecția PDF v115.1. Folosești același folder `D:\Apps\song.app`, păstrând `.env.local` și `.git`.

- **Shift+F5** pornește proiecția cântării selectate în modul 2x2: două versuri, cu ultimele trei grupate când numărul este impar.
- **Shift+F6** pornește proiecția cu fiecare secțiune întreagă, așa cum sunt scrise versurile.
- **F5** păstrează alegerea ecranului/prezentării curente. F6 fără Shift rămâne disponibil browserului.
- Butoanele de lansare și comutare afișează scurtăturile în tooltip, la hover. Comenzile funcționează din cântare, editare sau pentru cântarea selectată în listă/program, precum și pe pagina sursă de prezentare.
- Nu se amestecă secțiunile și nu se schimbă versurile salvate. PPT/PDF-urile originale își păstrează paginile; modul 2x2 necesită versuri text.

## Aplicare locală

Oprește aplicația cu Ctrl+C. Descarcă arhiva în Downloads, apoi rulează:

```powershell
$ErrorActionPreference = "Stop"
$ProjectRoot = "D:\Apps\song.app"
$Archive = Get-ChildItem -LiteralPath "$env:USERPROFILE\Downloads" -Filter "SongApp-v116.1-0.45.1-Scurtaturi-Prezentare-20261207*.zip" |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $Archive) { throw "Arhiva v116.1 nu a fost gasita in Downloads." }
if (-not (Test-Path "$ProjectRoot\.env.local")) { throw "Lipseste configurarea .env.local." }
Expand-Archive -LiteralPath $Archive.FullName -DestinationPath $ProjectRoot -Force
Set-Location $ProjectRoot
if ((Get-Content .\package.json -Raw | ConvertFrom-Json).version -ne "0.45.1") { throw "Actualizarea nu a fost aplicata corect." }
npm ci
if ($LASTEXITCODE -ne 0) { throw "Instalarea nu a reusit." }
npm run validate
if ($LASTEXITCODE -ne 0) { throw "Validarea nu a trecut." }
npm run local
```

Nu există SQL nou față de v115. Dacă UPDATE-V115.sql este deja aplicat, nu mai rulezi alt SQL. Dacă nu, urmează instrucțiunile din CITESTE-MAI-INTAI-V115.md. Nu rula INSTALL-NEW pe baza existentă.

Nu s-a făcut push, deploy sau modificare în baza live.
