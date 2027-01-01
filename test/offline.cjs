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

function contrast(a, b) {
  function luminance(rgb) {
    const [r, g, b] = rgb.match(/\d+/g).map(Number).map(n => n / 255)
      .map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const x = luminance(a), y = luminance(b);
  return (Math.max(x,y) + 0.05) / (Math.min(x,y) + 0.05);
}

async function checkContrast(page, row) {
  const read = el => ({
    bg: getComputedStyle(el).backgroundColor, ink: getComputedStyle(el).color,
    mark: getComputedStyle(el, "::after").content !== "none",
  });
  const original = await page.evaluate(() => document.body.className);
  for (const theme of ["", "nightmode", "colorblind", "nightmode colorblind"]) {
    await page.evaluate(t => document.body.className = t, theme);
    await page.waitForTimeout(300); // keyboard colour transition
    for (const area of [row, page.locator("game-keyboard")]) {
      const correct = await area.locator('[data-state="correct"]').first().evaluate(read);
      const absent = await area.locator('[data-state="absent"]').first().evaluate(read);
      assert.ok(!correct.mark && !absent.mark);
      for (const cell of [correct, absent]) assert.ok(contrast(cell.bg, cell.ink) >= 4.5);
      if (!theme.includes("colorblind")) assert.ok(contrast(correct.bg, absent.bg) >= 3);
    }
  }
  await page.evaluate(t => document.body.className = t, original);
}

async function play(browser, solution, choice, second, attempts = second ? 3 : choice ? 2 : 1) {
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
      const first = { mare: "lupo", prato: "carta", limone: "gelato" }[solution];
      await page.keyboard.type(first);
      await page.keyboard.press("Enter");
      await page.waitForFunction(() => {
        const game = document.querySelector("game-app");
        return game.rowIndex === 1 && game.canInput;
      });
      if (solution === "prato" && choice === "#position" && !second) await checkContrast(page, row);
      const hint = page.locator("#hint");
      await hint.click();
      await page.locator("#cancelHint").click();
      assert.equal(await page.locator("game-app").evaluate(g => g.rowIndex), 1);
      await hint.click();
      await page.locator(choice).click();
      assert.equal(await page.locator("game-app").evaluate(g => g.rowIndex), 1);
      assert.ok(await hint.isDisabled());
      await page.reload();
      await page.waitForSelector("game-app game-row");
      assert.ok(await hint.isDisabled());
      const saved = await page.locator("game-app").evaluate(g => g.hints[0]);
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
        const guide = page.locator("game-row").nth(1).locator("game-tile").nth(saved.index).locator(".guide");
        assert.equal(await guide.innerText(), word[saved.index].toUpperCase());
        assert.equal(await page.locator("#clues").textContent(), "");
        const width = (await guide.boundingBox()).width;
        await page.keyboard.type(first.slice(0, saved.index + 1));
        assert.ok((await guide.boundingBox()).width < width);
        for (let i = 0; i <= saved.index; i++) await page.keyboard.press("Backspace");
        assert.equal((await guide.boundingBox()).width, width);
        assert.equal(await page.locator("game-app").evaluate(g => g.tileIndex), 0);
        assert.notEqual(word[saved.index], first[saved.index]);
        if (word === "prato") assert.ok("ra".includes(word[saved.index]));
      }
      if (second) {
        for (let row = 2; row < attempts; row++) {
          await page.keyboard.type(first);
          await page.keyboard.press("Enter");
          await page.waitForFunction(n => {
            const g = document.querySelector("game-app");
            return g.rowIndex === n && g.canInput;
          }, row);
        }
        await page.keyboard.type(solution[0]);
        await hint.click();
        await page.locator(second).click();
        assert.equal(await page.locator("game-app").evaluate(g => g.tileIndex), 1);
        await page.reload();
        await page.waitForSelector("game-app game-row");
        const hints = await page.locator("game-app").evaluate(g => g.hints);
        assert.equal(hints.length, 2);
        assert.equal(await page.locator("game-row .guide").count(), hints.filter(h => !h.removed).length);
        assert.ok(await hint.isDisabled());
        if (choice === second && saved.removed)
          assert.ok(!hints[1].removed.some(c => saved.removed.includes(c)));
        if (choice === second && !saved.removed) assert.notEqual(hints[1].index, saved.index);
      }
    }
    await page.evaluate(() => window.addEventListener("puzzle-completed", event => { window.result = event.detail; }));
    await page.keyboard.type(solution);
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.querySelector("game-app").gameStatus === "WIN");
    assert.equal(await page.locator("game-app").evaluate(g => g.rowIndex), attempts);
    assert.equal(await page.locator("game-row .guide").count(), 0);
    const used = second ? 2 : choice ? 1 : 0;
    assert.equal(await page.evaluate(() => window.result.hints), used);
    assert.equal(await page.evaluate(() => window.result.attempts), attempts);
    if (second) {
      const points = Math.max(0, 7 - attempts - used);
      assert.ok((await page.locator("#score-summary").innerText()).includes("2 aiuti · " + points + " punti"));
    }
    assert.equal(calls, 1);
    console.log("Offline OK", solution.length, choice || "senza aiuto");
  } finally {
    await ctx.close();
  }
}

async function checkDailyReset(browser) {
  word = "mare";
  const today = calendar.puzzleId(Date.now());
  const yesterday = calendar.idAt(calendar.index(today) - 1);
  const old = {
    puzzleId: yesterday, solution: "prato", gameStatus: "WIN", rowIndex: 2,
    boardState: ["carta", "prato", "", "", "", ""],
    evaluations: [["absent","present","present","correct","absent"], Array(5).fill("correct"), null, null, null, null],
    hints: [{row: 1, index: 1}], lastPlayedTs: Date.now() - 86400000
  };
  const blank = {
    puzzleId: today, solution: word, gameStatus: "IN_PROGRESS", rowIndex: 0,
    boardState: Array(6).fill(""), evaluations: Array(6).fill(null)
  };
  for (const [label, state] of [
    ["clean", null],
    ["previous win", old],
    ["previous loss", {...old, gameStatus: "FAIL", hints: [{row: 1, index: 4}, {row: 2, removed: ["m"]}]}],
    ["stale first row", {...blank, hints: old.hints}],
    ["stale exclusions", {...blank, hints: [{row: 1, removed: ["m"]}]}],
  ]) {
    const page = await browser.newPage();
    try {
      page.setDefaultTimeout(4000);
      await page.addInitScript(saved => {
        localStorage.setItem("parle.rules", "1");
        localStorage.setItem("parle.release.2", "closed");
        if (saved && !localStorage.getItem("gameState.v2")) localStorage.setItem("gameState.v2", JSON.stringify(saved));
      }, state);
      await page.goto("http://127.0.0.1:" + server.address().port);
      for (let i = 0; i < 2; i++) {
        if (i) await page.reload();
        await page.waitForSelector("game-app game-row");
        const actual = await page.locator("game-app").evaluate(g => [
          g.puzzleId, g.rowIndex, g.hints.length, JSON.parse(localStorage.getItem("gameState.v2")).hints.length
        ]);
        assert.deepEqual(actual, [today, 0, 0, 0], label);
        assert.equal(await page.locator("game-row .guide").count(), 0);
        assert.equal(await page.locator('#hint').textContent(), "💡 Aiuti 2/2");
      }
      await page.locator("#hint").click();
      assert.ok(await page.locator("#position").isHidden());
      assert.ok(await page.locator("#removeKeys").isHidden());
      await page.locator("#cancelHint").click();
      await page.waitForFunction(() => !document.querySelector("game-app").shadowRoot.querySelector("#hint").matches(":focus"));
      await page.keyboard.type(word);
      await page.keyboard.press("Enter");
      await page.waitForFunction(() => document.querySelector("game-app").gameStatus === "WIN");
      assert.equal(await page.locator("game-app").evaluate(g => g.hints.length), 0);
      console.log("Daily reset OK", label);
    } finally { await page.close(); }
  }

  // A game still running across midnight keeps its legitimate hint, but
  // must not overwrite a newer puzzle started from a different tab.
  const page = await browser.newPage();
  try {
    await page.addInitScript(saved => {
      localStorage.setItem("parle.release.2", "closed");
      localStorage.setItem("gameState.v2", JSON.stringify(saved));
    }, {...old, gameStatus: "IN_PROGRESS", rowIndex: 1,
      boardState: ["carta", "", "", "", "", ""], evaluations: [old.evaluations[0], null, null, null, null, null]});
    await page.goto("http://127.0.0.1:" + server.address().port);
    await page.waitForSelector("game-row .guide");
    assert.equal(await page.locator("game-app").evaluate(g => g.puzzleId), yesterday);
    await page.evaluate(state => localStorage.setItem("gameState.v2", JSON.stringify(state)), blank);
    await page.keyboard.type("prato");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.querySelector("game-app").gameStatus === "WIN", null, {timeout: 4000});
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("gameState.v2"))), blank);
    console.log("Daily reset OK across tabs");
  } finally { await page.close(); }
}

server.listen(0, "127.0.0.1", async () => {
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
    await checkDailyReset(browser);
    for (const choice of [null, "#position", "#removeKeys"]) {
      for (const solution of ["mare", "prato", "limone"]) await play(browser, solution, choice);
    }
    for (const first of ["#position", "#removeKeys"]) {
      for (const second of ["#position", "#removeKeys"]) await play(browser, "mare", first, second);
    }
    await play(browser, "prato", "#removeKeys", "#position", 6);
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.close();
  }
});
