import sql from "mssql";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Player } from "./auth";
import { withDatabase } from "./database";

const calendar: { puzzleId(date: Date | number): string; index(id: string): number } = require("./calendar.js");
const teamLimit = 1;
export class TeamError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}
function identity(request: sql.Request, player: Player): sql.Request {
  return request.input("player", sql.VarBinary(32), player.id);
}
function text(value: unknown, max: number): string {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) throw new TeamError(400, "invalid_input");
  return value.trim();
}
function teamId(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) throw new TeamError(400, "invalid_team");
  return value;
}
// Take the player's profile lock before checking or changing their memberships.
const lockedProfile = `SELECT 1 FROM dbo.Profiles WITH (UPDLOCK, HOLDLOCK) WHERE player_id=@player`;
const hasMembership = `EXISTS (SELECT 1 FROM dbo.Members WHERE player_id=@player)`;

const prepareProfile = `IF NOT EXISTS (${lockedProfile}) BEGIN
  IF @nickname IS NULL SET @outcome = 'profile_required';
  ELSE INSERT dbo.Profiles (player_id, nickname) VALUES (@player, @nickname);
END;`;

export async function listTeams(player: Player) {
  return withDatabase(async pool => {
    const result = await identity(pool.request(), player).query(`SELECT t.id, t.name, p.nickname,
      CASE WHEN t.owner_id=@player THEN 1 ELSE 0 END AS owner
      FROM dbo.Members m JOIN dbo.Teams t ON t.id=m.team_id
      JOIN dbo.Profiles p ON p.player_id=m.player_id
      WHERE m.player_id=@player ORDER BY t.name;
      SELECT nickname FROM dbo.Profiles WHERE player_id=@player;`);
    const sets = result.recordsets as sql.IRecordSet<{ nickname: string }>[];
    return { teams: sets[0], teamLimit, nickname: sets[1][0]?.nickname ?? null };
  });
}

export async function createTeam(player: Player, value: unknown, nickname: unknown, requestId: unknown) {
  const name = text(value, 80), id = requestId === undefined ? randomUUID() : teamId(requestId);
  return withDatabase(async pool => {
    const result = await identity(pool.request(), player)
      .input("team", sql.UniqueIdentifier, id).input("name", sql.NVarChar(80), name)
      .input("nickname", sql.NVarChar(40), nickname === undefined ? null : text(nickname, 40))
      .query(`SET XACT_ABORT ON; BEGIN TRANSACTION;
        DECLARE @outcome varchar(24) = 'created';
        DECLARE @savedName nvarchar(80);
        ${prepareProfile}
        IF @outcome = 'created' BEGIN
          SELECT @savedName=t.name FROM dbo.Teams t JOIN dbo.Members m ON m.team_id=t.id
          WHERE t.id=@team AND t.owner_id=@player AND m.player_id=@player;
          IF @savedName IS NULL BEGIN
            IF ${hasMembership} SET @outcome = 'team_limit_reached';
            ELSE IF EXISTS (SELECT 1 FROM dbo.Teams WHERE id=@team) SET @outcome = 'team_creation_conflict';
            ELSE BEGIN
              INSERT dbo.Teams (id, name, owner_id) VALUES (@team, @name, @player);
              INSERT dbo.Members (team_id, player_id) VALUES (@team, @player);
              SET @savedName = @name;
            END;
          END;
        END;
        COMMIT TRANSACTION; SELECT @outcome AS outcome, @savedName AS name;`);
    const creation = result.recordset[0];
    if (creation.outcome !== "created") throw new TeamError(409, creation.outcome);
    return { id, name: creation.name };
  });
}

export async function createInvite(player: Player, id: string) {
  id = teamId(id);
  const token = randomBytes(32).toString("base64url");
  const hash = createHash("sha256").update(token).digest();
  return withDatabase(async pool => {
    const result = await identity(pool.request(), player).input("team", sql.UniqueIdentifier, id).input("hash", sql.VarBinary(32), hash)
      .query(`SET XACT_ABORT ON; BEGIN TRANSACTION;
        DECLARE @owner binary(32), @inserted bit = 0;
        SELECT @owner=owner_id FROM dbo.Teams WITH (UPDLOCK, HOLDLOCK) WHERE id=@team;
        IF @owner=@player AND EXISTS (SELECT 1 FROM dbo.Members WHERE team_id=@team AND player_id=@player) BEGIN
          INSERT dbo.Invites (token_hash, team_id, expires_at) VALUES (@hash, @team, DATEADD(day, 7, SYSUTCDATETIME()));
          SET @inserted = 1;
        END;
        COMMIT TRANSACTION; SELECT @inserted AS inserted;`);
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
      JOIN dbo.Profiles p ON p.player_id=t.owner_id
      WHERE i.token_hash=@hash AND i.expires_at > SYSUTCDATETIME()
        AND EXISTS (SELECT 1 FROM dbo.Members m WHERE m.team_id=t.id AND m.player_id=t.owner_id);`);
    const invite = result.recordset[0];
    if (!invite) throw new TeamError(404, "invalid_invite");
    return { id: invite.id, name: invite.name, inviter: invite.inviter };
  });
}

export async function acceptInvite(player: Player, value: unknown, confirmed: unknown, nickname: unknown) {
  if (confirmed !== true) throw new TeamError(400, "invite_confirmation_required");
  const hash = inviteHash(value);
  return withDatabase(async pool => {
    const result = await identity(pool.request(), player).input("hash", sql.VarBinary(32), hash)
      .input("nickname", sql.NVarChar(40), nickname === undefined ? null : text(nickname, 40))
      .query(`SET XACT_ABORT ON; BEGIN TRANSACTION;
      DECLARE @team uniqueidentifier;
      DECLARE @owner binary(32);
      DECLARE @outcome varchar(18) = 'accepted';
      SELECT @team=team_id FROM dbo.Invites WHERE token_hash=@hash AND expires_at > SYSUTCDATETIME();
      IF @team IS NOT NULL BEGIN
        ${prepareProfile}
        SELECT @owner=owner_id FROM dbo.Teams WITH (UPDLOCK, HOLDLOCK) WHERE id=@team;
        IF NOT EXISTS (SELECT 1 FROM dbo.Invites WHERE token_hash=@hash AND expires_at > SYSUTCDATETIME())
          OR NOT EXISTS (SELECT 1 FROM dbo.Members WHERE team_id=@team AND player_id=@owner) SET @team=NULL;
        ELSE IF @outcome = 'accepted' AND NOT EXISTS (SELECT 1 FROM dbo.Members WHERE team_id=@team AND player_id=@player) BEGIN
          IF NOT ${hasMembership}
            INSERT dbo.Members (team_id, player_id) VALUES (@team, @player);
          ELSE SET @outcome = 'team_limit_reached';
        END;
      END;
      IF @team IS NULL ROLLBACK TRANSACTION; ELSE COMMIT TRANSACTION;
      SELECT @team AS id, @outcome AS outcome;`);
    const invite = result.recordset[0];
    if (!invite.id) throw new TeamError(404, "invalid_invite");
    if (invite.outcome !== "accepted") throw new TeamError(409, invite.outcome);
    return { id: invite.id };
  });
}

export async function leaveTeam(player: Player, id: string) {
  id = teamId(id);
  return withDatabase(async pool => {
    await identity(pool.request(), player).input("team", sql.UniqueIdentifier, id).query(`
      SET XACT_ABORT ON; BEGIN TRANSACTION;
      DECLARE @owner binary(32), @successor binary(32);
      IF EXISTS (${lockedProfile}) BEGIN
        SELECT @owner=owner_id FROM dbo.Teams WITH (UPDLOCK, HOLDLOCK) WHERE id=@team;
        DELETE FROM dbo.Members WHERE team_id=@team AND player_id=@player;
        IF @@ROWCOUNT = 1 AND @owner=@player BEGIN
          DELETE FROM dbo.Invites WHERE team_id=@team;
          SELECT TOP (1) @successor=player_id FROM dbo.Members WHERE team_id=@team ORDER BY joined_at, player_id;
          IF @successor IS NOT NULL UPDATE dbo.Teams SET owner_id=@successor WHERE id=@team;
        END;
      END;
      COMMIT TRANSACTION;`);
    return { id };
  });
}

type StandingRow = {
  player_id: Buffer;
  nickname: string;
  played: boolean;
  attempts: number | null;
  last_puzzle_id: string | null;
  last_attempts: number | null;
  weekly_points: number;
  all_time_points: number;
};

function rankMembers(rows: StandingRow[], viewer: Player, period: "weekly_points" | "all_time_points", reveal: boolean) {
  const sorted = rows.slice().sort((first, second) => second[period] - first[period] || first.nickname.localeCompare(second.nickname));
  let rank = 0;
  return sorted.map((row, index) => {
    if (!index || row[period] !== sorted[index - 1][period]) rank = index + 1;
    return {
      nickname: row.nickname,
      played: Boolean(row.played),
      attempts: reveal ? row.attempts : null,
      points: row[period],
      rank,
      isYou: row.player_id.equals(viewer.id),
      lastResult: row.last_puzzle_id && {
        puzzleId: row.last_puzzle_id,
        attempts: row.last_attempts,
        points: row.last_attempts === null ? 0 : 7 - row.last_attempts,
      },
    };
  });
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
      WHERE t.id=@team AND m.player_id=@player;
      DECLARE @reveal bit = 0;
      IF EXISTS (SELECT 1 FROM dbo.Results WHERE player_id=@player AND puzzle_id=@challenge) SET @reveal = 1;
      SELECT @reveal AS reveal;
      SELECT m.player_id, p.nickname, CAST(CASE WHEN current_result.puzzle_id IS NULL THEN 0 ELSE 1 END AS bit) AS played,
        current_result.attempts, CONVERT(varchar(10), latest.puzzle_id, 23) AS last_puzzle_id, latest.attempts AS last_attempts,
        COALESCE(totals.weekly_points, 0) AS weekly_points, COALESCE(totals.all_time_points, 0) AS all_time_points
      FROM dbo.Members m JOIN dbo.Profiles p ON p.player_id=m.player_id
      LEFT JOIN dbo.Results current_result ON current_result.player_id=m.player_id
        AND current_result.puzzle_id=@challenge AND current_result.created_at > m.joined_at
      OUTER APPLY (
        SELECT TOP (1) r.puzzle_id, r.attempts FROM dbo.Results r
        WHERE r.player_id=m.player_id AND r.created_at > m.joined_at AND r.puzzle_id <= @challenge
          AND (@reveal=1 OR r.puzzle_id < @challenge)
        ORDER BY r.puzzle_id DESC
      ) latest
      OUTER APPLY (
        SELECT SUM(CASE WHEN r.puzzle_id >= @monday THEN 7 - r.attempts END) AS weekly_points,
          SUM(7 - r.attempts) AS all_time_points
        FROM dbo.Results r
        WHERE r.player_id=m.player_id AND r.created_at > m.joined_at AND r.puzzle_id <= @challenge
          AND (@reveal=1 OR r.puzzle_id < @challenge)
      ) totals
      WHERE m.team_id=@team AND EXISTS (SELECT 1 FROM dbo.Members viewer WHERE viewer.team_id=@team AND viewer.player_id=@player);`);
    const sets = result.recordsets as sql.IRecordSet<unknown>[];
    const team = sets[0][0];
    if (!team) throw new TeamError(403, "forbidden");
    const reveal = Boolean((sets[1][0] as { reveal: boolean } | undefined)?.reveal);
    const rows = sets[2] as sql.IRecordSet<StandingRow>;
    return {
      team, today, puzzleId, reveal,
      members: rankMembers(rows, player, "weekly_points", reveal),
      allTimeMembers: rankMembers(rows, player, "all_time_points", reveal),
    };
  });
}
