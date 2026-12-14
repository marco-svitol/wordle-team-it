# Bacheca di squadra

Dopo il merge eseguire **API beta** e poi **Frontend Pages** dallo stesso commit.
La Function usa la tabella delle squadre già configurata. Non occorrono nuove risorse o migrazioni.
Prima di integrare la 2.0 includere anche `bacheca.js` tra i file di `scripts/pages.cjs` e `sw.js`.

## Pubblicazione

Da **Squadra → Gestisci annunci → Crea nuovo annuncio** il caposquadra può scegliere
un'illustrazione, scrivere testo, titolo ed etichetta, attivare il cuore e impostare le date.
La pubblicazione immediata parte oggi. La scadenza predefinita comprende sette giorni di calendario.
Inizio e fine sono giorni inclusi nel fuso Europe/Rome. L'anteprima non invia dati.

Gli auguri di Nonna Papera non sono più un annuncio globale. Per inviarli a Lasagne
aprire la bacheca di Lasagne, selezionare **Modello Nonna Papera**, controllare la
scadenza e pubblicare. Il modello e gli SVG sono pubblici. I messaggi compilati
e la loro associazione alla squadra restano nel backend. Chi aveva chiuso gli
auguri globali vedrà comunque il nuovo messaggio della squadra.

## Lettura e reazioni

Al caricamento, dopo le regole e gli eventuali annunci globali, vengono mostrati
gli annunci attivi non ancora chiusi, dal più recente. Gli inviti hanno precedenza
sulla bacheca. Se il giocatore ha già iniziato a digitare quando risponde l'API,
gli annunci restano disponibili per la prossima apertura. Si possono sempre
riaprire da **Squadra → Bacheca** durante la validità. Un cuore è facoltativo,
una sola volta per profilo. La X ed Esc chiudono senza reagire. Se la conferma
di lettura non raggiunge il server, il banner potrà ricomparire.

Le modifiche mantengono letture e reazioni. Creare un nuovo annuncio per
riproporlo a tutti. L'amministratore può rimuovere i messaggi scaduti.
La bacheca viene aggiornata all'apertura della squadra, senza polling.

## Dati e verifiche

`GET /teams` include gli annunci nel profilo della squadra. Solo l'amministratore
riceve anche i programmati e gli scaduti. `POST /teams/{id}/announcements`
riceve le azioni create, edit, delete, seen e react. Il backend determina l'identità
dal profilo autenticato. Per modifiche ed eliminazioni verifica anche la versione.
Nessun elenco di chi ha reagito viene esposto.

La proprietà JSON `notices` della riga squadra è limitata a 30.000 unità UTF-16,
incluso lo storico. Se piena, eliminare vecchi annunci. Una riga di ricevute per
squadra e profilo registra solo identificativi e stati. Gli ID eliminati vengono
rimossi alla successiva scrittura delle ricevute del profilo. Gli aggiornamenti
usano transazioni nella partizione directory con controllo ETag.

Test locali, dalla radice con Playwright e Chromium disponibili:

```sh
(cd api && npm test)
node --test test/*.test.js
node test/announcement.cjs
node test/bacheca.cjs
```

Per Chromium di sistema impostare CHROMIUM_PATH. Il test browser usa solo dati
in memoria e intercetta le richieste API.
