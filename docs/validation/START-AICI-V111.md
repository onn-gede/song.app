# Validare v111 — mobil, revenire în listă și programe

## 1. Baza de date

Nu există `UPDATE-V111.sql`. Dacă v110 este deja instalată, baza de date nu trebuie modificată.

## 2. Pornire locală

```powershell
Set-Location "D:\Apps\song.app"
npm ci
npm run validate
npm run local
```

## 3. Verificări manuale

1. Pe mobil, deschide o cântare și intră la editarea versurilor. Butonul lat `Salvează versurile` trebuie să fie vizibil, centrat deasupra marginii de jos.
2. În lista `Cântări`, verifică o piesă adăugată într-un program viitor sau într-o repetiție. Sub titlu trebuie să apară indicatorul verde `În program`.
3. Deschide dialogul `Adaugă în program` pentru aceeași piesă. Programul existent trebuie marcat `Deja adăugată`.
4. Mergi la pagina 5 a bibliotecii, derulează până la o cântare și deschide-o. Apasă butonul `Înapoi la listă` sau Back din browser. Trebuie să revii la pagina 5, cu aceleași filtre și la aceeași cântare.
5. Pe mobil, pornește prezentarea unei cântări. Butonul `Ieșire` trebuie să rămână vizibil chiar dacă bara de controale este ascunsă.
6. Întrerupe o navigare sau folosește repede Back/Forward pe mobil. Loaderul poate respecta durata minimă configurată, dar trebuie să dispară singur și să nu blocheze permanent aplicația.

## 4. Verificări automate

Arhiva a fost verificată cu `npm run validate`: lint fără erori, formatare, TypeScript, 132 teste și build Next.js.
