import { odata, TableClient, type TransactionAction } from "@azure/data-tables";
import { AzureCliCredential, ManagedIdentityCredential } from "@azure/identity";

type Values = Record<string, string | number | boolean | undefined>;
export type Row = Values & { partitionKey: string; rowKey: string; etag?: string };
export type Change = TransactionAction;
export interface Store {
  get(partition: string, key: string): Promise<Row | undefined>;
  list(partition: string, from?: string, until?: string): AsyncIterable<Row>;
  create(row: Row): Promise<void>;
  commit(changes: Change[]): Promise<void>;
}

export const directory = "directory";
export const readyKey = "schema-v1";
export const profileKey = (player: string) => "player-" + player;
export const teamKey = (team: string) => "team-" + team;
export const memberPrefix = (team: string) => "member-" + team + "-";
export const inviteKey = (hash: string) => "invite-" + hash;
export const resultPartition = (player: string) => "results-" + player;
export const timestamp = (date: Date) => date.toISOString().replace("Z", "0000Z");

export function statusOf(error: unknown): number | undefined {
  return (error as { statusCode?: number } | null)?.statusCode;
}
export function contention(error: unknown): boolean {
  return [409, 412, 404].includes(statusOf(error) ?? 0);
}

export class StorageUnavailableError extends Error {}
export function storageUnavailable(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code;
  return error instanceof StorageUnavailableError || [408, 429, 500, 502, 503, 504].includes(statusOf(error) ?? 0)
    || ["ECONNRESET", "ECONNREFUSED", "ETIMEDOUT", "ENOTFOUND", "REQUEST_SEND_ERROR"].includes(code ?? "");
}

export function tableClient(migration = false): TableClient {
  const name = process.env.WORDLE_TABLE_NAME;
  const endpoint = process.env.WORDLE_TABLE_ENDPOINT;
  const identity = process.env.WORDLE_TABLE_CLIENT_ID;
  if (!name) throw new Error("WORDLE_TABLE_NAME is required");
  if (process.env.WORDLE_TABLE_CONNECTION_STRING) {
    return TableClient.fromConnectionString(process.env.WORDLE_TABLE_CONNECTION_STRING, name);
  }
  if (!endpoint || (!migration && !identity)) throw new Error("Table Storage configuration is incomplete");
  return new TableClient(endpoint.replace(/\/$/, ""), name, migration ? new AzureCliCredential() : new ManagedIdentityCredential({ clientId: identity }));
}

function withKeys(entity: Values): Row {
  if (typeof entity.partitionKey !== "string" || typeof entity.rowKey !== "string") {
    throw new Error("Table entity is missing its key");
  }
  return { ...entity, partitionKey: entity.partitionKey, rowKey: entity.rowKey };
}

export class AzureTableStore implements Store {
  constructor(private client: TableClient) {}

  async get(partition: string, key: string): Promise<Row | undefined> {
    try { return withKeys(await this.client.getEntity<Values>(partition, key)); }
    catch (error) {
      if (statusOf(error) === 404 && (error as { code?: string }).code !== "TableNotFound") return;
      throw error;
    }
  }

  async *list(partition: string, from?: string, until?: string): AsyncIterable<Row> {
    const filter = from === undefined || until === undefined
      ? odata`PartitionKey eq ${partition}`
      : odata`PartitionKey eq ${partition} and RowKey ge ${from} and RowKey lt ${until}`;
    for await (const entity of this.client.listEntities<Values>({ queryOptions: { filter } })) yield withKeys(entity);
  }

  async create(row: Row) { await this.client.createEntity(row); }
  async commit(changes: Change[]) { await this.client.submitTransaction(changes); }
}

let store: Store | undefined;
export async function activeStore(): Promise<Store> {
  if (store) return store;
  const candidate = new AzureTableStore(tableClient());
  const schema = await candidate.get(directory, readyKey);
  if (schema?.schemaVersion !== 1) throw new StorageUnavailableError("Table Storage import is pending");
  return store = candidate;
}

export function update(row: Row, fields: Values): Change {
  if (!row.etag) throw new Error("Table update requires an ETag");
  return ["update", { partitionKey: row.partitionKey, rowKey: row.rowKey, ...fields }, "Merge", { etag: row.etag }];
}
