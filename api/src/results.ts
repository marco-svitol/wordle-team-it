import sql from "mssql";
import { withDatabase } from "./database";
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

export async function saveResult(player: Player, result: Result, now = new Date()): Promise<ResultOutcome> {
  const difference = calendar.index(calendar.puzzleId(now)) - calendar.index(result.puzzleId);
  return withDatabase(async pool => {
    const response = await pool.request()
      .input("tenant", sql.UniqueIdentifier, player.tenantId)
      .input("object", sql.UniqueIdentifier, player.objectId)
      .input("puzzle", sql.Date, new Date(result.puzzleId + "T00:00:00Z"))
      .input("attempts", sql.TinyInt, result.attempts)
      .input("allowed", sql.Bit, difference === 0 || difference === 1)
      .query(`SET XACT_ABORT ON;
        BEGIN TRANSACTION;
        IF NOT EXISTS (SELECT 1 FROM dbo.Profiles WITH (UPDLOCK, HOLDLOCK) WHERE tenant_id=@tenant AND object_id=@object)
        BEGIN
          COMMIT TRANSACTION;
          SELECT 'profile_required' AS result;
          RETURN;
        END;
        DECLARE @existing tinyint, @found bit = 0, @result varchar(10);
        SELECT @existing=attempts, @found=1 FROM dbo.Results WITH (UPDLOCK, HOLDLOCK)
          WHERE tenant_id=@tenant AND object_id=@object AND puzzle_id=@puzzle;
        IF @found = 1
          SET @result = CASE WHEN @existing=@attempts OR (@existing IS NULL AND @attempts IS NULL) THEN 'saved' ELSE 'conflict' END;
        ELSE IF @allowed = 0 SET @result = 'expired';
        ELSE BEGIN
          INSERT dbo.Results (tenant_id, object_id, puzzle_id, attempts) VALUES (@tenant, @object, @puzzle, @attempts);
          SET @result = 'saved';
        END;
        COMMIT TRANSACTION;
        SELECT @result AS result;`);
    return response.recordset[0].result as ResultOutcome;
  });
}
