# SongApp v119.1 · 0.48.1 · Fullscreen real în Chrome

## Cauza și corecția

V119 trimitea fullscreen=yes către window.open. Acest parametru provenea dintr-o propunere retrasă în 2024 și nu activa fullscreen în Chrome-ul actual. Corecția cere explicit document.documentElement.requestFullscreen după încărcarea proiecției, inclusiv navigationUI:hide și ecranul țintă când este disponibil. Atât versurile, cât și vizualizatorul PDF folosesc același mecanism.

Fereastra sursă afișează Fullscreen confirmat numai după ce document.fullscreenElement este efectiv activ în proiecție. Refuzul API-ului este raportat pe fereastra sursă. Esc/ieșirea din fullscreen închide fereastra de proiecție. Schimbarea slide-ului se face în continuare de pe sursă.

## Configurare o singură dată pe Windows / Chrome

Pentru a putea apela API-ul după încărcarea ferestrei, Chrome cere permisiune de fullscreen automat, separată de administrarea ecranelor. Pachetul include CONFIGUREAZA-CHROME-FULLSCREEN.ps1.

Scriptul adaugă politici Chrome în contul Windows curent (HKCU), numai pentru:

- http://localhost:3000
- http://127.0.0.1:3000
- https://songappbcb.netlify.app

Sunt adăugate numai AutomaticFullscreenAllowedForUrls și PopupsAllowedForUrls. Nu sunt folosite wildcard-uri și nu se schimbă politica globală pentru alte site-uri. Valorile existente sunt păstrate, iar valorile nou-adăugate sunt înregistrate în %LOCALAPPDATA%\SongApp\BrowserSettings\chrome-fullscreen-added.json. Chrome poate afișa Gestionat de organizația dvs. din cauza acestor politici locale.

1. Închide complet Chrome și oprește serverul local cu Ctrl+C.
2. Rulează configurarea Chrome și actualizarea aplicației conform comenzilor din conversație.
3. Repornește Chrome; dacă este necesar deschide chrome://policy, apasă Reload policies și verifică cele două politici.
4. Windows: Win+P → Extindere. La primul apel permite și administrarea ecranelor.
5. Pornește proiecția. Pe sursă trebuie să scrie Fullscreen confirmat; fereastra proiectată trebuie să fie fără bare.

O politică de blocare impusă de administrator poate avea prioritate; scriptul nu o elimină și nu o ocolește. Nu dezactivează controale globale ale browserului, nu folosește taste simulate și nu cere schimbarea opțiunilor experimentale chrome://flags.

## Revenire

RESTAUREAZA-CHROME-FULLSCREEN.ps1 elimină numai intrările adăugate de configurarea SongApp, dacă au încă aceeași valoare. Nu elimină permisiunile preexistente. Repornește Chrome după revenire.

## Validare

Test Chromium cu permisiunea reală de fullscreen automat acordată în contextul browserului: document.fullscreenElement devine activ în fereastra proiectată, comenzile rămân pe sursă, slide-ul se schimbă și ieșirea din fullscreen închide proiecția.

Test separat cu permisiunea refuzată: proiecția nu este declarată fullscreen, eroarea și configurarea apar pe sursă. Nu este doar o verificare a parametrilor window.open și nu este simulat requestFullscreen.

Nu s-a folosit un proiector fizic sau registrul Windows al utilizatorului. Scripturile Windows sunt furnizate pentru configurarea PC-ului și trebuie confirmate prin chrome://policy și testul local. Nu există SQL nou, nu se reaplică importul și nu s-a făcut deploy.

## Surse tehnice

- Propunerea retrasă: https://github.com/w3c/window-management/blob/main/EXPLAINER_fullscreen_popups.md
- Mecanismul actual: https://github.com/explainers-by-googlers/html-fullscreen-without-a-gesture
- Politica oficială Chrome: https://chromium.googlesource.com/chromium/src/+/HEAD/components/policy/resources/templates/policy_definitions/ContentSettings/AutomaticFullscreenAllowedForUrls.yaml
