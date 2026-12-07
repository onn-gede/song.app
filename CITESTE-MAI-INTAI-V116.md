# SongApp v116 / 0.45.0

Pachet complet, inclusiv corecția PDF v115.1. Folosești același folder `D:\Apps\song.app`, păstrând `.env.local` și `.git`. Nu s-a făcut deploy.

- Butonul „Prezentare 2x2” deschide un mod separat: două versuri pe slide, iar ultimele trei rămân împreună când numărul de versuri este impar. Exemple: 4 → 2+2; 5 → 2+3; 7 → 2+2+3. Strofele/refrenele/bridge-urile nu se amestecă. O secțiune care are în total un singur vers rămâne singură, fără a-l prelua din altă secțiune.
- Modul este disponibil din cântare, lista de cântări și program, inclusiv programul public. În prezentare poți comuta între modul obișnuit și 2x2. Ecranul separat păstrează același mod și comenzile la sursă. Actualizările versurilor sunt reîmpărțite în modul ales.
- Împărțirea folosește rândurile introduse în versurile text, fără a modifica versurile salvate. Rândurile foarte lungi se pot înfășura vizual pe ecrane înguste. Fișierele PPT/PDF originale nu sunt rearanjate; pentru 2x2 trebuie să existe versuri text în aplicație. Momentele de tip mesaj/rugăciune din program păstrează conținutul întreg.
- Indicatorul de status FreeShow Sync este mai compact. Verificarea rămâne la apăsare explicită, fără cereri locale automate la intrare.
- Pagina de login afișează un card pentru biblioteca publică, cu descrierea căutării și „Intră fără cont”.

## Actualizare locală

Oprește aplicația cu Ctrl+C. Descarcă arhiva în Downloads, apoi rulează:

```powershell
$ErrorActionPreference = "Stop"
$ProjectRoot = "D:\Apps\song.app"
$Archive = Get-ChildItem -LiteralPath "$env:USERPROFILE\Downloads" -Filter "SongApp-v116-0.45.0-Prezentare-2x2-Login-20261207*.zip" |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $Archive) { throw "Arhiva v116 nu a fost gasita in Downloads." }
if (-not (Test-Path "$ProjectRoot\.env.local")) { throw "Lipseste configurarea .env.local." }
Expand-Archive -LiteralPath $Archive.FullName -DestinationPath $ProjectRoot -Force
Set-Location $ProjectRoot
if ((Get-Content .\package.json -Raw | ConvertFrom-Json).version -ne "0.45.0") { throw "Arhiva nu a fost aplicata corect." }
npm ci
if ($LASTEXITCODE -ne 0) { throw "Instalarea nu a reusit." }
npm run validate
if ($LASTEXITCODE -ne 0) { throw "Validarea nu a trecut." }
npm run local
```

Nu există SQL nou pentru v116. Dacă ai aplicat deja UPDATE-V115.sql, nu mai rulezi alt SQL. Dacă nu l-ai aplicat, urmează instrucțiunile din CITESTE-MAI-INTAI-V115.md înainte de utilizarea bibliotecii guest. Nu rula INSTALL-NEW pe baza existentă.
