# Calendario 2.0 e rilascio diretto

Il calendario usa giorni civili di Roma. Il passaggio avviene nella data scelta dall’operatore. Nessun azzeramento delle squadre e nessuna riconciliazione dei risultati beta. I vecchi client possono continuare a giocare una parola diversa. Chiedere di aggiornare la pagina senza cancellare i dati locali.

## Dizionari e licenze

Le liste pubbliche accettano solo righe di 4–6 lettere da a a z, convertite in minuscolo e deduplicate. Le forme accentate sono giocabili se è presente anche la grafia senza accenti. Una forma accettata come tentativo può essere inadatta come soluzione.

| Lunghezza | Solo lista 280k | Tentativi combinati | Zipf ≥ 3 | Lista 60k e Zipf ≥ 3,3 |
|---|---:|---:|---:|---:|
| 4 | 1.246 | 2.811 | 1.194 | 596 |
| 5 | 6.032 | 8.860 | 2.624 | 1.480 |
| 6 | 11.800 | 19.355 | 3.406 | 1.834 |

I 31.026 tentativi comprendono 7.224 forme sopra la prima soglia. Il filtro prudente produce 3.910 candidati prima delle esclusioni e delle aggiunte editoriali. Le frequenze includono anche sigle, nomi e omografi. Il catalogo editoriale effettivo è separato dai tentativi. Le soglie servono alla valutazione e non vengono rieseguite a ogni estrazione.

- [Napolux](https://github.com/napolux/paroleitaliane#licenza) dichiara MIT e segnala provenienza ignota di alcune liste. Includiamo l’avviso in LICENSE anche sul sito. Usiamo la copia locale da 60k e le liste da [280k](https://raw.githubusercontent.com/napolux/paroleitaliane/master/paroleitaliane/280000_parole_italiane.txt) e [660k](https://raw.githubusercontent.com/napolux/paroleitaliane/master/paroleitaliane/660000_parole_italiane.txt), oltre alle integrazioni in dict/editorial.txt. Sono escluse la lista delle coniugazioni CC BY-SA 3.0 e la raccolta aggregata. Gli hash delle due fonti scaricate sono bloccati nello script. Per rigenerare dalla radice usare `python scripts/dictionaries.py /percorso/280000_parole_italiane.txt /percorso/660000_parole_italiane.txt`.
- [wordfreq 3.1.1](https://pypi.org/project/wordfreq/3.1.1/) fornisce frequenze italiane per il solo strumento editoriale locale. Codice Apache 2.0, dati CC BY-SA 4.0 con attribuzioni specifiche indicate a monte. Non distribuire tabelle di frequenza, punteggi o cataloghi derivati senza riesaminare attribuzioni e condivisione allo stesso modo.
- [LibreOffice italiano](https://github.com/LibreOffice/dictionaries/blob/master/it_IT/README_it_IT.txt) dichiara GPLv3 per l’estensione. Le forme flesse sono interessanti ma richiedono un flusso di generazione e distribuzione separato. Nessun dato incorporato.
- AnagramSolver e Parolette hanno condizioni ancora da chiarire per la raccolta storica. Restano esclusi dalla generazione dei tre nuovi dizionari. La storia già pubblicata viene ricostruita a partire da dict/parole.txt. Verificare i diritti sull’archivio e sul codice e sugli asset ereditati prima del rilascio pubblico. Morph-it!, CoLFIS, SUBTLEX-IT e Wikizionario restano alternative da approfondire, senza importare materiale con condizioni non verificate.

## Preparazione privata

Usare Python 3 e Node 22 con `npm ci --prefix api`. Conservare il catalogo approvato e la prima stagione in una directory riservata fuori dal checkout, mai negli artifact Pages, nei log o in Git. Per la sola simulazione non servono le credenziali Azure. Esempio per il 1° gennaio 2027, da adattare alla data effettiva.

```sh
PRIVATE="$HOME/parle-private"
CAT="$PRIVATE/balanced.private.json"
FILE="$PRIVATE/2027.private.json"
CUTOFF=2027-01-01
# Solo per una nuova estrazione. Saltare se il file è già preparato.
python scripts/season.py "$CUTOFF" "$FILE" --catalog "$CAT" --days 365
# Controllo senza scritture su Azure.
node api/scripts/calendar.cjs "$FILE" "$CUTOFF" --catalog "$CAT"
```

Il catalogo contiene un array `words` di soluzioni approvate e una mappa `themes` da mese MM, ricorrenza MM-DD o evento mobile (carnevale, palme, pasqua, pasquetta, mamma) ad array di parole. Ogni voce deve appartenere ai dizionari pubblici. La revisione elimina le voci escluse sia da words sia dai relativi temi. Mantenere riserve separate per mesi e festività. Una nuova estrazione cambia l'ordine e richiede una nuova validazione. Non sostituire i giorni pubblicati.

Il calendario parte dall'archivio del 3 gennaio 2022. Dal passaggio a 2.0 ogni parola rispetta sei anni civili di distanza anche dall'ultima occorrenza beta disponibile. L'anno ordinario prevede 91 parole di 4 lettere, 201 di 5 e 73 di 6. Le 110 giornate a tema includono le feste e le date mobili. Gli arrotondamenti sono cumulativi per anno. Per un avvio in corso d'anno è preferibile il primo giorno del mese. Terminare sempre l'importazione automatica a fine mese. Se i giorni richiesti non consentono di soddisfare le quote, la generazione si ferma.

Per simulare un'estensione prima dell'attivazione, usare ad esempio `python scripts/season.py 2028-01-01 "$PRIVATE/test.private.json" --catalog "$CAT" --previous "$FILE" --days 366`. Il validatore continua a usare il cutoff originale.

## Attivazione e controllo

Dopo la verifica Terraform, impostare WORDLE_TABLE_ENDPOINT e accedere con Azure CLI. Per abilitare la rotazione usare il comando seguente **solo al momento della pubblicazione autorizzata**.

```sh
node api/scripts/calendar.cjs "$FILE" "$CUTOFF" --catalog "$CAT" --publish
```

L'importatore inserisce le date mancanti e poi crea la configurazione nella partizione `rotation-v1`, riga `active`, di WordleDailySolutionsV1. Senza --catalog resta disponibile il solo caricamento statico. Il catalogo compresso è un dato riservato. La compressione non lo cifra. Limitare l'accesso diretto alla tabella. Non usare il file di revisione o il vecchio calendario a percentuali diverse.

La Function `extendCalendar` viene eseguita alle 03:10 UTC con la configurazione UTC predefinita. Se manca la configurazione o enabled è false resta inattiva. Controlla il campo through e, se necessario, aggiunge un mese per esecuzione fino alla fine del mese corrispondente dell'anno successivo. Legge al massimo la finestra utile per il vincolo di sei anni e non coinvolge le richieste dei giocatori. Usa solo inserimenti per le soluzioni e un aggiornamento condizionale per l'avanzamento. Se il checkpoint fallisce dopo la scrittura mensile, il tentativo successivo riconosce il mese completo.

Controllare l'esecuzione del timer, i log di copertura e gli errori in Application Insights. In caso di lacune, mesi incompleti o riserve insufficienti, verificare la tabella e il catalogo prima di intervenire. Per sospendere solo il rinnovo impostare enabled a false sulla riga di controllo. Le date già caricate restano valide. L'importatore non sostituisce configurazioni diverse da quella già attiva.

## Ordine di rilascio

1. Verificare il piano della [PR infra 5](https://github.com/marco-svitol/wordle-team-it-infra/pull/5). Dopo il rilascio infra controllare WordleDailySolutionsV1 e WORDLE_DAILY_TABLE_NAME. Usare un operatore Azure CLI autorizzato sulla sola tabella per l’importazione. Impostare WORDLE_TABLE_ENDPOINT allo storage applicativo corretto.
2. Solo per la pubblicazione esplicita, aggiungere `--publish` al comando di validazione Node. Scrive blocchi mensili in ordine, ignora date identiche e si ferma sui conflitti. I mesi già scritti restano salvati in caso di interruzione. Riprendere con lo stesso file. La tabella usa il mese YYYY-MM come PartitionKey e la data YYYY-MM-DD come RowKey.
3. Distribuire API beta. Verificare GET /api/daily e GET /api/archive/YYYY-MM, inclusa l’esclusione di oggi e delle date future dall’archivio. La soluzione odierna è visibile al giocatore. Monitorare i 503 e la data finale riportata dal validatore. Verificare il primo rinnovo e intervenire se la copertura scende sotto undici mesi.
4. Pubblicare Frontend Pages al cutoff. Verificare griglia, ripresa offline, inviti, punteggi settimanali e generali, ruolo di Marco in lasagne. Nessuna migrazione. Per tornare indietro ripubblicare il frontend precedente con un worker che sostituisca la cache v2. Non eliminare localStorage.
5. Misurare in staging tempi di risposta, concorrenza per istanza, letture e telemetria. Il test locale con 40.000 chiamate simulate verifica la condivisione della lettura su una singola istanza. Non misura la capacità di Azure o i costi.

## Controlli locali

```sh
node --test test/*.test.js
npm test --prefix api
python -m unittest discover -s test -p '*_test.py'
node scripts/pages.cjs
```

Il sito statico viene assemblato in una directory nuova. Il service worker salva solo gli asset pubblici, senza URL di invito o risposte API. I risultati offline sono inviabili per la giornata corrente e la precedente. Per una nuova parola occorre tornare online.

Per il test mobile installare playwright-core 1.66 in un percorso temporaneo di Node e indicare il binario Chromium. Per il test dati avviare Azurite Table 3.35 locale in memoria sulla porta standard, dopo la compilazione API. Il test usa una tabella con nome casuale ed elimina solo quella nell’emulatore.

```sh
CHROMIUM=/usr/bin/chromium NODE_PATH=/percorso/node_modules node test/offline.cjs
node api/scripts/check-azurite.cjs
```

## Checklist operativa per il rilascio Editoriale

- [ ] Confermare la data italiana di passaggio. Controllare calendario e distribuzione 4/5/6 per quella data. Validare il file privato, conservarlo fuori da Git e non rigenerarlo dopo l’importazione.
- [ ] Salvare gli SHA pubblicati di API e Pages prima del rilascio. Verificare un backup privato del profilo amministratore.
- [ ] In wordle-team-it-infra integrare la PR #5 su feature/initial-commit. Avviare Terraform beta su quel ramo con plan. Verificare il piano, che WordleTeamsV1 e i dati esistenti siano preservati e che non siano previste rimozioni inattese. Avviare apply sullo stesso commit. Il workflow ricalcola il piano. Verificare la tabella e la configurazione della Function.
- [ ] Eseguire l’importazione descritta sopra con una sessione Azure CLI autorizzata. Verificare account e copertura delle date, inclusa la giornata corrente. Se l’importazione fallisce fermarsi prima del deploy.
- [ ] Integrare la PR #21 in wordle-team-it su feature/initial-commit. Avviare API beta da quel ramo. Verificare data, lunghezza e disponibilità di daily, archivio senza date future o odierne e lettura delle classifiche. Non registrare risposte con le parole nei log.
- [ ] Alla data stabilita, eseguire Frontend Pages sullo stesso commit. Controllare aggiornamento cache, partite, inviti, bacheca, backup, amministratore e punteggi. Se serve un rollback seguire le indicazioni sopra. Il backend conserva i campi usati dal frontend precedente.

I test browser richiedono playwright-core con Chromium. Eseguire test/editoriale.cjs e test/offline.cjs con CHROMIUM, test/announcement.cjs e test/bacheca.cjs con CHROMIUM_PATH. Per la bacheca compilare prima la API.
