# SongApp v114.1 / 0.43.1 — corecție jurnal și compilare PDF

Aceasta este arhiva completă corectată, care înlocuiește pachetul v114. Folosești același folder `D:\Apps\song.app`.

## Ce s-a corectat

- Mesajul repetat `Navigation audit unavailable`: funcția de deduplicare căuta coloana `created_at`, dar jurnalul folosește `occurred_at`. Această eroare nu bloca pagina, însă împiedica înregistrarea navigării prin funcția nouă. Auditul SQL al modificărilor de date este separat. Funcția corectată normalizează calea identic cu jurnalul și păstrează verificarea profilului activ.
- Avertismentul Webpack `module.createRequire failed parsing argument`: rezolvarea modulului PDF a fost mutată în worker. Limitele și timeoutul PDF rămân aplicate, iar dependențele sunt incluse explicit în pachetul server.
- Testele anterioare nu apelau direct noua funcție de deduplicare. Este adăugat un test de regresie care verifică înregistrarea, deduplicarea, expirarea ferestrei, separarea utilizatorilor și refuzul pentru conturi inactive/anonime.

## Aplicare locală

1. Oprește serverul cu Ctrl+C. Extrage conținutul acestei arhive direct peste `D:\Apps\song.app`. Păstrează `.env.local` și `.git`.
2. În Supabase SongApp → SQL Editor, rulează din nou `supabase/updates/UPDATE-V114.sql` din **această arhivă**. Fișierul include acum și corecția jurnalului și poate fi rulat din nou peste v114. Nu folosi `INSTALL-NEW.sql` pe baza existentă.
3. Rulează comenzile de mai jos. Nu publică nimic.

```powershell
$ErrorActionPreference = "Stop"
Set-Location "D:\Apps\song.app"

npm ci
if ($LASTEXITCODE -ne 0) { throw "Instalarea nu a reusit." }

npm run validate
if ($LASTEXITCODE -ne 0) { throw "Validarea nu a trecut." }

npm run local
```

Pentru a copia SQL-ul fără să modifici diacriticele:

```powershell
Get-Content -LiteralPath "D:\Apps\song.app\supabase\updates\UPDATE-V114.sql" -Raw -Encoding UTF8 | Set-Clipboard
```

După pornire, navighează între cântări și programe. Mesajul `Navigation audit unavailable` nu trebuie să mai apară pentru această cauză. Ca admin, verifică în Jurnal de activitate că apar accesările. Dacă mesajul persistă, trebuie verificat răspunsul efectiv Supabase; nu înseamnă automat aceeași problemă SQL.

Restul intervențiilor v114 sunt păstrate. Configurările și limitele auditului din `docs/validation/START-AICI-V114.md` rămân valabile; aici nu s-a verificat direct baza live și nu s-a făcut deploy.
