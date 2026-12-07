# V118 · Măsurători la deschidere

## Metodă și limite

Au fost folosite profilurile Pixel 7 / Chromium și iPhone 13 / WebKit, în browser headless pe Linux. Nu sunt telefoane fizice și nu reprezintă un test hardware Android/iOS. Nu s-au folosit conturi sau parole: măsurătorile acoperă numai ecranul public de intrare, nu pornirea tabloului de bord cu o sesiune autentificată.

Fiecare profil a avut trei contexte noi (cache gol) și câte o reîncărcare în același context. Indicatorul este prima detectare a câmpului Email vizibil; nu este o măsurare completă a hidratării JavaScript sau a timpului după introducerea parolei. Loaderul intenționat de 4 secunde după login nu intră în aceste rezultate.

## Site live înaintea publicării v118

URL: https://songappbcb.netlify.app/. Rezultatele includ proxy-ul, conexiunea, cache-ul și infrastructura mediului de laborator; nu sunt timpi atribuiți telefoanelor utilizatorului. N = 3 pentru fiecare coloană. Intervalele sunt minim–maxim, valoarea centrală este mediana.

| Profil             | Prima accesare, secunde | Reîncărcare, secunde |
| ------------------ | ----------------------- | -------------------- |
| Pixel 7 / Chromium | 12.79 (11.16–13.32)     | 0.85 (0.64–1.18)     |
| iPhone 13 / WebKit | 14.28 (11.93–14.77)     | 0.64 (0.52–0.69)     |

Prima accesare a avut întârzieri mari de rețea înainte de HTML și la descărcarea resurselor. Reîncărcările au fost mult mai rapide. Această diferență nu dovedește singură că timpul este produs de Netlify, Supabase sau de telefon; pentru atribuire exactă ar fi nevoie și de măsurători pe dispozitivele reale și în infrastructura de producție.

## Comparația codului v117 → v118

Ambele versiuni au fost compilate cu Webpack și servite local pe același calculator, cu răspunsul listei publice simulat identic (500 ms). Browserul, rețeaua locală și metoda sunt aceleași. Acesta este un test al pachetului aplicației, separat de măsurătoarea live. Valorile sunt mediane pentru trei porniri cu cache gol.

| Profil             | JavaScript inițial v117 | JavaScript inițial v118 | Reducere | Cereri de resurse v117 → v118 | Formular vizibil v117 → v118 |
| ------------------ | ----------------------- | ----------------------- | -------- | ----------------------------- | ---------------------------- |
| Pixel 7 / Chromium | 214,111 B               | 155,328 B               | 27.5%    | 24 → 20                       | 95 → 76 ms                   |
| iPhone 13 / WebKit | 214,414 B               | 155,569 B               | 27.4%    | 25 → 21                       | 186 → 189 ms                 |

JavaScript-ul este măsurat prin encodedBodySize al resurselor .js, deci reprezintă corpul codificat al răspunsurilor, nu dimensiunea surselor de pe disc. Câștigul verificat este de circa 27% mai puțin JavaScript inițial și patru cereri de resurse în minus. Timpii locali de afișare sunt foarte mici și variația observată nu justifică o promisiune de accelerare în secunde; în WebKit au rămas practic egali.

## Ce s-a schimbat

- Clientul de date al butonului Reîncearcă este importat numai la apăsare.
- Biblioteca pentru vizitatori nu mai este preîncărcată automat de pe login.
- Iconițele versionate pot fi păstrate în cache pentru un an.
- Decorul din pagină folosește SVG inline, fără cereri suplimentare, fonturi externe sau animații.
- S-au păstrat optimizările v117 și verificările de acces.

## Verificare vizuală

Au fost inspectate capturi ale paginii de intrare în Chromium și WebKit. Decorul este discret în antet. Scenele biblice sunt ascunse la print, iar componentele de proiecție nu primesc acest decor.

Iconița a fost editată pornind de la cea existentă: simbol muzical alb pe verde, cu un șir discret de beculețe aurii. S-a folosit generarea de imagini integrată, apoi conversia la dimensiunile standard ale iconițelor. Fișierele finale sunt în public/icons/songapp-nativity-v118-*.png. Decorurile interfeței sunt vectori definiți în components/NativityDecor.tsx.

Instrucțiunea vizuală a cerut păstrarea simbolului și fundalului, adăugarea unui șir discret de beculețe aurii și excluderea textului, brazilor și personajului Moș Crăciun.

Specificația finală pentru editarea iconiței:

```text
Edit target: the supplied SongApp app icon. Preserve its exact forest-green flat background and the existing centered white double musical-note mark, its shape, color, size and placement. Add only a delicate curved string of seven tiny warm golden Christmas light bulbs across the upper part of the icon, above and well clear of the white musical symbol. Festive Christian Nativity-season feeling, understated, clean high-contrast app icon readable at 48px. Flat crisp vector-like geometry, not photorealistic; no texture, no gradients except very restrained bulb glow. All added lights and cord inside the central 80 percent safe area so a maskable round icon never cuts them off. Keep the existing square canvas. No lettering, no Santa, no reindeer, no Christmas tree, no gifts, no snow, no extra musical symbols. Background must stay solid green all the way to all edges.
```
