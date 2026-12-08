import { app, type HttpRequest, type HttpResponseInit } from "@azure/functions";
import { authenticate, AuthenticationError, type Player } from "./auth";
import { SqlUnavailableError } from "./database";
import { saveResult, validResult } from "./results";
import { acceptInvite, createInvite, createTeam, getProfile, listTeams, previewInvite, setNickname, teamDetails, TeamError } from "./teams";

type TeamAction = (player: Player, request: HttpRequest) => Promise<unknown>;
export function teamHandler(action: TeamAction) {
  return async (request: HttpRequest): Promise<HttpResponseInit> => {
    try {
      const player = await authenticate(request.headers.get("authorization"));
      return { status: 200, jsonBody: await action(player, request) };
    } catch (error) {
      if (error instanceof AuthenticationError) return { status: 401, jsonBody: { error: "unauthorized" } };
      if (error instanceof TeamError) return { status: error.status, jsonBody: { error: error.code } };
      if (error instanceof SqlUnavailableError) return { status: 503, headers: { "Retry-After": "30" }, jsonBody: { error: "sql_unavailable" } };
      return { status: 500, jsonBody: { error: "internal_error" } };
    }
  };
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
      if (error instanceof SqlUnavailableError) return { status: 503, headers: { "Retry-After": "30" }, jsonBody: { error: "sql_unavailable" } };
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

app.http("profile", {
  methods: ["GET", "PUT"], authLevel: "anonymous", route: "profile",
  handler: teamHandler(async (player, request) => request.method === "GET" ? getProfile(player) : setNickname(player, (await body(request)).nickname)),
});
app.http("teams", {
  methods: ["GET", "POST"], authLevel: "anonymous", route: "teams",
  handler: teamHandler(async (player, request) => request.method === "GET" ? listTeams(player) : createTeam(player, (await body(request)).name)),
});
app.http("team", {
  methods: ["GET"], authLevel: "anonymous", route: "teams/{id}",
  handler: teamHandler(async (player, request) =>
    teamDetails(player, request.params.id, undefined, request.query.get("puzzleId") ?? undefined)),
});
app.http("invite", {
  methods: ["POST"], authLevel: "anonymous", route: "teams/{id}/invites",
  handler: teamHandler(async (player, request) => createInvite(player, request.params.id)),
});
app.http("acceptInvite", {
  methods: ["POST"], authLevel: "anonymous", route: "invites/accept",
  handler: teamHandler(async (player, request) => {
    const data = await body(request);
    return acceptInvite(player, data.token, data.confirmed);
  }),
});
app.http("previewInvite", {
  methods: ["POST"], authLevel: "anonymous", route: "invites/preview",
  handler: teamHandler(async (_player, request) => previewInvite((await body(request)).token)),
});
