# Par-le in squadra

[Gioca a Par-le in squadra](https://marco-svitol.github.io/wordle-team-it/)

## Crediti

- Par-le in squadra è un fork di **Parle**, l'adattamento italiano di **Pietro Peterlongo**. [Parle](https://pietroppeter.github.io/wordle-it/) · [Profilo GitHub dell’autore](https://github.com/pietroppeter) · [Repository di Parle](https://github.com/pietroppeter/wordle-it)
- **Wordle** è stato creato da **Josh Wardle** e acquisito da **The New York Times** nel 2022. [Wordle](https://www.nytimes.com/games/wordle/index.html) · [Annuncio dell’acquisizione](https://www.nytimes.com/2022/01/31/business/media/new-york-times-wordle.html)
- Le liste storiche derivano da **paroleitaliane** di napolux e da **AnagramSolver** di sigmasaur. **Parolette** ha fornito spunti per altre parole. [paroleitaliane](https://github.com/napolux/paroleitaliane) · [AnagramSolver](https://github.com/sigmasaur/AnagramSolver) · [Parolette](https://parolette.netlify.app/) · [Come è stato costruito il dizionario](dict/index.html)


### Provenienza e licenze

Il README di Parle documenta che il JavaScript dell'adattamento italiano
deriva dal JavaScript originale di Wordle. La licenza per la redistribuzione di quel codice e degli asset
ereditati resta da verificare. La MIT in [LICENSE](LICENSE) riguarda
i contributi originali di Par-le in squadra.
[README di Parle](https://github.com/pietroppeter/wordle-it#readme)

- **paroleitaliane** di Francesco Napoletano è distribuito con licenza MIT.
  Il testo originale è incluso in [LICENSE](LICENSE).
- Il dizionario di **AnagramSolver** riunisce fonti con condizioni proprie.
  Il README upstream cita paroleitaliane, dizionario-it di flodolo,
  Wikizionario e un vocabolario digitale di cui omette il nome.
  La licenza per la redistribuzione dell'intera raccolta e delle liste
  ricavate da **Parolette** resta da verificare.
  [Fonti del dizionario di AnagramSolver](https://github.com/sigmasaur/AnagramSolver#italian-dictionary--lista-di-parole-italiane)
- Il font **Clear Sans Bold** è di Intel Corporation, © 2012, con licenza
  Apache 2.0 inclusa in [LICENSE](LICENSE).
  [Clear Sans](https://github.com/intel/clear-sans)

## Calendario e rilascio del frontend

Il puzzle cambia a mezzanotte di Europe/Rome. Una partita iniziata
conserva il proprio giorno anche dopo mezzanotte, fino al completamento.
La versione 2.0 usa parole di 4, 5 o 6 lettere, sei tentativi e fino a due aiuti. Ogni aiuto costa un punto, con un minimo di zero punti.
La rotazione automatica rispetta sei anni civili tra soluzioni identiche. Il timer richiede l’attivazione esplicita con il catalogo privato.
Il [progetto](docs/architettura-v2.md) e il [runbook](docs/calendario-v2.md) descrivono dizionari, licenze e preparazione del calendario privato.
I profili e le squadre restano invariati.

Per verificare il calendario con Node.js:

```sh
for zone in UTC America/Los_Angeles Asia/Tokyo Pacific/Kiritimati; do
	TZ="$zone" node test/calendar.test.js
done
```

Il workflow `Frontend Pages` si avvia manualmente e pubblica il sito
statico tramite GitHub Pages dopo i test. Configurare Pages per usare
GitHub Actions e autorizzare l'environment `github-pages` prima del
rilascio. Il workflow non modifica risorse Azure.

In Impostazioni, la versione del frontend viene da `package.json` e la
build corrisponde al commit pubblicato da GitHub Pages.

Per configurazione, rilascio e collaudo della beta consultare il
[runbook](docs/beta.md). La prima apertura giornaliera richiede una connessione e la configurazione API.
Dopo il caricamento è possibile giocare offline. Per riaprire la pagina offline
serve il completamento della cache del service worker.

## Backup delle statistiche personali

In **Impostazioni → Backup delle statistiche**, usa **Esporta statistiche**
per ottenere un file JSON con le partite giocate, la distribuzione dei
tentativi e la serie. Sul nuovo dispositivo, apri la stessa sezione e
seleziona **Importa statistiche**. L'importazione sostituisce le statistiche
personali del browser dopo la conferma.

Se vuoi ritrovare anche il nickname, la squadra e i punti già pubblicati,
seleziona **Includi il profilo squadra** prima dell'esportazione. Conserva
quel file in un posto privato. Chi lo ha può usare il tuo profilo squadra.

## English

Par-le in squadra is a beta fork of Pietro Peterlongo’s Italian adaptation
of Josh Wardle’s Wordle. See [Credits](#crediti) for the original projects
and Italian word-list sources.
