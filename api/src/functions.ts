import { dailyHandler, storage } from "./daily";
import { app, type HttpRequest, type HttpResponseInit } from "@azure/functions";
import { authenticate, AuthenticationError, type Player } from "./auth";
import { activeStore, storageUnavailable } from "./table-store";
import { saveResult, validResult } from "./results";
import { teamService, acceptInvite, createInvite, createTeam, leaveTeam, listManageableMembers, listTeams, previewInvite, removeMember, teamDetails, TeamError } from "./teams";

type TeamAction = (player: Player, request: HttpRequest) => Promise<unknown>;
function apiHandler(action: (request: HttpRequest) => Promise<unknown>) {
  return async (request: HttpRequest): Promise<HttpResponseInit> => {
    try {
      return { status: 200, headers: { "Cache-Control": "private, no-store" }, jsonBody: await action(request) };
    } catch (error) {
      if (error instanceof AuthenticationError) return { status: 401, jsonBody: { error: "unauthorized" } };
      if (error instanceof TeamError) return { status: error.status, jsonBody: { error: error.code } };
      if (storageUnavailable(error)) return { status: 503, headers: { "Retry-After": "5" }, jsonBody: { error: "storage_unavailable" } };
      return { status: 500, jsonBody: { error: "internal_error" } };
    }
  };
}
export function teamHandler(action: TeamAction) {
  return apiHandler(async request => action(await authenticate(request.headers.get("authorization")), request));
}
async function body(request: HttpRequest): Promise<Record<string, unknown>> {
  try {
    const data = await request.json();
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error();
    return data as Record<string, unknown>;
  } catch { throw new TeamError(400, "invalid_input"); }
}

export function resultHandler(deps: { authenticate: typeof authenticate; saveResult: typeof saveResult }) {
  return async (request: HttpRequest): Promise<HttpResponseInit> => {
    try {
      const player = await deps.authenticate(request.headers.get("authorization"));
      let body: unknown;
      try { body = await request.json(); } catch { return { status: 400, jsonBody: { error: "invalid_result" } }; }
      if (!validResult(body)) return { status: 400, jsonBody: { error: "invalid_result" } };
      const outcome = await deps.saveResult(player, body);
      return outcome === "saved" ? { status: 200, jsonBody: { status: "saved" } } :
        { status: 409, jsonBody: { error: outcome } };
    } catch (error) {
      if (error instanceof AuthenticationError) return { status: 401, jsonBody: { error: "unauthorized" } };
      if (storageUnavailable(error)) return { status: 503, headers: { "Retry-After": "5" }, jsonBody: { error: "storage_unavailable" } };
      return { status: 500, jsonBody: { error: "internal_error" } };
    }
  };
}

export async function healthHandler(): Promise<HttpResponseInit> {
  return { status: 200, jsonBody: { status: "ok" } };
}
app.http("health", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "health",
  handler: healthHandler,
});

app.http("results", {
  methods: ["POST"], authLevel: "anonymous", route: "results",
  handler: resultHandler({ authenticate, saveResult }),
});

app.http("teams", {
  methods: ["GET", "POST"], authLevel: "anonymous", route: "teams",
  handler: teamHandler(async (player, request) => {
    if (request.method === "GET") return listTeams(player);
    const data = await body(request);
    return createTeam(player, data.name, data.nickname, data.requestId);
  }),
});
app.http("team", {
  methods: ["GET"], authLevel: "anonymous", route: "teams/{id}",
  handler: teamHandler(async (player, request) =>
    teamDetails(player, request.params.id, undefined, request.query.get("puzzleId") ?? undefined)),
});
app.http("announcements", {
  methods: ["POST"], authLevel: "anonymous", route: "teams/{id}/announcements",
  handler: teamHandler(async (player, request) =>
    teamService(activeStore()).announcement(player, request.params.id, await body(request))),
});
app.http("leaveTeam", {
  methods: ["DELETE"], authLevel: "anonymous", route: "teams/{id}/membership",
  handler: teamHandler(async (player, request) => leaveTeam(player, request.params.id)),
});
app.http("listManageableMembers", {
  methods: ["GET"], authLevel: "anonymous", route: "teams/{id}/members",
  handler: teamHandler(async (player, request) => listManageableMembers(player, request.params.id)),
});
app.http("removeMember", {
  methods: ["DELETE"], authLevel: "anonymous", route: "teams/{id}/members/{membershipId}",
  handler: teamHandler(async (player, request) => removeMember(player, request.params.id, request.params.membershipId)),
});
app.http("invite", {
  methods: ["POST"], authLevel: "anonymous", route: "teams/{id}/invites",
  handler: teamHandler(async (player, request) => createInvite(player, request.params.id)),
});
app.http("acceptInvite", {
  methods: ["POST"], authLevel: "anonymous", route: "invites/accept",
  handler: teamHandler(async (player, request) => {
    const data = await body(request);
    return acceptInvite(player, data.token, data.confirmed, data.nickname);
  }),
});
app.http("previewInvite", {
  methods: ["POST"], authLevel: "anonymous", route: "invites/preview",
  handler: apiHandler(async request => previewInvite((await body(request)).token)),
});

const daily = dailyHandler();
app.http("daily", {
  methods: ["GET"], authLevel: "anonymous", route: "daily",
  handler: () => daily(),
});
app.http("archive", {
  methods: ["GET"], authLevel: "anonymous", route: "archive/{month}",
  handler: request => daily(request.params.month ?? ""),
});

// No HTTP route or access to the private catalog from the public frontend.
app.timer("extendCalendar", {
  schedule: "0 10 3 * * *",
  handler: async (_timer, context) => {
    if (!process.env.WORDLE_DAILY_TABLE_NAME) return;
    const { extend } = require("./rotation-store");
    try {
      const through = await extend(storage(), require("./calendar").puzzleId(Date.now()));
      context.log("Calendar coverage", through);
    } catch {
      throw new Error("Calendar extension failed. Check coverage, catalog and table permissions.");
    }
  },
});
