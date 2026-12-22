import { randomUUID } from "node:crypto";
import { directory, update, type Change, type Row, type Store } from "./table-store";
import { TeamError } from "./team-error";

const calendar: { puzzleId(date: number): string } = require("./calendar.js");
const illustrations = ["nonna-papera", "torta", "regalo", "cuore", "fiori", "trofeo", "albero", "megafono"];
type Notice = {
  id: string; version: string; title: string; message: string; button: string; image: string;
  start: string; end: string; reaction: boolean; count: number;
};
type Receipts = Record<string, "seen" | "reacted">;

function field(value: unknown, limit: number) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > limit || /[\x00-\x08\x0b-\x1f]/.test(value))
    throw new TeamError(400, "invalid_announcement");
  return value.trim();
}

function date(value: unknown) {
  const day = field(value, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day)
    throw new TeamError(400, "invalid_announcement");
  return day;
}

function status(item: Notice, today: string) {
  return item.start > today ? "scheduled" : item.end < today ? "expired" : "active";
}

function notices(team: Row): Notice[] {
  return JSON.parse(String(team.notices || "[]"));
}

function receiptKey(team: Row, player: string) {
  return "notice-state-" + team.rowKey + "-" + player;
}

export async function visibleNotices(store: Store, team: Row, player: string, now: number) {
  const today = calendar.puzzleId(now);
  const items = notices(team).filter(item => team.owner === player || status(item, today) === "active");
  if (!items.length) return [];
  const row = await store.get(directory, receiptKey(team, player));
  const receipts: Receipts = JSON.parse(String(row?.receipts || "{}"));
  return items.map(item => ({
    ...item, status: status(item, today), seen: Boolean(receipts[item.id]), reacted: receipts[item.id] === "reacted",
  }));
}

// The team ETag also changes on every membership or ownership change.
// Keep its board and each player's receipts in the same atomic batch.
export async function writeNotice(store: Store, team: Row, player: string, data: Record<string, unknown>, now: number) {
  const items = notices(team);
  const today = calendar.puzzleId(now);
  const { action, id } = data;
  const item = items.find(n => n.id === id);
  const changes: Change[] = [];
  if (action === "seen" || action === "react") {
    if (!item || status(item, today) !== "active") throw new TeamError(404, "announcement_unavailable");
    if (action === "react" && !item.reaction) throw new TeamError(400, "invalid_announcement");
    const rowKey = receiptKey(team, player);
    const previous = await store.get(directory, rowKey);
    const receipts: Receipts = JSON.parse(String(previous?.receipts || "{}"));
    if (receipts[item.id] === "reacted" || (receipts[item.id] && action === "seen")) return { count: item.count };
    receipts[item.id] = action === "react" ? "reacted" : "seen";
    if (action === "react") item.count++;
    const fields = { receipts: JSON.stringify(Object.fromEntries(items.filter(n => receipts[n.id]).map(n => [n.id, receipts[n.id]]))) };
    changes.push(previous ? update(previous, fields) : ["create", { partitionKey: directory, rowKey, ...fields }]);
  } else {
    if (team.owner !== player) throw new TeamError(403, "forbidden");
    if (action !== "create" && action !== "edit" && action !== "delete") throw new TeamError(400, "invalid_announcement");
    if (action !== "create" && (!item || data.version !== item.version)) throw new TeamError(409, "announcement_changed");
    if (action === "delete") {
      items.splice(items.indexOf(item!), 1);
    } else {
      const start = data.start === null ? today : date(data.start);
      const end = date(data.end);
      const image = field(data.image, 32);
      if (end < today || start > end || !illustrations.includes(image) || typeof data.reaction !== "boolean")
        throw new TeamError(400, "invalid_announcement");
      const fields = {
        start, end, image, reaction: data.reaction, version: randomUUID(),
        title: field(data.title, 60), message: field(data.message, 150), button: field(data.button, 32),
      };
      if (action === "edit") Object.assign(item!, fields);
      else items.unshift({ ...fields, id: randomUUID(), count: 0 });
    }
  }
  // Azure Table string properties are limited to 64 KiB in UTF-16.
  const serialized = JSON.stringify(items);
  if (serialized.length > 30000) throw new TeamError(409, "board_full");
  await store.commit([update(team, { notices: serialized }), ...changes]);
  return { count: item?.count };
}
