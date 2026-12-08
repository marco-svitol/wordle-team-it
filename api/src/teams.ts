import sql from "mssql";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Player } from "./auth";
import { withDatabase } from "./database";

const calendar: { puzzleId(date: Date | number): string; index(id: string): number } = require("./calendar.js");
const teamLimit = 5;
export class TeamError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}
function identity(request: sql.Request, player: Player): sql.Request {
  return request.input("tenant", sql.UniqueIdentifier, player.tenantId).input("object", sql.UniqueIdentifier, player.objectId);
}
function text(value: unknown, max: number): string {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) throw new TeamError(400, "invalid_input");
  return value.trim();
}
function teamId(value: string): string {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) throw new TeamError(400, "invalid_team");
  return value;
}
// Take the player's profile lock before checking or changing their memberships.
const lockedProfile = `SELECT 1 FROM dbo.Profiles WITH (UPDLOCK, HOLDLOCK) WHERE tenant_id=@tenant AND object_id=@object`;
const hasTeamCapacity = `(SELECT COUNT(*) FROM dbo.Members WHERE tenant_id=@tenant AND object_id=@object) < @teamLimit`;

export async function getProfile(player: Player) {
  return withDatabase(async pool => {
    const result = await identity(pool.request(), player).query(
      "SELECT nickname FROM dbo.Profiles WHERE tenant_id=@tenant AND object_id=@object;",
    );
    return { nickname: result.recordset[0]?.nickname ?? null };
  });
}

export async function setNickname(player: Player, value: unknown) {
  const nickname = text(value, 40);
  return withDatabase(async pool => {
    await identity(pool.request(), player).input("nickname", sql.NVarChar(40), nickname).query(`SET XACT_ABORT ON; BEGIN TRANSACTION;
      IF EXISTS (${lockedProfile})
        UPDATE dbo.Profiles SET nickname=@nickname WHERE tenant_id=@tenant AND object_id=@object;
      ELSE INSERT dbo.Profiles (tenant_id, object_id, nickname) VALUES (@tenant, @object, @nickname);
      COMMIT TRANSACTION;`);
    return { nickname };
  });
}

export async function listTeams(player: Player) {
  return withDatabase(async pool => {
    const result = await identity(pool.request(), player).query(`SELECT t.id, t.name, p.nickname,
      CASE WHEN t.owner_tenant_id=@tenant AND t.owner_object_id=@object THEN 1 ELSE 0 END AS owner
      FROM dbo.Members m JOIN dbo.Teams t ON t.id=m.team_id
      JOIN dbo.Profiles p ON p.tenant_id=m.tenant_id AND p.object_id=m.object_id
      WHERE m.tenant_id=@tenant AND m.object_id=@object ORDER BY t.name;`);
    return { teams: result.recordset, teamLimit };
  });
}

export async function createTeam(player: Player, value: unknown) {
  const name = text(value, 80), id = randomUUID();
  return withDatabase(async pool => {
    const result = await identity(pool.request(), player)
      .input("team", sql.UniqueIdentifier, id).input("name", sql.NVarChar(80), name).input("teamLimit", sql.Int, teamLimit)
      .query(`SET XACT_ABORT ON; BEGIN TRANSACTION;
        DECLARE @outcome varchar(18) = 'created';
        IF NOT EXISTS (${lockedProfile}) SET @outcome = 'profile_required';
        ELSE IF ${hasTeamCapacity} BEGIN
          INSERT dbo.Teams (id, name, owner_tenant_id, owner_object_id) VALUES (@team, @name, @tenant, @object);
          INSERT dbo.Members (team_id, tenant_id, object_id) VALUES (@team, @tenant, @object);
        END ELSE SET @outcome = 'team_limit_reached';
        COMMIT TRANSACTION; SELECT @outcome AS outcome;`);
    const outcome = result.recordset[0].outcome;
    if (outcome !== "created") throw new TeamError(409, outcome);
    return { id, name };
  });
}

export async function createInvite(player: Player, id: string) {
  id = teamId(id);
  const token = randomBytes(32).toString("base64url");
  const hash = createHash("sha256").update(token).digest();
  return withDatabase(async pool => {
    const result = await identity(pool.request(), player).input("team", sql.UniqueIdentifier, id).input("hash", sql.VarBinary(32), hash)
      .query(`INSERT dbo.Invites (token_hash, team_id, expires_at)
        SELECT @hash, id, DATEADD(day, 7, SYSUTCDATETIME()) FROM dbo.Teams
        WHERE id=@team AND owner_tenant_id=@tenant AND owner_object_id=@object
          AND EXISTS (SELECT 1 FROM dbo.Members WHERE team_id=@team AND tenant_id=@tenant AND object_id=@object);
        SELECT @@ROWCOUNT AS inserted;`);
    if (!result.recordset[0].inserted) throw new TeamError(403, "forbidden");
    return { token };
  });
}

function inviteHash(value: unknown): Buffer {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(value)) throw new TeamError(400, "invalid_invite");
  return createHash("sha256").update(value).digest();
}

export async function previewInvite(value: unknown) {
  const hash = inviteHash(value);
  return withDatabase(async pool => {
    const result = await pool.request().input("hash", sql.VarBinary(32), hash).query(`
      SELECT t.id, t.name, p.nickname AS inviter FROM dbo.Invites i
      JOIN dbo.Teams t ON t.id=i.team_id
      JOIN dbo.Profiles p ON p.tenant_id=t.owner_tenant_id AND p.object_id=t.owner_object_id
      WHERE i.token_hash=@hash AND i.expires_at > SYSUTCDATETIME();`);
    const invite = result.recordset[0];
    if (!invite) throw new TeamError(404, "invalid_invite");
    return { id: invite.id, name: invite.name, inviter: invite.inviter };
  });
}

export async function acceptInvite(player: Player, value: unknown, confirmed: unknown) {
  if (confirmed !== true) throw new TeamError(400, "invite_confirmation_required");
  const hash = inviteHash(value);
  return withDatabase(async pool => {
    const result = await identity(pool.request(), player).input("hash", sql.VarBinary(32), hash)
      .input("teamLimit", sql.Int, teamLimit).query(`SET XACT_ABORT ON; BEGIN TRANSACTION;
      DECLARE @team uniqueidentifier;
      DECLARE @outcome varchar(18) = 'accepted';
      SELECT @team=team_id FROM dbo.Invites WITH (UPDLOCK, HOLDLOCK) WHERE token_hash=@hash AND expires_at > SYSUTCDATETIME();
      IF @team IS NOT NULL AND NOT EXISTS (${lockedProfile}) SET @outcome = 'profile_required';
      ELSE IF @team IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.Members WITH (UPDLOCK, HOLDLOCK) WHERE team_id=@team AND tenant_id=@tenant AND object_id=@object) BEGIN
        IF ${hasTeamCapacity}
          INSERT dbo.Members (team_id, tenant_id, object_id) VALUES (@team, @tenant, @object);
        ELSE SET @outcome = 'team_limit_reached';
      END;
      COMMIT TRANSACTION; SELECT @team AS id, @outcome AS outcome;`);
    const invite = result.recordset[0];
    if (!invite.id) throw new TeamError(404, "invalid_invite");
    if (invite.outcome !== "accepted") throw new TeamError(409, invite.outcome);
    return { id: invite.id };
  });
}

export function scoreMembers(rows: Array<{ tenant_id: string; object_id: string; nickname: string; puzzle_id: string | null; attempts: number | null }>, puzzleId: string, reveal: boolean, viewer?: Player) {
  const members = new Map<string, { nickname: string; played: boolean; attempts: number | null; points: number; rank: number; isYou: boolean }>();
  const viewerKey = viewer && (viewer.tenantId + ":" + viewer.objectId).toLowerCase();
  for (const row of rows) {
    const key = (row.tenant_id + ":" + row.object_id).toLowerCase();
    let member = members.get(key);
    if (!member) {
      member = { nickname: row.nickname, played: false, attempts: null, points: 0, rank: 0, isYou: key === viewerKey };
      members.set(key, member);
    }
    if (row.puzzle_id === puzzleId) { member.played = true; if (reveal) member.attempts = row.attempts; }
    if (row.puzzle_id && (reveal || row.puzzle_id !== puzzleId) && row.attempts !== null) member.points += 7 - row.attempts;
  }
  const ranked = [...members.values()].sort((first, second) => second.points - first.points || first.nickname.localeCompare(second.nickname));
  ranked.forEach((member, index) => { member.rank = index > 0 && member.points === ranked[index - 1].points ? ranked[index - 1].rank : index + 1; });
  return ranked;
}

export async function teamDetails(player: Player, id: string, now = new Date(), requestedPuzzleId?: string) {
  id = teamId(id);
  const today = calendar.puzzleId(now);
  const puzzleId = requestedPuzzleId ?? today;
  const challenge = new Date(puzzleId + "T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(puzzleId) || !Number.isFinite(challenge.getTime()) || challenge.toISOString().slice(0, 10) !== puzzleId) {
    throw new TeamError(400, "invalid_puzzle");
  }
  const daysAgo = calendar.index(today) - calendar.index(puzzleId);
  if (daysAgo !== 0 && daysAgo !== 1) throw new TeamError(400, "invalid_puzzle");
  const monday = new Date(challenge);
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
  return withDatabase(async pool => {
    const request = identity(pool.request(), player).input("team", sql.UniqueIdentifier, id)
      .input("challenge", sql.Date, challenge).input("monday", sql.Date, monday);
    const result = await request.query(`
      SELECT t.id, t.name FROM dbo.Teams t JOIN dbo.Members m ON m.team_id=t.id
      WHERE t.id=@team AND m.tenant_id=@tenant AND m.object_id=@object;
      SELECT 1 AS played FROM dbo.Results WHERE tenant_id=@tenant AND object_id=@object AND puzzle_id=@challenge;
      SELECT m.tenant_id, m.object_id, p.nickname, CONVERT(varchar(10), r.puzzle_id, 23) AS puzzle_id, r.attempts
      FROM dbo.Members m JOIN dbo.Profiles p ON p.tenant_id=m.tenant_id AND p.object_id=m.object_id
      LEFT JOIN dbo.Results r ON r.tenant_id=m.tenant_id AND r.object_id=m.object_id
        AND r.created_at > m.joined_at AND r.puzzle_id BETWEEN @monday AND @challenge
      WHERE m.team_id=@team AND EXISTS (SELECT 1 FROM dbo.Members viewer WHERE viewer.team_id=@team AND viewer.tenant_id=@tenant AND viewer.object_id=@object);`);
    const sets = result.recordsets as sql.IRecordSet<unknown>[];
    const team = sets[0][0];
    if (!team) throw new TeamError(403, "forbidden");
    const reveal = sets[1].length > 0;
    return { team, today, puzzleId, reveal, members: scoreMembers(sets[2] as Parameters<typeof scoreMembers>[0], puzzleId, reveal, player) };
  });
}
