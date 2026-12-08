# Runbook beta

## Contratto e prerequisiti

Il repository `marco-svitol/wordle-team-it-infra` gestisce Function Flex Consumption Node 22, SQL,
identita e rete. La subnet integrata della Function deve avere il Service
Endpoint `Microsoft.Sql` e la regola di rete SQL corrispondente. Usare il
normale hostname `SQL_SERVER_FQDN=<server>.database.windows.net`, non un
hostname privato: la Function usa TLS con verifica del certificato. La
managed identity assegnata dall'utente deve essere associata alla Function.
Per la policy SQL Redirect, inclusa Default da Azure, la rete deve consentire
in uscita verso il service tag `Sql.<region>` TCP 1433 e 11000-11999;
verificare NSG e instradamento nel repository infrastrutturale.
Il deploy applicativo non legge lo state Terraform e non esegue Terraform,
migrazioni o modifiche al firewall.

App settings predisposte dall'infrastruttura:

- `SQL_SERVER_FQDN`, `SQL_DATABASE_NAME`, `SQL_MANAGED_IDENTITY_CLIENT_ID`.
- `ENTRA_EXTERNAL_TENANT_ID`, `ENTRA_AUTHORITY`, `API_CLIENT_ID`.

`SQL_MANAGED_IDENTITY_CLIENT_ID` e il client ID della user-assigned managed
identity, non il suo principal/object ID. Non impostare `SQL_AUTH_MODE` in
Azure: `azure-cli` e previsto soltanto per sviluppare in locale. Configurare
CORS della Function per l'origine Pages effettiva, inclusa l'autorizzazione
agli header `Authorization` e `Content-Type` e ai metodi GET, POST e PUT.

Nell'environment GitHub `beta` impostare le variabili non segrete
`AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`, `AZURE_DEPLOY_CLIENT_ID` e
`AZURE_FUNCTION_APP_NAME`. Il primo e il tenant operativo Azure, distinto da
`ENTRA_EXTERNAL_TENANT_ID` dei giocatori. La credenziale federata deve
accettare il subject `repo:marco-svitol/wordle-team-it:environment:beta` e
l'identita di deploy deve avere i permessi sul solo Function App necessari
al deploy. L'environment puo avere approvazioni e restrizioni di branch.

Impostare anche queste variabili pubbliche nello stesso environment:

```text
API_BASE_URL=https://<function-app>.azurewebsites.net/api
ENTRA_EXTERNAL_TENANT_ID=<external-tenant-id>
ENTRA_AUTHORITY=https://<tenant>.ciamlogin.com/<external-tenant-id>
SPA_CLIENT_ID=<spa-client-id>
API_SCOPE=api://<api-client-id>/access_as_user
SPA_REDIRECT_URI=https://marco-svitol.github.io/wordle-team-it/
```

Le registrazioni Entra External ID devono prevedere il redirect SPA esatto,
lo scope delegato `access_as_user` e il consenso appropriato; configurare
token di accesso v2 per l'API (audience uguale a `API_CLIENT_ID`). Verificare
che i metadati OIDC dell'authority siano raggiungibili. Questi valori sono
pubblici: non inserire segreti o credenziali nel frontend. MSAL Browser viene
caricato da jsDelivr con versione fissata e controllo di integrita e usa
Authorization Code con PKCE.

Squadre conserva la sessione nella cache locale di MSAL per poterla
riprendere alla riapertura del browser. Entra decide la durata dei token e
può richiedere un nuovo accesso quando il rinnovo silenzioso non è possibile.

Per mostrare una guida anche nella pagina ospitata da Entra, nel tenant
External aprire **Company branding → Default sign-in experience →
Sign-in form → Sign-in page text**. Per esempio:

```text
Dopo aver confermato il codice, attendi il ritorno al gioco.
Se il reindirizzamento non si completa, [riapri Wordle Team IT](https://marco-svitol.github.io/wordle-team-it/).
```

Il testo di Entra vale per le schermate di accesso e registrazione. Quando
il browser torna al gioco, Squadre mostra l'avanzamento e propone un link
in una nuova scheda se l'accesso tarda o fallisce.

## Locale

Servono Node.js 22, Azure Functions Core Tools v4 e Azurite. Eseguire
`npm ci --prefix api` e `npm test --prefix api`. Per avviare la Function,
creare `api/local.settings.json` partendo da `api/local.settings.example.json`
con valori dell'ambiente di collaudo, avviare Azurite e lanciare
`npm run build --prefix api`, poi `func start` nella directory `api`. In
locale `SQL_AUTH_MODE=azure-cli` usa l'utente di `az login`; occorrono accesso
alla rete SQL e autorizzazioni sui dati. Non usare quest'opzione in Azure.

Per il frontend configurare localmente i valori pubblici di `config.js`,
usando un redirect localhost registrato nella SPA e `API_BASE_URL` che
termini in `/api`. Servire la directory del repository via HTTP e aprire il
sito nel browser; il solo gioco funziona anche senza configurazione squadra.
Non committare valori locali in sostituzione del file di esempio. Le chiavi
in `local.settings.json` non devono contenere segreti committati.

## Migrazioni dal PC amministrativo

Operazione di rilascio separata, non eseguita da Actions o dalla Function.
Servono Bash, Azure CLI autenticata nel tenant operativo, `sqlcmd` **Go**
(non la variante ODBC), accesso HTTPS e TCP 1433, permessi Azure per creare e
rimuovere regole firewall del server e un amministratore Entra di Azure SQL
con permessi DDL e `CREATE USER`. Il server deve consentire l'accesso pubblico
filtrato dal firewall; verificare che l'IP sia quello pubblico in uscita del
PC/VPN, non l'IP privato. Verificare che non siano impostate credenziali
ambientali alternative che possano prevalere sul login Azure CLI. Il server
SQL deve poter risolvere la managed identity in Entra; in presenza di nomi
duplicati predisporre preventivamente la risoluzione corretta.

```sh
az login --tenant <tenant-operativo>
az account set --subscription <subscription-id>
export SQL_RESOURCE_GROUP=<resource-group-sql>
export SQL_SERVER_NAME=<server>
export SQL_SERVER_FQDN=<server>.database.windows.net
export SQL_DATABASE_NAME=<database>
export SQL_IDENTITY_NAME=<nome-user-assigned-identity>
export SQL_MANAGED_IDENTITY_CLIENT_ID=<client-id-user-assigned-identity>
export SQL_ADMIN_IP=<singolo-ipv4-pubblico-del-pc>
bash sql/admin-release.sh
```

Lo script crea una regola univoca limitata a quel singolo IP, crea l'utente
SQL Entra se necessario e verifica che il SID del service principal
corrisponda al client ID;
applica solo le migrazioni pendenti, assegna permessi DML sulle sole tabelle
richieste e verifica le tabelle e il registro delle versioni. Il runtime non
riceve DDL. Non sovrascrivere o modificare una migrazione gia applicata:
aggiungere un nuovo file numerato, compatibile con la versione API corrente.

Lo script tenta di eliminare la regola anche in caso di errore, SIGINT o
SIGTERM. Se la rimozione fallisce, segnala il nome da rimuovere manualmente;
in caso di interruzione non intercettabile, perdita di rete o arresto del PC,
controllare sempre e cancellare manualmente l'eventuale regola residua.
La propagazione del firewall puo richiedere tempo: in caso di errore verificare
la rimozione e ripetere l'operazione. Per applicare solo le migrazioni su una
connessione gia autorizzata, dopo `az login` e con `SQL_SERVER_FQDN` e
`SQL_DATABASE_NAME` impostati, eseguire `bash sql/migrate.sh`.

## Rilascio e collaudo

1. Rivedere e applicare le migrazioni con il procedimento amministrativo.
   Per cambi futuri usare una sequenza expand, deploy compatibile, migrazione
   dati e solo infine contract; provare vecchia e nuova API sullo schema
   esteso prima di rimuovere campi o vincoli.
2. Avviare manualmente `API beta`: compila e testa Node 22, crea il pacchetto
   con dipendenze di produzione e usa `azure/login` OIDC e
   `Azure/functions-action` per Flex Consumption. Non apre il firewall.
3. Avviare separatamente `Frontend Pages`. Il build legge le sei variabili
   pubbliche dall'environment `beta`; se sono tutte vuote la pubblicazione
   resta solo gioco singolo, se sono parziali il build fallisce. GitHub Pages
   deve usare Actions e l'environment `github-pages` deve essere autorizzato.
4. Verificare `/api/health` senza SQL, poi login External ID, creazione,
   controlli fra utenti e classifica. Con due account provare un invito
   dopo il redirect: il nome della squadra e il nickname di chi invita
   devono comparire prima di scegliere se accettare o rifiutare. Il nuovo
   giocatore deve salvare il nickname prima di poter accettare. Verificare
   che rifiutare non aggiunga il giocatore alla squadra. Fermare o lasciare
   sospendere SQL, verificare il 503 e il risultato pendente, riattivare SQL e
   verificare il reinvio senza duplicati. Provare anche un retry identico dopo
   la finestra, un risultato scaduto non registrato e invii concorrenti.
   Completare una sfida con un profilo membro di due squadre e verificare
   il riepilogo, il selettore della squadra, il nickname nella schermata
   principale e la copia del link di invito.
5. Verificare DNS, TLS, Service Endpoint, managed identity, regole firewall,
   tempi di riattivazione SQL, CORS e credenziale OIDC nell'ambiente Azure.
   Questi aspetti non sono dimostrabili dai test locali con servizi simulati.

Le connessioni SQL sono aperte solo durante le richieste dati e chiuse dopo
l'uso. In caso di timeout o errore transitorio vengono tentate al massimo tre
connessioni; un errore temporaneo SQL produce HTTP 503. Nessun health check
interroga il database. Gli invii pendenti sono associati a tenant, oggetto e
puzzle nel browser; un retry identico e idempotente anche fuori finestra, un
nuovo risultato e accettato soltanto per oggi o ieri a Roma. Se la risposta
di scadenza arriva, il risultato rimane visibile come scaduto. I dati locali
possono essere persi cancellando storage o cambiando browser.

Nel MVP l'esito e dichiarato dal browser: non e una prova antifrode. I punti
vanno da 6 a 1 per vittorie in 1-6 tentativi e 0 per sconfitte; la settimana
va da lunedi a domenica a Roma. Ogni squadra conta solo risultati registrati
dopo l'ingresso; fino al completamento odierno del richiedente mostra solo
chi ha giocato ed esclude i punti odierni dalla classifica.
