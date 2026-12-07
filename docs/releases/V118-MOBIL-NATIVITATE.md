# V118 · Pornire mobilă și Nașterea Domnului Isus

## Rezultat

Clientul Supabase al butonului Reîncearcă de pe pagina publică este încărcat la apăsare. Linkul către biblioteca pentru vizitatori nu mai preîncarcă automat pagina. Iconițele versionate primesc cache immutable. Nu se modifică autentificarea, rolurile sau accesul la date.

În comparația controlată între builduri Webpack, JavaScript-ul inițial a scăzut de la aproximativ 214 KB la 155 KB (circa 27%), cu patru cereri de resurse mai puțin. Timpii de afișare pe rețeaua locală rapidă au rămas de același ordin; nu există o promisiune de accelerare în secunde pe telefoane reale. Metoda, medianele, intervalele și limitele sunt în docs/validation/V118-MASURATORI.md.

S-a păstrat loaderul de 4 secunde doar după login și după crearea cu succes a unui program. Nu s-a implementat un mod offline.

## Decor

Iconițele Android, iPhone și faviconul au beculețe aurii. Loginul și interfața internă au decoruri SVG cu steaua, staulul și ieslea. Decorurile sunt statice și nu apar la print sau pe ecranul de proiecție. Niciun font sau script extern nu a fost adăugat.

Iconițele originale sunt păstrate în surse. Cele noi au nume versionate pentru actualizarea cache-ului. Pe iPhone, o scurtătură existentă poate necesita eliminare și adăugare din nou pentru noua iconiță; datele browserului nu trebuie șterse.

## Verificări

- 143 de teste automate de logică și integrare.
- 34 de scenarii Chromium pe desktop și profil Pixel 7; două scenarii exclusiv tactile sunt omise intenționat pe profilul desktop.
- 4 verificări WebKit cu profil iPhone 13: decor și geometrie, reîncercarea datelor publice, dialogul la cerere și durata/închiderea loaderului.
- Build Webpack, măsurători comparative și inspecție vizuală a capturilor Chromium/WebKit.
- Validarea de producție include și compilarea Turbopack.

Testele nu au folosit telefoane fizice și nu au măsurat tabloul de bord autentificat. Nu s-au efectuat modificări în baza de date sau publicare automată.
