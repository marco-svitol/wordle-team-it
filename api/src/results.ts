import { activeStore, directory, profileKey, resultPartition, statusOf, timestamp, type Store } from "./table-store";
import type { Player } from "./auth";

const calendar: { puzzleId(date: Date | number): string; index(id: string): number } = require("./calendar.js");
export type Result = { puzzleId: string; attempts: number | null };
type ResultOutcome = "saved" | "conflict" | "expired" | "profile_required";

export function validResult(value: unknown): value is Result {
  if (!value || typeof value !== "object") return false;
  const result = value as Result;
  if (typeof result.puzzleId !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(result.puzzleId)) return false;
  const date = new Date(result.puzzleId + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === result.puzzleId &&
    (result.attempts === null || Number.isInteger(result.attempts) && result.attempts >= 1 && result.attempts <= 6);
}

export async function storeResult(store: Store, player: Player, result: Result, now = new Date()): Promise<ResultOutcome> {
  const key = player.id.toString("hex");
  const profile = await store.get(directory, profileKey(key));
  if (!profile) return "profile_required";
  const partition = resultPartition(key);
  const existing = await store.get(partition, result.puzzleId);
  const attempts = result.attempts ?? 0;
  if (existing) return existing.attempts === attempts ? "saved" : "conflict";
  const difference = calendar.index(calendar.puzzleId(now)) - calendar.index(result.puzzleId);
  if (difference !== 0 && difference !== 1) return "expired";
  try {
    await store.create({
      partitionKey: partition, rowKey: result.puzzleId, attempts,
      createdAt: timestamp(now), membership: String(profile.membership ?? ""),
    });
    return "saved";
  } catch (error) {
    if (statusOf(error) !== 409) throw error;
    const winner = await store.get(partition, result.puzzleId);
    if (!winner) throw error;
    return winner.attempts === attempts ? "saved" : "conflict";
  }
}

export async function saveResult(player: Player, result: Result, now?: Date) {
  return storeResult(await activeStore(), player, result, now);
}
