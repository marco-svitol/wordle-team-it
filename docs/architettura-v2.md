# Par-le in squadra 2.0

Riferimento progettuale del 13 dicembre 2026. La data di rilascio resta da scegliere. Per le misure effettive e le istruzioni operative consultare il [runbook](calendario-v2.md).

## Partita e calendario

Tutti ricevono la stessa parola di 4, 5 o 6 lettere per la giornata di Roma. Restano sei tentativi. Una vittoria vale 7 meno il numero di tentativi, una sconfitta zero. La lunghezza non modifica il punteggio. Restano le classifiche settimanale e generale, con le regole attuali di parità e visibilità.

Il calendario privato integra stagioni, festività italiane fisse e mobili e giornate senza tema. La selezione editoriale deve privilegiare termini comuni, limitare ripetizioni e famiglie troppo simili e verificare che ogni soluzione sia un tentativo ammesso. La distribuzione 18,46% / 61,54% / 20% e le 7.000–9.000 soluzioni sono ipotesi da validare. La prima lunghezza che esaurisce le parole disponibili determina la durata senza ripetizioni.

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

Conservare profili, squadre, amministratori, inviti e risultati memorizzati senza azzeramenti o conversioni. Verificare accesso a lasagne e ruolo di Marco. Testare le tre lunghezze, la classifica a punteggio invariato, il cambio di giorno, la modalità offline e la riservatezza del nuovo calendario.

## Aiuto facoltativo e banner

Il banner di Par-le 2.0 si chiude con la × e ricorda la scelta sul dispositivo. Dopo il primo tentativo si può spendere una riga per rivelare una posizione, dando priorità alle lettere gialle, oppure per escludere fino a 3, 4 o 5 lettere assenti dalla soluzione in base alla lunghezza. La scelta nel menu conferma la spesa. Annulla non consuma alcuna riga.

L’aiuto è disponibile una sola volta, fuori dalla modalità difficile, quando restano almeno due tentativi e almeno due posizioni da scoprire. La condivisione indica l’aiuto con 💡. La riga usata conta già nei tentativi trasmessi alla squadra e non richiede una nuova penalità.
