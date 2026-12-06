import { AzureCliCredential, ManagedIdentityCredential } from "@azure/identity";
import sql from "mssql";
import { isTransientSqlError, retrySql } from "./retry";

export class SqlUnavailableError extends Error {
  constructor(cause: unknown) {
    super("Database temporarily unavailable", { cause });
  }
}

export async function usingConnection<T, C extends { close(): Promise<unknown> }>(
  open: () => Promise<C>, operation: (connection: C) => Promise<T>,
): Promise<T> {
  let connection: C | undefined;
  try {
    connection = await retrySql(open);
    return await operation(connection);
  } catch (error) {
    if (isTransientSqlError(error)) throw new SqlUnavailableError(error);
    throw error;
  } finally {
    if (connection) await connection.close().catch(() => undefined);
  }
}

export async function withDatabase<T>(operation: (pool: sql.ConnectionPool) => Promise<T>): Promise<T> {
  return usingConnection(async () => {
    const server = process.env.SQL_SERVER_FQDN;
    const database = process.env.SQL_DATABASE_NAME;
    const clientId = process.env.SQL_MANAGED_IDENTITY_CLIENT_ID;
    if (!server || !database || (!clientId && process.env.SQL_AUTH_MODE !== "azure-cli")) {
      throw new Error("SQL configuration is incomplete");
    }
    if (!/^[a-z0-9-]+\.database\.windows\.net$/i.test(server)) throw new Error("Invalid SQL_SERVER_FQDN");
    const credential = process.env.SQL_AUTH_MODE === "azure-cli"
      ? new AzureCliCredential()
      : new ManagedIdentityCredential({ clientId: clientId! });
    const accessToken = await credential.getToken("https://database.windows.net/.default", { abortSignal: AbortSignal.timeout(15000) });
    const pool = new sql.ConnectionPool({
      server, database,
      authentication: { type: "azure-active-directory-access-token", options: { token: accessToken.token } },
      options: { encrypt: true, trustServerCertificate: false },
      connectionTimeout: 30000,
      requestTimeout: 30000,
      pool: { min: 0, max: 1, idleTimeoutMillis: 1000 },
    });
    try { return await pool.connect(); }
    catch (error) { await pool.close().catch(() => undefined); throw error; }
  }, operation);
}