# Verificare v116.1 / 0.45.1 — 7 decembrie 2026

Scurtăturile disting explicit Shift+F5 (lines=2) și Shift+F6 (lines=all), păstrează restul parametrilor prezentării și previn acționarea simultană a lansatorului paginii și a celui pentru cântarea selectată. Evenimentele repetate de tastă ținută apăsată sunt ignorate. Tooltipurile de lansare/comutare indică scurtătura corespunzătoare.

Validarea completă a trecut: 143 de teste unitare și de integrare, ESLint fără erori, Prettier, TypeScript și build optimizat. Testul nou de browser folosește o secțiune de cinci versuri și verifică două slide-uri cu Shift+F5, un slide întreg cu Shift+F6 și tooltipurile butoanelor. Verificarea este efectuată în Chromium cu viewport desktop și mobil, fără acces la baza live; nu reprezintă un test pe dispozitive fizice.

În total au trecut 26 de scenarii în browser; două execuții desktop ale scenariilor dedicate mobilului sunt omise intenționat.

PPT/PDF-urile originale păstrează paginile originale. Modificările nu schimbă versurile salvate, SQL-ul sau conectorul FreeShow. Nu s-a făcut push sau deploy.
