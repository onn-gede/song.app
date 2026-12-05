# V113 — proiecție, editor, loader

- Editorul de editare folosește aceeași componentă ca importul și serializează toate secțiunile în câmpurile server existente.
- Împărțirea pe rând gol păstrează calupurile goale de la final și calculează poziția cursorului. Scrierea compusă pe mobil nu este împărțită înainte de compositionend.
- Salvarea versurilor emite semnalul numai după finalizarea operațiilor server. BroadcastChannel și evenimentul storage declanșează refresh în proiecțiile deschise, cu debounce. Revalidarea include prezentarea individuală, programele și vizualizarea publică.
- Proiecția individuală are și verificare periodică. Starea clientului (index, dimensiunea fontului) rămâne păstrată la refresh.
- Shift+F5 are un singur gestionar pentru cântarea selectată. F5 ignoră scurtătura pe butoanele secundare.
- Loaderul nu mai ascultă evenimentele generale de navigare și nu are prag de timp.
- Actualizare de securitate indirectă minimatch, prin npm audit fix (fără force), pentru avertizarea nouă apărută după v112.

Teste automate: 123 teste principale + 12 teste suplimentare. TypeScript, ESLint, Prettier și build de producție verificate. Verificarea manuală cu autentificare și proiector fizic trebuie făcută local; mediul de lucru nu are contul de test și browserul Chromium instalabil (descărcarea a fost blocată HTTP 403).
