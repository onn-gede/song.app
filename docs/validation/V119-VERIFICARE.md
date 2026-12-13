# V119 · Proiecție, filtre și mobil

Verificări efectuate:

- 143 teste de logică și integrare au trecut.
- Regresia Chromium desktop și mobil: filtre, căutare, revenire, proiecție, comenzi, editor și dialoguri.
- Test nou: golirea colecției rămâne efectivă după căutare și reîncărcare.
- Test nou: informațiile de utilizare recentă se deschid și se închid prin apăsarea butonului.
- Test nou: ecran secundar simulat cu coordonate pe prototype, nu proprietăți enumerabile; cererea de fereastră include fullscreen și coordonatele ecranului secundar.
- Test nou: bara de salvare și ambele butoane încap la 320/390/430 px; butonul din portal este asociat formularului real. Captura editorului mobil a fost inspectată separat.
- Verificări de tipuri, formatare și compilare Webpack pentru Windows.

Nu s-a folosit un proiector fizic. Cererea automată de fullscreen se bazează pe Window Management API și funcția fullscreen a window.open în browserele compatibile. Pe PC trebuie permise ferestrele pop-up și administrarea ecranelor. În browserele incompatibile rămâne varianta manuală, fără ocolirea restricțiilor de securitate.

Documentație: https://developer.chrome.com/docs/capabilities/web-apis/window-management

Pozițiile elementelor din baza de date nu au fost schimbate: numerotarea afișată calculează numai cântările. Nu există migrare SQL și nu s-a făcut deploy.
