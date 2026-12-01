# SongApp v112 / 0.41.0

Această arhivă include integral v111 și auditul/remedierea căutării pe desktop și mobil.

## Actualizare în folderul unic SongApp

1. Oprește aplicația locală.
2. Păstrează o copie a fișierului `.env.local`.
3. Copiază conținutul arhivei v112 peste folderul SongApp existent.
4. Pune `.env.local` la loc numai dacă a fost înlocuit.
5. În Supabase SQL Editor rulează o singură dată `supabase/updates/UPDATE-V112.sql`.
6. Rulează:

```powershell
Set-Location "D:\Apps\song.app"
npm ci
npm run validate
npm run local
```

Folosește această arhivă în locul v111; nu este nevoie de un folder nou. Verificările manuale sunt în `docs/validation/START-AICI-V112.md`.
