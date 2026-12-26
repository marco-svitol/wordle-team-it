# Runbook beta

Per la versione 2.0 seguire il [runbook del calendario](calendario-v2.md).
Conservare WordleTeamsV1 e i dati locali. Prima di pubblicare il frontend è necessario
popolare WordleDailySolutionsV1 e rendere disponibile la nuova API.

## Rilascio

1. Eseguire il piano e l'apply beta nel repo infrastrutturale per aggiungere
   `WordleDailySolutionsV1` e configurare la Function con la sua identità gestita.
   I dati e le risorse SQL precedenti sono fuori da questo rilascio.
2. Configurare `API_BASE_URL`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`,
   `AZURE_DEPLOY_CLIENT_ID` e `AZURE_FUNCTION_APP_NAME` nell'environment
   GitHub `beta` del repo applicativo. Eseguire **API beta**.
3. Eseguire **Frontend Pages**. Nel browser, aprire **Squadra**, creare
   una squadra e copiare il link. Aprire il link in un secondo profilo,
   accettarlo, completare una partita e verificare la classifica.
   `GET /api/health` controlla solo la Function.

Squadre, profili e inviti usano la stessa partizione per scritture
condizionate dagli ETag. I risultati sono in partizioni per giocatore
con una riga per giorno di Europe/Rome.

## Locale

Usare Node 22, Azure Functions Core Tools v4 e Azurite. Copiare
`api/local.settings.example.json` in `api/local.settings.json`,
creare `WordleTeamsV1` e `WordleDailySolutionsV1` in Azurite e inserire una riga di prova per oggi e avviare la Function. L'API usa
direttamente la tabella vuota.

Per eseguire i test di transazione contro Azurite:

```bash
TEST_TABLE_CONNECTION_STRING=UseDevelopmentStorage=true npm test --prefix api
```
