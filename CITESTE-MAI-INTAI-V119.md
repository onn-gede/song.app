# SongApp v119 · 0.48.0

- Shift+F5: slide integral; Shift+F6: 2×2. Butoanele și explicațiile folosesc aceeași mapare.
- Pe PC, Prezintă caută ecranul secundar și cere deschiderea proiecției direct în fullscreen. Coordonatele se citesc explicit, inclusiv din proprietățile native ale monitoarelor. Nu se refolosesc coordonate vechi ale unui proiector deconectat.
- Pentru această funcție folosește Chrome/Edge actual, permite administrarea ferestrelor/ecranelor și ferestrele pop-up pentru SongApp, iar Windows trebuie să fie în modul Extindere (Win+P). Browserul poate afișa scurt informarea de siguranță pentru fullscreen. Firefox/Safari fără Window Management API folosesc dialogul/fereastra separată; fullscreen complet automat nu poate fi garantat în aceste browsere. Nu există ocolire a permisiunilor browserului.
- Controlul rămâne în fereastra sursă. Ieșirea din fullscreen cu Esc închide fereastra de proiecție când browserul emite evenimentul fullscreenchange.
- Filtrul de colecție gol rămâne explicit gol și se păstrează la căutare/reîncărcare. Resetarea filtrelor afișează toate colecțiile; implicitul Tineri rămâne numai la prima utilizare, fără preferințe salvate.
- Bara mobilă Salvează/Înapoi este montată direct în document și legată explicit de formular, pentru a evita tăierea ei de containerele editorului.
- Acțiunile laterale sunt compacte, în cel mult două rânduri. În liste/program se afișează doar prezentarea integrală pe mobil; în pagina cântării este disponibilă și 2×2. Desktopul păstrează ambele variante.
- Semnul exclamării este un buton care deschide detaliile utilizării recente la apăsare. Preview-ul versurilor se poate fixa prin click.
- Momentele nu primesc număr vizual. Numerotarea cântărilor este consecutivă separat în principal/backup, inclusiv la print. Pozițiile persistate, ID-urile și istoricul nu se modifică.

## Instalare și verificare

Oprește serverul local cu Ctrl+C. Aplică arhiva în același D:\Apps\song.app folosind ACTUALIZEAZA-LOCAL-V119.ps1 din folderul temporar extras, conform comenzilor din conversație. Scriptul face backup surselor suprascrise, instalează, validează și pornește aplicația. Nu există SQL nou și nu se reaplică importul cântărilor.

Verifică proiecția pe calculatorul cu două ecrane fizice după acordarea permisiunilor. Testele automate verifică selecția unui ecran simulat și parametrii de fullscreen; nu pot certifica configurația fizică a proiectorului tău. Interfața mobilă este verificată în browser simulat, inclusiv la lățimi 320, 390 și 430 px.

Nu s-a făcut deploy automat.
