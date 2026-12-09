# Runbook beta

Il gioco usa `API_BASE_URL` sul frontend. Il workflow **API beta** usa
`AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`, `AZURE_DEPLOY_CLIENT_ID` e
`AZURE_FUNCTION_APP_NAME` nell'environment GitHub `beta`.

Il browser conserva una chiave locale. L'API usa il suo hash per trovare
profilo e appartenenza. Squadre e inviti usano la stessa partizione con
scritture condizionate dagli ETag. I risultati sono in partizioni per
giocatore con una riga per giorno di Europe/Rome. Dopo il cambio di storage
i link d'invito ancora validi e le chiavi dei browser continuano a funzionare.

## Migrazione da Azure SQL

1. Nel repo infrastrutturale, eseguire il piano e l'apply beta con la
   tabella `WordleTeams`. Il piano deve conservare il database SQL. Ottenere
   endpoint, nome e ID della tabella con
   `terraform output -json table_storage_import`.
2. Sul PC dell'amministratore, usare Node 22, Azure CLI nel tenant operativo
   e Go sqlcmd. Verificare che l'utente Azure CLI abbia accesso amministrativo
   a SQL e **Storage Table Data Contributor** sulla tabella. Assegnare il
   ruolo data-plane con ambito `table_resource_id` se necessario. Preparare
   il repo applicativo con `npm ci --prefix api` e
   `npm run build --prefix api`.
3. Dalla radice del repo, impostare questi valori. Lo script apre il
   firewall SQL solo per l'IPv4 indicato e rimuove la regola al termine.

   ```bash
   export SQL_RESOURCE_GROUP=rg-wordle-beta
   export SQL_SERVER_NAME="<server SQL>"
   export SQL_SERVER_FQDN="$SQL_SERVER_NAME.database.windows.net"
   export SQL_DATABASE_NAME=wordle-team-it
   export SQL_IDENTITY_NAME=wordle-team-it-beta-runtime
   export SQL_MANAGED_IDENTITY_CLIENT_ID="$(az identity show \
     --resource-group "$SQL_RESOURCE_GROUP" --name "$SQL_IDENTITY_NAME" \
     --query clientId -o tsv)"
   export SQL_ADMIN_IP="<IPv4 pubblico attuale>"
   export WORDLE_TABLE_ENDPOINT="<table_endpoint da Terraform>"
   export WORDLE_TABLE_NAME="<table_name da Terraform>"
   bash sql/admin-release.sh --table-check
   ```

   Il controllo legge i conteggi e rileva eventuali profili con più squadre.
   Se esistono, risolvere le appartenenze in SQL prima di proseguire.

4. Durante una breve finestra di manutenzione delle squadre, eseguire
   `bash sql/admin-release.sh --table-cutover`. Il comando blocca l'accesso
   SQL della vecchia API, drena le scritture precedenti tramite lock SQL,
   copia i dati e confronta chiavi e valori prima di abilitare la tabella.
   L'import mantiene profili, squadre, appartenenze, inviti e risultati.
   Dopo un'interruzione, ripetere il comando mentre il blocco SQL è attivo.
   Le righe già copiate devono corrispondere al database.
5. Con l'import completato, eseguire **API beta** e verificare dal sito
   una squadra esistente, un invito e il salvataggio di un risultato.
   `GET /api/health` controlla solo la Function. Poi eseguire
   **Frontend Pages** per pubblicare la nuova descrizione della classifica.

Se occorre interrompere il passaggio **prima di pubblicare la nuova API**,
`bash sql/admin-release.sh --table-abort` riabilita l'accesso SQL della
vecchia API. Se l'import era parziale, una nuova migrazione deve partire
da una tabella vuota dedicata oppure da una copia parziale ancora identica
ai dati SQL. Dopo che la nuova API accetta scritture, SQL contiene solo
lo storico al momento della migrazione. Un eventuale ritorno a SQL richiede
copiare anche le nuove modifiche. La rimozione di SQL è un'operazione
separata, successiva al collaudo.

## Locale

Usare Node 22, Azure Functions Core Tools v4 e Azurite. Copiare
`api/local.settings.example.json` in `api/local.settings.json` e creare
la tabella `WordleTeams` in Azurite. Da radice, dopo la build, inizializzare
la tabella vuota:

```bash
WORDLE_TABLE_NAME=WordleTeams WORDLE_TABLE_CONNECTION_STRING=UseDevelopmentStorage=true \
  node api/scripts/import-table.cjs --empty
```

Per eseguire i test di transazione e import contro Azurite:

```bash
TEST_TABLE_CONNECTION_STRING=UseDevelopmentStorage=true npm test --prefix api
```
