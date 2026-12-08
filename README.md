# Par🇮🇹le

## Calendario e rilascio del frontend

Il puzzle cambia a mezzanotte di Europe/Rome. Una partita iniziata
conserva il proprio giorno anche dopo mezzanotte, fino al completamento.
Le statistiche locali esistenti non vengono cancellate. I salvataggi
precedenti senza `puzzleId` vengono associati al calendario solo se la
soluzione corrisponde alla data romana del loro timestamp; quelli
discordanti sono conservati in `legacyGameHistory` nel localStorage.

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

Per configurazione, migrazioni e collaudo della beta consultare il
[runbook](docs/beta.md). Squadre richiede l'API; il gioco singolo
e la condivisione rimangono utilizzabili quando non sono disponibili.

https://marco-svitol.github.io/wordle-team-it/

Una versione italiana (non ufficiale) di [WORDLE](https://www.nytimes.com/games/wordle/index.html).

Dizionari presi da https://github.com/napolux/paroleitaliane e https://github.com/sigmasaur/AnagramSolver

# English

An italian version of https://www.nytimes.com/games/wordle/index.html.

Current status is beta: it should mostly work, usage might find issues.

Italian words taken from https://github.com/napolux/paroleitaliane and https://github.com/sigmasaur/AnagramSolver

Apart from English translation, the actual work was to replace two list of words in the original javascript. The hint for this came to me from: https://bert.org/2021/11/24/the-best-starting-word-in-wordle/

Run `nim r itLines` and replace two lines in wordle-it.js to regenerate.

To reset state (also works for original wordle), type in console of your browser: `window.localStorage.clear()`
