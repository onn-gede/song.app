# v112 / 0.41.0

Căutarea a fost separată în două stări: textul aflat în curs de introducere și interogarea deja confirmată de server. Această separare elimină cursa prin care un răspuns mai vechi din URL putea suprascrie ultimele caractere, mai ales pe tastaturile mobile.

Compoziția textului este acum respectată în biblioteca de cântări, în adăugarea pieselor într-un program și în căutarea generală. Câmpurile mobile folosesc tipul semantic `search`, tasta potrivită și o dimensiune care nu declanșează zoomul automat.

La nivelul bazei de date, căutarea este literală și ordonată după relevanță: număr exact, titlu exact, prefix de titlu, titlu parțial, sursă, apoi versuri. Filtrele și ordinea aleasă rămân criterii secundare, astfel încât rezultatul căutat nu mai este îngropat în listă.
