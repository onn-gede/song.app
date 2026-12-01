# SongApp v111 / 0.40.0

Această arhivă continuă versiunea v110 și remediază experiența mobilă din biblioteca și prezentarea cântărilor.

## Actualizare în folderul unic SongApp

1. Oprește aplicația locală.
2. Păstrează o copie a fișierului `.env.local`.
3. Copiază conținutul arhivei v111 peste folderul SongApp existent.
4. Pune `.env.local` la loc numai dacă a fost înlocuit.
5. Nu rula niciun update SQL nou: v111 folosește structura bazei de date din v110.
6. Rulează:

```powershell
Set-Location "D:\Apps\song.app"
npm ci
npm run validate
npm run local
```

Nu este nevoie să creezi un folder nou. Pentru verificările manuale, vezi `docs/validation/START-AICI-V111.md`.
