// Run from the repository root with Playwright and Chromium available.
const assert = require("node:assert/strict");
const calendar = require("../calendar.js");
const { chromium } = require("playwright-core");
const fs = require("node:fs");
const path = require("node:path");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const [width, height] of [[320, 568], [1280, 800], [640, 320]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      page.setDefaultTimeout(5000);
      await page.route("**/*", route => {
        const url = new URL(route.request().url());
        if (url.pathname === "/config.js") return route.fulfill({ contentType: "text/javascript", body: 'window.TEAM_CONFIG={API_BASE_URL:"/api"}' });
        if (url.pathname === "/api/daily") return route.fulfill({ json: { puzzleId: calendar.puzzleId(Date.now()), word: "prato" } });
        if (url.origin !== "http://localhost") return route.abort();
        return route.fulfill({ path: path.join(process.cwd(), url.pathname) });
      });
      const returning = width === 1280;
      if (returning) await page.addInitScript(() => {
        localStorage.setItem("gameState.v2", JSON.stringify({ lastPlayedTs: Date.now() }));
      });
      // Global messages are opt-in. Inject one only in this test.
      const html = fs.readFileSync("index.html", "utf8").replace("<body>", `<body>
        <dialog id="announcement" class="announcement" data-announcement="test">
          <img data-src="images/cuore.svg" alt=""><form method="dialog"><button autofocus>OK</button></form>
        </dialog>`);
      await page.route("http://localhost/index.html", route => route.fulfill({ contentType: "text/html", body: html }));
      await page.goto("http://localhost/index.html");
      const dialog = page.locator("#announcement");
      const help = page.locator("game-modal[open] game-help");
      const key = "parle.announcement." + await dialog.getAttribute("data-announcement");
      if (!returning) {
        await help.waitFor();
        assert.equal(await dialog.isVisible(), false);
        await page.locator("game-modal .close-icon").click();
      }
      await dialog.waitFor();
      assert.equal(await help.count(), 0);
      await dialog.locator("img").evaluate(img => img.decode());
      assert.ok(await dialog.locator("img").evaluate(img => img.naturalWidth > 0));
      assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth));
      await page.evaluate(() => {
        window.keyCount = 0;
        window.addEventListener("keydown", () => window.keyCount++);
      });
      await page.keyboard.press("a");
      assert.equal(await page.evaluate(() => window.keyCount), 0);
      if (width === 320) await page.keyboard.press("Escape");
      else await dialog.getByRole("button").click();
      await page.waitForFunction(key => localStorage.getItem(key) === "1", key);
      await page.reload();
      await page.locator("game-app").evaluate(game => game.startupDone);
      assert.equal(await help.count(), 0);
      assert.equal(await dialog.isVisible(), false);
      const future = [1, 2].map(n =>
        `<dialog data-announcement="extra-${n}" data-priority="${n}"></dialog>`
      ).join("");
      await page.route("http://localhost/index.html", route => route.fulfill({
        contentType: "text/html",
        body: html.replace("<body>", "<body>" + future),
      }));
      await page.reload();
      for (const priority of [2, 1]) {
        const current = page.locator("dialog[open]");
        await current.waitFor();
        assert.equal(await current.getAttribute("data-announcement"), "extra-" + priority);
        await page.keyboard.press("Escape");
        await page.waitForFunction(n => localStorage.getItem("parle.announcement.extra-" + n) === "1", priority);
      }
      await page.close();
      console.log("OK", width, height);
    }
  } finally {
    await browser.close();
  }
})();
