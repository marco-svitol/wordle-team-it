# Par-le in squadra 2.0

Riferimento progettuale del 13 dicembre 2026. La data di rilascio resta da scegliere. Per le misure effettive e le istruzioni operative consultare il [runbook](calendario-v2.md).

## Partita e calendario

Tutti ricevono la stessa parola di 4, 5 o 6 lettere per la giornata di Roma. Restano sei tentativi. Una vittoria vale max(0, 7 − tentativi − aiuti). Una sconfitta vale zero. La lunghezza non modifica il punteggio. Restano le classifiche settimanale e generale, con le regole attuali di parità e visibilità.

Il calendario privato integra stagioni, festività italiane fisse e mobili e giornate senza tema. La selezione editoriale deve privilegiare termini comuni, limitare ripetizioni e famiglie troppo simili e verificare che ogni soluzione sia un tentativo ammesso. La distribuzione annua obiettivo è 25% / 55% / 20%. Circa il 30% delle date è riservato a ricorrenze e stagioni. Una soluzione può tornare dal sesto anniversario civile, con il 29 febbraio spostato al 1° marzo negli anni senza bisestile. La sequenza viene rimescolata progressivamente. La Function estende la copertura mensile in anticipo dopo l’attivazione esplicita nella tabella privata.

## Dizionari

Separare le liste pubbliche dei tentativi per lunghezza dal catalogo privato delle soluzioni. Prima di scegliere le fonti, verificare licenze e attribuzioni anche per le liste derivate. Il README segnala questioni aperte per AnagramSolver e Parolette.

| File locale | 4 lettere | 5 lettere | 6 lettere |
|---|---:|---:|---:|
| dict/60_000_parole.txt | 924 | 2.730 | 4.773 |
| dict/dictionary.txt | 3.025 | 9.191 | 22.790 |

Conteggi per singolo file di righe distinte in minuscolo da a a z, senza accenti. Le fonti si sovrappongono. Confrontare con il dizionario italiano Hunspell e Morph-it! per le forme flesse, con una fonte di frequenza per la familiarità. Misurare il contributo di parole comuni mancanti su un campione per lunghezza. Esplicitare le regole su accenti, nomi propri e varianti.

## Applicazione e infrastruttura

- GitHub Pages serve griglia dinamica, tastiera, animazioni, dizionari e condivisione. Il browser valuta i tentativi e conserva partita e statistiche. Rendere disponibili offline gli asset e il dizionario dopo il primo caricamento. Accodare i risultati offline secondo la finestra esistente.
- La Function esistente determina la data Europe/Rome. GET /api/daily restituisce solo la partita odierna. Aggiornare la cache al cambio di data. L’archivio espone solo giornate passate. La soluzione odierna è ispezionabile. Escludere le future da frontend, repository pubblici e log.
- Aggiungere via Terraform WordleDailySolutionsV1 allo storage esistente. Verificare i permessi della managed identity e predisporre il caricamento privato del calendario. Conservare WordleTeamsV1 e il formato dei risultati con puzzleId e attempts.
- Dimensionare per 40.000 giocatori al giorno. Misurare picchi, latenza iniziale, cache, telemetria e costi delle squadre separatamente. Nessuna richiesta per singolo tentativo.

## Passaggio diretto dalla beta

Pubblicare direttamente la nuova versione alla data scelta, preferibilmente a mezzanotte italiana. Avvisare i beta tester di aggiornare la pagina. Nessun periodo parallelo, calendario di compatibilità, blocco per versione o riconciliazione dei risultati. Sono accettabili discordanze tra client vecchi e nuovi e l’interruzione di una partita beta. Non cancellare i dati del sito per aggiornare il client.

Conservare profili, squadre, amministratori, inviti e risultati memorizzati senza azzeramenti o conversioni. Verificare accesso a lasagne e ruolo di Marco. Testare le tre lunghezze, la classifica con e senza aiuti, il cambio di giorno, la modalità offline e la riservatezza del nuovo calendario.

## Aiuti e banner

Il banner di Par-le 2.0 si chiude con la × e ricorda la scelta sul dispositivo. Dopo il primo tentativo si possono chiedere al massimo due aiuti, con almeno una parola valida giocata tra i due. Ogni aiuto costa un punto e lascia libere tutte le righe per i sei tentativi. Annullare la scelta non costa punti. La modalità difficile e l’ultima posizione da indovinare restano senza aiuti.

Ogni volta si può scegliere se rivelare una posizione, dando priorità alle lettere gialle, oppure escludere fino a 3, 4 o 5 lettere assenti dalla soluzione in base alla lunghezza. Gli indizi già ottenuti restano visibili e non vengono ripetuti. Il secondo aiuto può essere dello stesso tipo del primo. La condivisione mostra una lampadina per ogni aiuto e solo le righe giocate.

Il client salva gli indizi nella partita locale e invia solo il numero di aiuti con il risultato, anche quando ritenta un invio offline. Il server convalida il conteggio e calcola i punti delle classifiche. Come per i tentativi, il conteggio è dichiarato dal client. I vecchi risultati senza il campo hints sono conteggiati con zero aiuti. Le statistiche personali continuano a registrare i tentativi effettivi. Rilasciare le API prima del frontend.

## Editoriale e Campionato

Il frontend pubblico ricava la lunghezza dalla parola giornaliera. Il selettore 4/5/6 è riservato alla demo. La scelta Sistema segue le preferenze del dispositivo per tema e movimento. Le impostazioni esplicite restano locali. DM Sans e Fraunces sono inclusi nella cache con le licenze distribuite in fonts/.

La classifica settimanale somma i punteggi delle sfide da lunedì a domenica secondo la data di Roma. Il Campionato somma i premi delle settimane precedenti alla settimana della sfida visualizzata. Il primo ottiene 10 punti, il secondo 6, il terzo 4. Dal quarto si riceve 1 punto se si è pubblicata almeno una partita, anche senza risolverla. Gli assenti ricevono 0 punti. Due primi prendono entrambi 10 punti e chi segue è terzo. Un invio tardivo valido può aggiornare i risultati della domenica.

La risposta include championshipMembers e conserva allTimeMembers per i client precedenti. Il calcolo usa lo storico disponibile delle iscrizioni correnti, senza salvare copie dei risultati. Le uscite e le nuove iscrizioni possono modificare i piazzamenti passati. Non esiste un albo immutabile delle settimane chiuse.
