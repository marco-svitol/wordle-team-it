// Run after scripts/pages.cjs, with playwright-core and Chromium available.
const { chromium } = require("playwright-core");
const fs = require("node:fs");
const http = require("node:http");
const assert = require("node:assert/strict");
const calendar = require("../calendar.js");
let word, calls;
const server = http.createServer((request, response) => {
  const path = request.url.split("?")[0];
  if (path === "/api/daily") {
    calls++;
    return response.end(JSON.stringify({ word, puzzleId: calendar.puzzleId(Date.now()) }));
  }
  if (path.endsWith(".js")) response.setHeader("Content-Type", "text/javascript");
  if (path === "/config.js") return response.end("window.TEAM_CONFIG={API_BASE_URL:'/api'}");
  if (!/^\/[a-zA-Z0-9_/-]*(\.[a-z0-9]+)?$/.test(path)) return response.writeHead(400).end();
  const file = (process.env.PAGES_DIR || "_site") + (path === "/" ? "/index.html" : path);
  if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) return response.writeHead(404).end();
  response.end(fs.readFileSync(file));
});

async function play(browser, solution, choice) {
  word = solution;
  calls = 0;
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
  try {
    const page = await ctx.newPage();
    page.on("pageerror", error => console.error(error.message));
    page.setDefaultTimeout(10000);
    await page.addInitScript(() => {
      const saved = JSON.parse(localStorage.getItem("gameState.v2") || "{}");
      if (!saved.lastPlayedTs)
        localStorage.setItem("gameState.v2", JSON.stringify({ ...saved, lastPlayedTs: Date.now() }));
    });
    await page.goto("http://127.0.0.1:" + server.address().port);
    await page.waitForSelector("game-app game-row");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    const row = page.locator("game-app game-row").first();
    assert.equal(await row.locator("game-tile").count(), word.length);
    assert.ok((await row.boundingBox()).width <= 320);
    const banner = page.locator("#release");
    assert.ok(await banner.isVisible());
    assert.ok((await row.boundingBox()).height >= 28);
    await page.locator("#dismiss-release").click();
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForSelector("game-app game-row");
    assert.equal(await banner.isVisible(), false);
    if (choice) {
      const first = { mare: "pane", prato: "carta", limone: "gelato" }[solution];
      await page.keyboard.type(first);
      await page.keyboard.press("Enter");
      await page.waitForFunction(() => {
        const game = document.querySelector("game-app");
        return game.rowIndex === 1 && game.canInput;
      });
      const hint = page.locator("#hint");
      await hint.click();
      await page.locator("#cancelHint").click();
      assert.equal(await page.locator("game-app").evaluate(g => g.rowIndex), 1);
      await hint.click();
      await page.locator(choice).click();
      await page.reload();
      await page.waitForSelector("game-app game-row");
      assert.ok(await hint.isDisabled());
      const saved = await page.locator("game-app").evaluate(g => g.hint);
      assert.equal(saved.row, 1);
      if (choice === "#removeKeys") {
        assert.equal(new Set(saved.removed).size, word.length - 1);
        for (const key of saved.removed) {
          assert.ok(!(word + first).includes(key));
          assert.ok(await page.locator('game-keyboard [data-key="' + key + '"]').isDisabled());
          await page.keyboard.type(key);
        }
        assert.equal(await page.locator("game-app").evaluate(g => g.tileIndex), 0);
      } else {
        assert.notEqual(word[saved.index], first[saved.index]);
        if (word === "prato") assert.ok("ra".includes(word[saved.index]));
      }
    }
    await page.keyboard.type(solution);
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.querySelector("game-app").gameStatus === "WIN");
    assert.equal(await page.locator("game-app").evaluate(g => g.rowIndex), choice ? 3 : 1);
    assert.equal(calls, 1);
    console.log("Offline OK", solution.length, choice || "senza aiuto");
  } finally {
    await ctx.close();
  }
}

server.listen(0, "127.0.0.1", async () => {
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
    for (const choice of [null, "#position", "#removeKeys"]) {
      for (const solution of ["mare", "prato", "limone"]) await play(browser, solution, choice);
    }
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.close();
  }
});
