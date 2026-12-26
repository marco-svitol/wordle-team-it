import { TableClient, odata } from "@azure/data-tables";
import { HttpResponseInit } from "@azure/functions";
import { tableClient } from "./table-store";

const calendar = require("./calendar.js") as { puzzleId(now: number): string };
type Entry = { puzzleId: string; word: string };
let client: TableClient | undefined;
export function storage() {
  const name = process.env.WORDLE_DAILY_TABLE_NAME;
  if (!name || name === process.env.WORDLE_TABLE_NAME) throw new Error("Missing calendar");
  return client ??= tableClient(name);
}

function entry(id: string, word: unknown): Entry {
  if (typeof word !== "string" || !/^[a-z]{4,6}$/.test(word)) throw new Error("Invalid word");
  return { puzzleId: id, word };
}

async function read(id: string) {
  return (await storage().getEntity(id.slice(0, 7), id)).word;
}

export async function history(month: string, today: string) {
  const filter = odata`PartitionKey eq ${month} and RowKey lt ${today}`;
  const result: Entry[] = [];
  for await (const row of storage().listEntities({ queryOptions: { filter } })) {
    const id = row.rowKey;
    if (id && id.startsWith(month + "-") && id < today) result.push(entry(id, row.word));
  }
  return result.reverse();
}

export function dailyHandler(load = read, archive = history) {
  // Share one pending read per instance. A failed read must be retryable.
  let cached: { day: string; value: Promise<Entry> } | undefined;
  return async (month?: string, now = Date.now()): Promise<HttpResponseInit> => {
    const today = calendar.puzzleId(now);
    const headers = { "Cache-Control": "no-store" };
    try {
      if (month !== undefined) {
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || month < "2022-01" || month > today.slice(0, 7))
          return { status: 400, headers };
        return { status: 200, headers, jsonBody: await archive(month, today) };
      }
      if (cached?.day !== today) {
        const value = load(today).then(word => entry(today, word));
        cached = { day: today, value };
        value.catch(() => { if (cached?.value === value) cached = undefined; });
      }
      const result = await cached.value;
      return { status: 200, headers, jsonBody: { ...result, length: result.word.length, maxAttempts: 6, rulesVersion: 2 } };
    } catch {
      return { status: 503, headers: { ...headers, "Retry-After": "15" }, jsonBody: { error: "calendar_unavailable" } };
    }
  };
}
