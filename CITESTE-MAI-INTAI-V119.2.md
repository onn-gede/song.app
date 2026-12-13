# SongApp v119.2 · 0.48.2 · Asistent de configurare proiecție

## Ce se schimbă

Configurarea pentru fullscreen automat este locală, pentru fiecare cont Windows de pe fiecare PC folosit la proiecție. Nu se transmite prin contul SongApp. Celelalte PC-uri nu au nevoie de această configurare pentru a consulta sau edita cântări.

Setări → Configurare proiecție deschide un asistent cu patru pași: verificarea browserului, descărcarea configurării Windows, detectarea ecranelor și proiecția de test. Același link este în Contul meu pentru utilizatorii fără rol de admin SongApp și în mesajul de refuz al fullscreen-ului.

Asistentul nu încearcă să acorde permisiuni de la sine și nu contactează rețeaua locală. Detectarea ecranelor se face numai la apăsarea butonului. Testul verifică `document.fullscreenElement`, nu declară succes doar dintr-o permisiune sau o setare salvată. Pagina de test este publică, conține doar un text fix și nu citește cântări sau date personale.

## Instalarea acestei actualizări

Nu mai rula comenzile vechi de configurare manuală v119.1. Descarcă arhiva completă v119.2 și folosește ACTUALIZEAZA-LOCAL-V119.2.ps1 conform comenzilor din conversație. Aplicația rămâne în D:\Apps\song.app. Scriptul face backup fișierelor înlocuite, păstrează .env.local și .git, validează și pornește aplicația local.

Nu există SQL nou, nu se reaplică importul cântărilor și nu se face deploy.

## Pe fiecare PC nou folosit la proiecție

1. Deschide SongApp în Chrome pe Windows.
2. Intră în Setări → Configurare proiecție sau Contul meu → Configurare proiecție.
3. Descarcă asistentul Windows, extrage toate fișierele din ZIP și deschide START-CONFIGURARE.cmd.
4. Urmează pașii și apasă Configurează. Windows cere singur confirmarea de administrator. Nu ai de copiat comenzi și nu este necesar Node.js.
5. Repornește complet Chrome.
6. Conectează proiectorul, alege Win+P → Extindere și revino la pașii Ecrane și Test proiecție.
7. Permite administrarea ecranelor când Chrome întreabă. Această permisiune poate fi cerută separat în fiecare profil Chrome.
8. Confirmă că testul este fullscreen și pe ecranul dorit. Shift+F5 pornește slide integral; Shift+F6 pornește 2×2.

După publicarea acestei actualizări, pachetul este descărcabil de pe orice PC din aplicația live. Înainte de deploy, opțiunea nouă este disponibilă în aplicația actualizată local. Testul local de la http://127.0.0.1:3100 folosit de testele automate nu este adăugat în politicile Windows; sunt configurate numai originile de utilizare enumerate mai jos.

Fără configurare, alternativa ocazională este F11 în fereastra proiectată. Browserul nu permite unui site obișnuit să acorde singur permisiunea de fullscreen automat pentru un PC nou.

## Configurarea Windows și revenirea

Asistentul Windows folosește Windows Forms și PowerShell inclus în Windows. Nu este un conector care rulează permanent și nu instalează servicii sau Node.js.

Procesul inițial reține SID-ul utilizatorului Windows. Procesul confirmat ca administrator scrie în HKEY_USERS\SID-ul-inițial\Software\Policies\Google\Chrome, echivalentul HKCU pentru utilizatorul inițial. Dacă un alt administrator confirmă UAC, permisiunile rămân pentru utilizatorul care va folosi SongApp, nu pentru administrator.

Se adaugă numai AutomaticFullscreenAllowedForUrls și PopupsAllowedForUrls pentru:

- https://songappbcb.netlify.app
- http://localhost:3000
- http://127.0.0.1:3000

Valorile existente sunt păstrate, nu se modifică ACL-uri și nu se elimină politici de blocare. Evidența intrărilor adăugate este în HKEY_CURRENT_USER\Software\SongApp\ProjectionSetup, valoarea AddedPolicies. Evidența este scrisă înaintea fiecărei modificări, astfel încât o configurare întreruptă să poată fi reluată sau anulată. Anulează configurarea elimină numai intrările proprii care încă au valoarea inițială.

Chrome poate afișa «Gestionat de organizația dvs.» din cauza politicilor locale explicite. Dacă organizația impune blocarea sau administratorul refuză configurarea, asistentul nu poate garanta fullscreen automat. Verifică chrome://policy cu administratorul PC-ului; nu schimba manual permisiunile registrului.

Dacă ai aplicat anterior scriptul manual v119.1, intrările lui sunt considerate preexistente și păstrate. Revenirea pentru ele rămâne prin RESTAUREAZA-CHROME-FULLSCREEN.ps1 din v119.1.

## Validare și limite

Testele Chromium verifică pașii asistentului, pachetul descărcat și navigarea la lățime mobilă, lipsa cererilor automate pentru ecrane, tratarea refuzului și fullscreen real în pagina de test cu permisiunea acordată în contextul browserului. Testul nu înlocuiește requestFullscreen cu o funcție simulată.

Sintaxa PowerShell și conținutul ZIP sunt verificate. Interfața Windows Forms, dialogul UAC și scrierea în registrul unui Windows real nu pot fi executate în mediul Linux de dezvoltare; acestea trebuie confirmate pe PC-ul de proiecție. Nu este declarat test fizic pe Windows sau pe un proiector.

## Surse tehnice

- https://developer.chrome.com/release-notes/127#automatic_fullscreen_content_setting
- https://chromium.googlesource.com/chromium/src/+/HEAD/components/policy/resources/templates/policy_definitions/ContentSettings/AutomaticFullscreenAllowedForUrls.yaml
- https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/start-process?view=powershell-5.1
