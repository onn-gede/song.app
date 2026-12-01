# Validare v112 — căutare stabilă pe desktop și mobil

## 1. SQL

În Supabase SQL Editor rulează o singură dată:

`supabase/updates/UPDATE-V112.sql`

Update-ul este sigur la rerulare și nu modifică ori șterge cântări. Înlocuiește doar funcția de listare/căutare cu versiunea ordonată după relevanță.

## 2. Pornire locală

```powershell
Set-Location "D:\Apps\song.app"
npm ci
npm run validate
npm run local
```

## 3. Verificări desktop și mobil

1. În `Cântări`, scrie rapid un titlu de minimum 8–10 caractere. Textul trebuie să rămână identic cu cel tastat, inclusiv în timp ce lista se actualizează.
2. Repetă testul pe mobil folosind diacritice, autocorectare și ștergerea rapidă a mai multor caractere. Cursorul și textul nu trebuie să sară înapoi.
3. Scrie două cuvinte despărțite de două spații. Câmpul trebuie să păstreze textul exact tastat.
4. Folosește Back și Forward după două căutări succesive. Câmpul și lista trebuie să corespundă URL-ului selectat.
5. Caută un număr existent cu și fără zerouri la început. Potrivirea exactă trebuie să fie prima.
6. Caută titlul complet al unei cântări și apoi numai începutul titlului. Titlul exact, respectiv titlurile care încep cu textul, trebuie să apară înaintea potrivirilor găsite numai în versuri.
7. Caută text cu și fără diacritice. Rezultatele trebuie să fie echivalente.
8. Caută caracterele `%_`. Ele trebuie tratate literal și nu trebuie să returneze întreaga bibliotecă.
9. Într-un program, folosește `Adaugă cântări` și scrie rapid pe mobil. Cererile vechi trebuie anulate, iar rezultatele trebuie să corespundă ultimului text.
10. Repetă o căutare din formularul public de propuneri și verifică tasta mobilă `Caută`.

## 4. Verificări automate

Sunt testate explicit reconcilierea unui răspuns URL întârziat, păstrarea exactă a textului, ordinea rezultatelor, diacriticele, caracterele wildcard, rerularea SQL și instalarea pe o bază nouă.
