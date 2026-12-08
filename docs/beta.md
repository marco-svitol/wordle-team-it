# Runbook beta

## Accesso alle squadre

Il sito usa solo la variabile pubblica GitHub Actions **API_BASE_URL**, ad
esempio https://wordle-beta-fn-409b1411.azurewebsites.net/api. Nella stessa
scheda **Settings → Environments → beta** del repository applicativo,
**API beta** usa **AZURE_TENANT_ID**, **AZURE_SUBSCRIPTION_ID**,
**AZURE_DEPLOY_CLIENT_ID** e **AZURE_FUNCTION_APP_NAME** per il deploy OIDC.

I giocatori creano o raggiungono una squadra con un nickname. Il browser
genera una chiave casuale e la conserva nello spazio locale del sito. SQL
conserva il digest della chiave. Il link d'invito permette di vedere
squadra e mittente e di scegliere se partecipare. La chiave del browser
resta separata dal link. Cancellare lo spazio locale del sito o passare
a un altro browser fa perdere la partecipazione associata alla chiave.

Squadre apre direttamente la classifica della squadra corrente. Ogni
partecipante può creare o raggiungere una squadra alla volta. Se il
fondatore lascia, gli inviti precedenti scadono e il primo membro ancora
presente diventa il responsabile. Le appartenenze preesistenti restano
visibili finché il giocatore decide quali lasciare.

## Reset della beta e deploy

La migrazione **002_accountless** elimina i profili, le squadre, gli
inviti e i risultati del vecchio flusso. Conserva il registro migrazioni.
Per questo rilascio, eseguirla sul database **wordle-team-it** del server
beta prima di pubblicare l'API e il frontend. Il vecchio API non può usare
le nuove tabelle durante il passaggio.

Dal repository applicativo, con Bash, Azure CLI nel tenant operativo e
**Go sqlcmd**, impostare i valori sul proprio PC:

    export SQL_RESOURCE_GROUP=rg-wordle-beta
    export SQL_SERVER_NAME=wordle-beta-sql-409b1411
    export SQL_SERVER_FQDN="$SQL_SERVER_NAME.database.windows.net"
    export SQL_DATABASE_NAME=wordle-team-it
    export SQL_IDENTITY_NAME=wordle-team-it-beta-runtime
    export SQL_MANAGED_IDENTITY_CLIENT_ID="$(az identity show \
      --resource-group "$SQL_RESOURCE_GROUP" --name "$SQL_IDENTITY_NAME" \
      --query clientId -o tsv)"
    export SQL_ADMIN_IP="<IPv4 pubblico attuale>"
    bash sql/admin-release.sh

Lo script usa una regola firewall temporanea per il solo IPv4 impostato,
applica le migrazioni e riassegna i permessi SQL all'identità della
Function. Dopo l'esecuzione, verificare che la regola sia stata rimossa.
Se lo script segnala un errore di rimozione, usare il nome della regola
che scrive in output per rimuoverla da Azure.

Per abilitare l'uscita da una squadra su un database già aggiornato,
rieseguire **sql/admin-release.sh** prima di pubblicare l'API. Il comando
aggiunge i permessi di uscita, revoca inviti e passaggio di responsabilità.
Le migrazioni già registrate vengono saltate.

1. Eseguire **API beta** e verificare la risposta di GET /api/health.
2. Eseguire **Frontend Pages**. Lasciare **API_BASE_URL** vuota per
   pubblicare il solo gioco in modalità singola.
3. Creare una squadra in un browser, copiare il link e aprirlo in un
   secondo profilo o in incognito. Verificare anteprima, nickname,
   conferma esplicita, rifiuto, esiti e classifica.
4. Verificare che un browser estraneo non possa leggere la classifica
   senza partecipare e che un invito scaduto venga respinto.
5. Chiudere e riaprire il browser. Le squadre devono ricomparire nello
   stesso profilo. La partita singola usa il suo salvataggio locale.

## Locale

Usare Node.js 22, Azure Functions Core Tools v4 e Azurite. Eseguire
**npm ci --prefix api** e **npm test --prefix api**. Creare
**api/local.settings.json** dall'esempio locale, configurare SQL e
accedere con **az login**. La modalità locale **SQL_AUTH_MODE=azure-cli**
richiede una regola firewall e i permessi SQL del chiamante. Il runtime
Azure usa la managed identity configurata da Terraform.

La Function integra il Service Endpoint Microsoft.Sql. Il frontend
chiama il normale hostname Azure Functions oltre a conservare
localmente il risultato pendente quando SQL è indisponibile. Per un
problema SQL temporaneo, l'API restituisce HTTP 503; GET /api/health
verifica la Function senza interrogare SQL.
