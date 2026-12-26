import { championship } from "./championship";
import { visibleNotices, writeNotice } from "./announcements";
import { TeamError } from "./team-error";
export { TeamError } from "./team-error";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Player } from "./auth";
import {
  activeStore, contention, directory, inviteKey, memberPrefix, profileKey, resultPartition, teamKey,
  update, StorageUnavailableError, type Change, type Row, type Store,
} from "./table-store";

const calendar: { puzzleId(date: Date | number): string; index(id: string): number } = require("./calendar.js");
function text(value: unknown, max: number): string {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) throw new TeamError(400, "invalid_input");
  return value.trim();
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function teamId(value: unknown): string {
  if (typeof value !== "string" || !uuid.test(value)) throw new TeamError(400, "invalid_team");
  return value.toLowerCase();
}
function tokenKey(value: unknown): string {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(value)) throw new TeamError(400, "invalid_invite");
  return inviteKey(createHash("sha256").update(value).digest("hex"));
}

async function changeMembership<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 5; attempt++) {
    try { return await operation(); }
    catch (error) {
      if (!contention(error)) throw error;
    }
  }
  throw new StorageUnavailableError("Concurrent updates to the team");
}

type Standing = {
  nickname: Row["nickname"];
  played: boolean;
  attempts: number | null;
  lastResult: { puzzleId: string; attempts: number | null; hints?: number; points: number } | null;
  weeks: Map<number, number>;
  weekly: number;
  allTime: number;
  isYou: boolean;
};

export function teamService(store: Store, clock = Date.now) {
  function profileChange(player: string, existing: Row | undefined, nickname: string | undefined, team: string, membership: string): Change {
    if (existing) return update(existing, { team, membership });
    if (!nickname) throw new TeamError(409, "profile_required");
    return ["create", { partitionKey: directory, rowKey: profileKey(player), nickname, team, membership }];
  }

  function member(team: string, player: string, nickname: string, membership: string): Row {
    return { partitionKey: directory, rowKey: memberPrefix(team) + player, player, nickname, membership, joinedAt: new Date().toISOString() };
  }

  function roster(id: string) {
    const prefix = memberPrefix(id);
    return store.list(directory, prefix, prefix.slice(0, -1) + ".");
  }

  function manageableMembers(members: Row[], owner: string) {
    return members.filter(member => member.player !== owner)
      .map(member => ({ membershipId: member.membership, nickname: member.nickname }))
      .sort((a, b) => String(a.nickname).localeCompare(String(b.nickname)));
  }

  async function detachMember(team: Row, profile: Row, member: Row, fields = { active: true }) {
    // The team and profile ETags guard the roster deletion in the same batch.
    await store.commit([update(team, fields), update(profile, { team: "", membership: "" }), ["delete", member]]);
  }

  async function invitation(key: string) {
    const invite = await store.get(directory, key);
    if (!invite || Number(invite.expiresAt) <= Date.now()) throw new TeamError(404, "invalid_invite");
    const id = String(invite.team);
    const team = await store.get(directory, teamKey(id));
    const legacy = invite.inviter === undefined;
    if (!team?.active || (legacy && team.inviteEpoch !== invite.inviteEpoch)) throw new TeamError(404, "invalid_invite");
    const sender = await store.get(directory, profileKey(String(legacy ? team.owner : invite.inviter)));
    if (sender?.team !== id || (!legacy && sender.membership !== invite.inviterMembership)) throw new TeamError(404, "invalid_invite");
    return { id, team, sender };
  }

  return {
    async listTeams(player: Player) {
      const key = player.id.toString("hex");
      const profile = await store.get(directory, profileKey(key));
      const id = profile?.team;
      const team = id ? await store.get(directory, teamKey(String(id))) : undefined;
      const nickname = profile?.nickname ?? null;
      if (!team?.active || !profile?.membership) return { teams: [], teamLimit: 1, nickname };
      const announcements = await visibleNotices(store, team, key, clock());
      return { teams: [{ id, name: team.name, nickname, owner: team.owner === key, announcements }], teamLimit: 1, nickname };
    },

    async announcement(player: Player, value: string, data: Record<string, unknown>) {
      const id = teamId(value), key = player.id.toString("hex");
      return changeMembership(async () => {
        const team = await store.get(directory, teamKey(id));
        const profile = await store.get(directory, profileKey(key));
        if (!team?.active || profile?.team !== id || !profile.membership) throw new TeamError(403, "forbidden");
        return writeNotice(store, team, key, data, clock());
      });
    },

    async createTeam(player: Player, value: unknown, nickname: unknown, requestId: unknown) {
      const name = text(value, 80), id = requestId === undefined ? randomUUID() : teamId(requestId);
      const submitted = nickname === undefined ? undefined : text(nickname, 40);
      const key = player.id.toString("hex");
      return changeMembership(async () => {
        const [profile, team] = await Promise.all([store.get(directory, profileKey(key)), store.get(directory, teamKey(id))]);
        if (profile?.team === id && team?.owner === key) return { id, name: team.name };
        if (profile?.team) throw new TeamError(409, "team_limit_reached");
        if (team) throw new TeamError(409, "team_creation_conflict");
        const membership = randomUUID();
        await store.commit([
          profileChange(key, profile, submitted, id, membership),
          ["create", { partitionKey: directory, rowKey: teamKey(id), name, owner: key, active: true, inviteEpoch: randomUUID() }],
          ["create", member(id, key, String(profile?.nickname ?? submitted), membership)],
        ]);
        return { id, name };
      });
    },

    async createInvite(player: Player, value: string) {
      const id = teamId(value), key = player.id.toString("hex"), token = randomBytes(32).toString("base64url");
      return changeMembership(async () => {
        const [team, profile] = await Promise.all([
          store.get(directory, teamKey(id)), store.get(directory, profileKey(key)),
        ]);
        if (!team?.active || profile?.team !== id || !profile.membership) throw new TeamError(403, "forbidden");
        const row = { partitionKey: directory, rowKey: tokenKey(token), team: id,
          inviter: key, inviterMembership: profile.membership, expiresAt: Date.now() + 7 * 86400000 };
        const existing = await store.get(directory, row.rowKey);
        if (!existing) await store.commit([update(team, { active: true }), ["create", row]]);
        return { token };
      });
    },

    async previewInvite(value: unknown) {
      const { id, team, sender } = await invitation(tokenKey(value));
      return { id, name: team.name, inviter: sender.nickname };
    },

    async acceptInvite(player: Player, value: unknown, confirmed: unknown, nickname: unknown) {
      if (confirmed !== true) throw new TeamError(400, "invite_confirmation_required");
      const invite = tokenKey(value), key = player.id.toString("hex");
      const submitted = nickname === undefined ? undefined : text(nickname, 40);
      return changeMembership(async () => {
        const { id, team } = await invitation(invite);
        const profile = await store.get(directory, profileKey(key));
        if (profile?.team === id) return { id };
        if (profile?.team) throw new TeamError(409, "team_limit_reached");
        const membership = randomUUID();
        await store.commit([
          profileChange(key, profile, submitted, id, membership),
          update(team, { active: true }),
          ["create", member(id, key, String(profile?.nickname ?? submitted), membership)],
        ]);
        return { id };
      });
    },

    async leaveTeam(player: Player, value: string) {
      const id = teamId(value), key = player.id.toString("hex");
      let membership: string | number | boolean | undefined;
      return changeMembership(async () => {
        const [team, profile, current] = await Promise.all([
          store.get(directory, teamKey(id)), store.get(directory, profileKey(key)), store.get(directory, memberPrefix(id) + key),
        ]);
        if (!team || !profile || profile.team !== id || !current || current.membership !== profile.membership) return { id };
        if (membership !== undefined && current.membership !== membership) return { id };
        membership = current.membership;
        const fields = { active: true, owner: String(team.owner), inviteEpoch: String(team.inviteEpoch) };
        if (team.owner === key) {
          let successor: Row | undefined;
          for await (const candidate of roster(id)) {
            if (candidate.player === key) continue;
            if (!successor || String(candidate.joinedAt) < String(successor.joinedAt)) successor = candidate;
          }
          fields.active = Boolean(successor);
          fields.owner = String(successor?.player ?? key);
          fields.inviteEpoch = randomUUID();
        }
        await detachMember(team, profile, current, fields);
        return { id };
      });
    },

    async listManageableMembers(player: Player, value: string) {
      const id = teamId(value), key = player.id.toString("hex");
      const team = await store.get(directory, teamKey(id));
      if (!team?.active || team.owner !== key) throw new TeamError(403, "forbidden");

      const members = [];
      for await (const member of roster(id)) members.push(member);
      const current = await store.get(directory, teamKey(id));
      if (!current?.active || current.owner !== key) throw new TeamError(403, "forbidden");
      return { members: manageableMembers(members, key) };
    },

    async removeMember(player: Player, value: string, membership: string) {
      const id = teamId(value), key = player.id.toString("hex");
      if (!uuid.test(membership)) throw new TeamError(400, "invalid_member");
      const membershipId = membership.toLowerCase();
      return changeMembership(async () => {
        const team = await store.get(directory, teamKey(id));
        if (!team?.active || team.owner !== key) throw new TeamError(403, "forbidden");

        for await (const member of roster(id)) {
          if (member.membership !== membershipId) continue;
          if (member.player === key) throw new TeamError(409, "use_leave_team");

          const profile = await store.get(directory, profileKey(String(member.player)));
          if (profile?.team === id && profile.membership === membershipId) {
            await detachMember(team, profile, member);
          }
          break;
        }
        // A retry only targets the original membership, even if the player has rejoined.
        return { id };
      });
    },

    async teamDetails(player: Player, value: string, now = new Date(), requestedPuzzleId?: string) {
      const id = teamId(value), key = player.id.toString("hex");
      const today = calendar.puzzleId(now);
      const puzzleId = requestedPuzzleId ?? today;
      const challenge = new Date(puzzleId + "T00:00:00Z");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(puzzleId) || !Number.isFinite(challenge.getTime()) || challenge.toISOString().slice(0, 10) !== puzzleId) {
        throw new TeamError(400, "invalid_puzzle");
      }
      const daysAgo = calendar.index(today) - calendar.index(puzzleId);
      if (daysAgo !== 0 && daysAgo !== 1) throw new TeamError(400, "invalid_puzzle");
      challenge.setUTCDate(challenge.getUTCDate() - (challenge.getUTCDay() + 6) % 7);
      const monday = challenge.toISOString().slice(0, 10);

      const [profile, team] = await Promise.all([store.get(directory, profileKey(key)), store.get(directory, teamKey(id))]);
      if (profile?.team !== id || !team?.active) throw new TeamError(403, "forbidden");
      const reveal = Boolean(await store.get(resultPartition(key), puzzleId));
      const members = [];
      for await (const member of roster(id)) members.push(member);
      const rows: Standing[] = [];
      for (let offset = 0; offset < members.length; offset += 8) {
        rows.push(...await Promise.all(members.slice(offset, offset + 8).map(async member => {
          const weeks = new Map<number, number>();
          let played = false, attempts = null, lastResult = null, weekly = 0, allTime = 0;
          for await (const result of store.list(resultPartition(String(member.player)), "0000-00-00", puzzleId + "~")) {
            if (result.membership !== member.membership) continue;
            const playedAttempts = Number(result.attempts) || null;
            if (result.rowKey === puzzleId) {
              played = true;
              if (!reveal) continue;
              attempts = playedAttempts;
            }
            const hints = Number(result.hints ?? 0);
            const points = playedAttempts === null ? 0 : Math.max(0, 7 - playedAttempts - hints);
            allTime += points;
            if (result.rowKey >= monday) weekly += points;
            else {
              const week = Math.floor(calendar.index(result.rowKey) / 7);
              weeks.set(week, (weeks.get(week) ?? 0) + points);
            }
            lastResult = { puzzleId: result.rowKey, attempts: playedAttempts, points, ...(hints ? { hints } : {}) };
          }
          return { nickname: member.nickname, played, attempts, lastResult, weekly, allTime, weeks, isYou: member.player === key };
        })));
      }
      if ((await store.get(directory, profileKey(key)))?.membership !== profile.membership) throw new TeamError(403, "forbidden");

      const awards = championship(rows);
      const season = rows.map(({ nickname, isYou }, index) => ({ nickname, isYou, ...awards[index] }))
        .sort((a,b) => b.points - a.points || String(a.nickname).localeCompare(String(b.nickname)));
      let rankNumber = 0;
      const championshipMembers = season.map((entry, index) => {
        if (!index || entry.points !== season[index-1].points) rankNumber = index+1;
        return { ...entry, rank: rankNumber };
      });
      function rank(period: "weekly" | "allTime") {
        const sorted = rows.slice().sort((a, b) => b[period] - a[period] || String(a.nickname).localeCompare(String(b.nickname)));
        let position = 0;
        return sorted.map(({ weekly, allTime, weeks, ...row }, index) => {
          const points = period === "weekly" ? weekly : allTime;
          if (!index || points !== sorted[index - 1][period]) position = index + 1;
          return { ...row, points, rank: position };
        });
      }
      return {
        team: { id, name: team.name }, today, puzzleId, reveal, members: rank("weekly"), allTimeMembers: rank("allTime"), championshipMembers,
        manageableMembers: team.owner === key ? manageableMembers(members, key) : undefined,
      };
    },
  };
}

export async function listTeams(player: Player) { return teamService(activeStore()).listTeams(player); }
export async function createTeam(...args: Parameters<ReturnType<typeof teamService>["createTeam"]>) {
  return teamService(activeStore()).createTeam(...args);
}
export async function createInvite(player: Player, id: string) { return teamService(activeStore()).createInvite(player, id); }
export async function previewInvite(token: unknown) { return teamService(activeStore()).previewInvite(token); }
export async function acceptInvite(...args: Parameters<ReturnType<typeof teamService>["acceptInvite"]>) {
  return teamService(activeStore()).acceptInvite(...args);
}
export async function leaveTeam(player: Player, id: string) { return teamService(activeStore()).leaveTeam(player, id); }
export async function listManageableMembers(player: Player, id: string) {
  return teamService(activeStore()).listManageableMembers(player, id);
}
export async function removeMember(player: Player, id: string, membershipId: string) {
  return teamService(activeStore()).removeMember(player, id, membershipId);
}
export async function teamDetails(...args: Parameters<ReturnType<typeof teamService>["teamDetails"]>) {
  return teamService(activeStore()).teamDetails(...args);
}
