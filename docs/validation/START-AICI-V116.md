# Verificare v116 / 0.45.0 — 7 decembrie 2026

- 143 de teste unitare și de integrare trecute. Testul nou verifică secțiuni cu 1–12 versuri, păstrarea textului/metadatelor și delimitările dintre strofă și refren; momentele din program nu sunt fragmentate.
- 24 de scenarii Chromium trecute, cu viewport desktop și mobil; două execuții desktop ale testelor exclusiv mobile sunt omise intenționat. Modul 2x2 este testat în browser, inclusiv revenirea la prezentarea obișnuită. Cardul de acces guest folosit pe login este verificat izolat prin fixture, fără dependență de baza live.
- Validarea completă include ESLint, TypeScript, Prettier și buildul optimizat. Ultimele modificări de componente sunt reverificate prin compilarea de producție și ESLint.
- Fontul uniform, comenzile la sursă, proiecția separată, actualizarea versurilor salvate, navigarea mobilă, izolarea importului PDF și restricțiile guest păstrează verificările v115/v115.1.

Testele folosesc Chromium cu touch/viewport, nu Safari pe un telefon fizic. Împărțirea este bazată pe versurile text, nu pe extragerea din fișierele originale PPT/PDF. Secțiunile de un singur vers rămân independente. Nu se modifică versurile din baza de date sau exportul FreeShow. Nu s-au accesat date live și nu s-a făcut deploy.
