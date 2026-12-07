# SongApp v115 / 0.44.0 — prezentare, mobil și bibliotecă guest

Arhivă completă, care include corecțiile v114 și v114.1. Folosești același folder `D:\Apps\song.app`; nu creezi alt folder.

## Actualizare

1. Oprește serverul local cu Ctrl+C. Extrage conținutul arhivei direct peste `D:\Apps\song.app`, confirmând suprascrierea. Păstrează `.env.local` și `.git`. `package.json` trebuie să fie direct în acest folder.
2. Descarcă un backup din Setări înaintea actualizării bazei.
3. În SQL Editor din proiectul **Supabase SongApp existent**, rulează **doar** `supabase/updates/UPDATE-V115.sql`. Este cumulativ peste v112/v113/v114/v114.1: include și corecția jurnalului și nu trebuie rulat separat UPDATE-V114. Nu folosi INSTALL-NEW pe baza existentă.
4. Rulează local:

```powershell
$ErrorActionPreference = "Stop"
Set-Location "D:\Apps\song.app"

npm ci
if ($LASTEXITCODE -ne 0) { throw "Instalarea nu a reusit." }

npm run validate
if ($LASTEXITCODE -ne 0) { throw "Validarea nu a trecut." }

npm run local
```

Pentru copierea SQL-ului fără modificarea diacriticelor:

```powershell
Get-Content -LiteralPath "D:\Apps\song.app\supabase\updates\UPDATE-V115.sql" -Raw -Encoding UTF8 | Set-Clipboard
```

SQL-ul face intenționat titlurile și versurile din colecțiile active accesibile fără cont prin funcții dedicate de citire. Această expunere începe în proiectul Supabase în momentul aplicării SQL-ului, chiar dacă interfața nouă nu a fost încă publicată. Drepturile de editare și politicile tabelelor rămân separate. Nu sunt publicate fișierele originale, notele interne, istoricul, conturile sau datele de administrare.

## Prezentare

- Pe dispozitive tactile, butonul obișnuit „Prezintă” deschide prezentarea pe același ecran, cu butoane clare „Înapoi” și „Înainte”.
- „Alt ecran” deschide alegerea ecranului/fereastra separată. Pe ecranul sursă există o singură bară de comenzi, care rămâne disponibilă la schimbarea paginii și se poate reconecta după reîncărcarea ei.
- În proiecția separată a versurilor se văd doar textul și indicatorii de slide din partea de jos. ESC închide fereastra proiectată. Comenzile, mărimea textului și închiderea rămân la operator.
- Într-o prezentare de versuri editabile, toate slide-urile folosesc aceeași familie și mărime de font. Mărimea maximă care încape este calculată pentru întregul set de slide-uri, folosind dimensiunile reale ale ecranului. Schimbarea strofei nu micșorează sau mărește fontul; redimensionarea ecranului recalculează întregul set.
- Pe mobil funcționează și glisarea stânga/dreapta. În vizualizarea curată/ecran complet comenzile sunt ascunse; poți naviga prin glisare sau prin tastatură. Pe un singur ecran, ieși din ecran complet cu comenzile browserului/ESC pentru a reveni la bara sursă.
- F5 și Shift+F5 sunt păstrate. Comenzile nu mai sunt trimise simultan pe două căi, ceea ce putea avansa două slide-uri.
- PPT/PDF-urile existente folosesc în continuare designul original al fișierului. Fontul din interiorul unui astfel de document este deja parte din pagină și nu este normalizat de viewer. Și pentru acestea, proiecția separată are comenzile la sursă; afișează slide-ul original și indicatorii.

## Mobil și mesajul din capturi

Salvarea versurilor și întoarcerea sunt grupate într-o singură bară, cu spațiu rezervat deasupra badge-ului Netlify. Butonul flotant separat de întoarcere nu mai este suprapus peste salvare în editor. Dacă există o proiecție activă, barele rezervă spațiu una pentru cealaltă.

Mesajul despre accesarea altor aplicații/servicii este o permisiune a browserului pentru conexiuni locale. Verificarea automată FreeShow la intrarea în aplicație putea declanșa această cerere. Acum indicatorul pornește ca „neverificat” și nu face cereri locale până când apeși explicit pe el. Pe telefon poți refuza accesul local; citirea, căutarea și lucrul normal în SongApp nu depind de conector. Pe PC-ul cu FreeShow, verifică explicit FreeShow Sync și permite accesul dacă vrei să folosești conectorul. Nu necesită reinstalarea conectorului.

## Acces guest

Biblioteca publică este la `/biblioteca`, cu link din pagina de intrare și din programul public. Arată titlul, versurile disponibile, numărul și colecția; include căutare după titlu/versuri/număr și filtru după colecție. Sunt incluse toate colecțiile active. Nu există editare, administrare sau alte acțiuni asupra cântărilor în această bibliotecă.

Publicarea rămâne un pas separat, după verificarea locală. Nu s-au aplicat aici modificări în baza live și nu s-a făcut deploy.
