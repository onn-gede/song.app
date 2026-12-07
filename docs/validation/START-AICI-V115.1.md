# Verificare v115.1 / 0.44.1 — 7 decembrie 2026

Corecția privește exclusiv izolarea și închiderea importului PDF. În logul Windows primit, procesul de test se închide înainte să raporteze testele din import-budget; nu este indicat un cod nativ de eroare. Nu este demonstrată o cauză exactă pe Windows și nu s-a făcut o verificare pe acel PC.

Testele PDF verifică extragerea dintr-un document real, respingerea unui document invalid, extragerea ulterioară și refuzul fișierelor peste limita de 25 MB. Un modul PDF temporar care închide intenționat subprocesul cu codul 23 confirmă că apelantul primește o eroare și continuă să ruleze. Nu se sar testele PDF și nu se elimină limitele de procesare.

Validarea completă pe Linux a trecut: 142 de teste, TypeScript, formatarea Prettier, ESLint fără erori (206 avertismente existente) și buildul optimizat. Auditul dependențelor raportează zero vulnerabilități cunoscute.

A trecut și buildul de producție Webpack pe Linux, folosind aceeași opțiune de compilare aleasă de scriptul de pornire pe Windows. Aceasta nu înlocuiește retestarea în Windows.

Funcționalitățile și verificările de interfață din v115 rămân cele documentate în `START-AICI-V115.md`; nu au fost modificate în această corecție. SQL-ul este identic cu cel din v115. Nu s-au accesat sau modificat date live și nu s-a făcut deploy.

Procesul PDF are limite de heap V8 și timp, nu o garanție asupra memoriei totale consumate de bibliotecile native. Rezultatul este acceptat numai după distrugerea parserului și ieșirea normală a procesului; erorile de pornire, ieșirea anormală și expirarea timpului sunt tratate explicit.
