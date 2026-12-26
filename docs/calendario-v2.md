# Calendario 2.0 e rilascio diretto

Il calendario usa giorni civili di Roma. Il passaggio avviene nella data scelta dall’operatore. Nessun azzeramento delle squadre e nessuna riconciliazione dei risultati beta. I vecchi client possono continuare a giocare una parola diversa. Chiedere di aggiornare la pagina senza cancellare i dati locali.

## Dizionari e licenze

Le liste pubbliche accettano solo righe di 4–6 lettere da a a z, convertite in minuscolo e deduplicate. Le forme accentate sono giocabili se è presente anche la grafia senza accenti. Una forma accettata come tentativo può essere inadatta come soluzione.

| Lunghezza | Solo lista 280k | Tentativi combinati | Zipf ≥ 3 | Lista 60k e Zipf ≥ 3,3 |
|---|---:|---:|---:|---:|
| 4 | 1.246 | 2.811 | 1.194 | 596 |
| 5 | 6.032 | 8.860 | 2.624 | 1.480 |
| 6 | 11.800 | 19.355 | 3.406 | 1.834 |

I 31.026 tentativi comprendono 7.224 forme sopra la prima soglia. Il filtro prudente produce 3.910 candidati prima delle esclusioni e delle aggiunte editoriali. Le frequenze includono anche sigle, nomi e omografi. Una revisione umana resta necessaria. Con il 61,54% di partite da cinque lettere, 1.480 candidati coprirebbero al massimo circa sei anni e mezzo prima delle esclusioni. Non è garantito un ciclo ventennale.

- [Napolux](https://github.com/napolux/paroleitaliane#licenza) dichiara MIT e segnala provenienza ignota di alcune liste. Includiamo l’avviso in LICENSE anche sul sito. Usiamo la copia locale da 60k e le liste da [280k](https://raw.githubusercontent.com/napolux/paroleitaliane/master/paroleitaliane/280000_parole_italiane.txt) e [660k](https://raw.githubusercontent.com/napolux/paroleitaliane/master/paroleitaliane/660000_parole_italiane.txt), oltre alle integrazioni in dict/editorial.txt. Sono escluse la lista delle coniugazioni CC BY-SA 3.0 e la raccolta aggregata. Gli hash delle due fonti scaricate sono bloccati nello script. Per rigenerare dalla radice usare `python scripts/dictionaries.py /percorso/280000_parole_italiane.txt /percorso/660000_parole_italiane.txt`.
- [wordfreq 3.1.1](https://pypi.org/project/wordfreq/3.1.1/) fornisce frequenze italiane per il solo strumento editoriale locale. Codice Apache 2.0, dati CC BY-SA 4.0 con attribuzioni specifiche indicate a monte. Non distribuire tabelle di frequenza, punteggi o cataloghi derivati senza riesaminare attribuzioni e condivisione allo stesso modo.
- [LibreOffice italiano](https://github.com/LibreOffice/dictionaries/blob/master/it_IT/README_it_IT.txt) dichiara GPLv3 per l’estensione. Le forme flesse sono interessanti ma richiedono un flusso di generazione e distribuzione separato. Nessun dato incorporato.
- AnagramSolver e Parolette hanno condizioni ancora da chiarire per la raccolta storica. Restano esclusi dalla generazione dei tre nuovi dizionari. La storia già pubblicata viene ricostruita a partire da dict/parole.txt. Verificare i diritti sull’archivio e sul codice e sugli asset ereditati prima del rilascio pubblico. Morph-it!, CoLFIS, SUBTLEX-IT e Wikizionario restano alternative da approfondire, senza importare materiale con condizioni non verificate.

## Preparazione privata

Usare Python 3.12 con `python -m pip install wordfreq==3.1.1` in un ambiente virtuale e Node 22 con `npm ci --prefix api`. Conservare i file generati fuori dal checkout in una cartella privata, mai negli artifact Pages, nei log o in Git. Sostituire le date di esempio con il cutoff effettivo.

```sh
python scripts/season.py 2027-01-01 "$HOME/prima.private.json" --days 365
node api/scripts/calendar.cjs "$HOME/prima.private.json" 2027-01-01
```

La generazione casuale comprende archivio dal 3 gennaio 2022, correzioni storiche, festività italiane, Pasqua e ricorrenze mobili, parole stagionali e giornate ordinarie. La ripartizione è circa 18,46% / 61,54% / 20%. Il generatore esclude le ultime 365 soluzioni beta e le parole già assegnate nel nuovo ciclo. Controllare nomi propri, termini offensivi o poco comuni, ripetizioni semantiche e aderenza al tema. Per escludere parole usare `--exclude /percorso/esclusioni.txt` prima dell’approvazione. Dopo modifiche private rieseguire la validazione. Conservare il file approvato perché una nuova estrazione cambia l’ordine.

Per estendere la copertura impostare come nuova data iniziale il giorno successivo all’ultima riga e passare il file precedente completo. Il validatore continua a usare il cutoff originale.

```sh
python scripts/season.py 2028-01-01 "$HOME/seconda.private.json" --previous "$HOME/prima.private.json" --days 366
node api/scripts/calendar.cjs "$HOME/seconda.private.json" 2027-01-01
```

## Ordine di rilascio

1. Verificare il piano della [PR infra 5](https://github.com/marco-svitol/wordle-team-it-infra/pull/5). Dopo il rilascio infra controllare WordleDailySolutionsV1 e WORDLE_DAILY_TABLE_NAME. Usare un operatore Azure CLI autorizzato sulla sola tabella per l’importazione. Impostare WORDLE_TABLE_ENDPOINT allo storage applicativo corretto.
2. Solo per la pubblicazione esplicita, aggiungere `--publish` al comando di validazione Node. Scrive blocchi mensili in ordine, ignora date identiche e si ferma sui conflitti. I mesi già scritti restano salvati in caso di interruzione. Riprendere con lo stesso file. La tabella usa il mese YYYY-MM come PartitionKey e la data YYYY-MM-DD come RowKey.
3. Distribuire API beta. Verificare GET /api/daily e GET /api/archive/YYYY-MM, inclusa l’esclusione di oggi e delle date future dall’archivio. La soluzione odierna è visibile al giocatore. Monitorare i 503 e la data finale riportata dal validatore. Preparare l’estensione almeno un mese prima dell’esaurimento.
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
