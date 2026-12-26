// Run from the repository root after building api/, with Playwright available.
const assert = require("node:assert/strict");
const calendar = require("../calendar.js");
const { chromium } = require("playwright-core");
const { teamService } = require("../api/dist/teams");
const { authenticate } = require("../api/dist/auth");
const { MemoryTable } = require("../api/test/table-fixture.cjs");
const storage = new MemoryTable();
const service = teamService(storage);
const { storeResult } = require("../api/dist/results");
const key = n => String(n).repeat(43);
const player = n => authenticate("Bearer " + key(n));

async function open(browser, n, width) {
  const page = await browser.newPage({ viewport: { width, height: 720 } });
  page.on("pageerror", e => { throw e; });
  page.setDefaultTimeout(5000);
  await page.addInitScript(value => {
    localStorage.setItem("wordleTeamDevice.v2:/api", value);
    localStorage.setItem("parle.rules", "1");
  }, key(n));
  await page.route("**/*", async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname === "/api/daily") return route.fulfill({ json: { puzzleId: calendar.puzzleId(Date.now()), word: "prato" } });
    if (url.origin !== "http://localhost") return route.abort();
    if (url.pathname === "/config.js") return route.fulfill({
      contentType: "text/javascript", body: 'window.TEAM_CONFIG={API_BASE_URL:"/api"}',
    });
    if (!url.pathname.startsWith("/api/")) return route.fulfill({ path: "." + url.pathname });
    const user = await authenticate(req.headers().authorization);
    const id = url.pathname.split("/")[3];
    if (!id) return route.fulfill({ json: await service.listTeams(user) });
    if (url.pathname.endsWith("/announcements"))
      return route.fulfill({ json: await service.announcement(user, id, req.postDataJSON()) });
    return route.fulfill({ json: await service.teamDetails(user, id) });
  });
  await page.goto("http://localhost/index.html");
  return page;
}

async function manage(page) {
  await page.locator("game-modal .close-icon").click();
  await page.locator(".team-open").click();
  await page.locator(".board-open").click();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const owner = await player(1);
    const { id } = await service.createTeam(owner, "Lasagne", "Anna");
    const { token } = await service.createInvite(owner, id);
    await service.acceptInvite(await player(2), token, true, "Bruna");
    await service.createTeam(await player(3), "Tomini", "Carlo");
    const previous = calendar.idAt(calendar.index(calendar.puzzleId(Date.now())) - 7);
    await storeResult(storage, owner, { puzzleId: previous, attempts: 2 }, new Date(previous+"T12:00:00Z"));
    const admin = await open(browser, 1, 360);
    await admin.getByRole("button", { name: "Campionato", exact:true }).click();
    await admin.locator(".championship summary").first().click();
    assert.match(await admin.locator(".championship details[open]").innerText(), /Anna.*10 pt/);
    await admin.getByRole("button", { name: "Settimana", exact:true }).click();
    await manage(admin);
    await admin.locator(".new-notice").click();
    await admin.locator("textarea").fill("Auguri di pronta guarigione");
    await admin.locator("input[name=title]").fill("Nonna Papera!");
    await admin.locator("input[name=button]").fill("Un abbraccio!");
    await admin.locator("input[name=reaction]").check();
    assert.ok(await admin.locator(".board").evaluate(el => el.scrollWidth <= el.clientWidth));
    for (const image of await admin.locator(".gallery img").all()) await image.evaluate(img => img.decode());
    await admin.locator(".preview").click();
    await admin.locator(".team-card img").evaluate(img => img.decode());
    await admin.locator(".team-card button[autofocus]").click();
    assert.deepEqual((await service.listTeams(owner)).teams[0].announcements, []);
    await admin.locator(".board [type=submit]").click();
    await admin.locator(".board article").waitFor();
    await admin.reload();
    await admin.getByLabel("Chiudi senza reagire").click();
    await manage(admin);
    assert.equal((await service.listTeams(owner)).teams[0].announcements[0].count, 0);
    assert.equal((await service.listTeams(owner)).teams[0].announcements[0].seen, true);
    const other = await open(browser, 3, 1280);
    await other.locator("game-modal[open] .close-icon").waitFor();
    assert.equal(await other.locator(".team-card").count(), 0);
    const member = await open(browser, 2, 320);
    await member.getByText("Dalla squadra Lasagne").waitFor();
    await member.locator(".team-card button[autofocus]").click();
    await member.locator(".team-card").waitFor({state: "detached"});
    await member.reload();
    await manage(member);
    assert.equal(await member.locator(".new-notice").count(), 0);
    await member.getByText("♥ 1 · Hai reagito").waitFor();
    await admin.getByText("Modifica", { exact: true }).click();
    await admin.locator("input[name=title]").fill("Ciao!");
    await admin.locator(".board [type=submit]").click();
    await admin.locator("article").getByText("Ciao!").waitFor();
    admin.once("dialog", dialog => dialog.accept());
    await admin.getByText("Elimina", { exact: true }).click();
    await admin.getByText("Nessun annuncio attivo.").waitFor();
    await admin.locator(".new-notice").click();
    await admin.locator("textarea").fill("Appuntamento domenica");
    await admin.locator("input[name=title]").fill("Torneo");
    await admin.getByLabel("Programma la pubblicazione").check();
    const tomorrow = await admin.evaluate(() => PuzzleCalendar.idAt(PuzzleCalendar.index(PuzzleCalendar.puzzleId(Date.now())) + 1));
    await admin.locator("input[name=start]").fill(tomorrow);
    await admin.locator(".board [type=submit]").click();
    await admin.getByText("Programmati").waitFor();
    assert.deepEqual((await service.listTeams(await player(2))).teams[0].announcements, []);
    console.log("OK board, preview, publication, isolation, reaction, edit, delete and scheduling");
  } finally { await browser.close(); }
})();
