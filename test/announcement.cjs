// Run from the repository root with Playwright and Chromium available.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const path = require("node:path");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const [width, height] of [[320, 568], [1280, 800], [640, 320]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      page.setDefaultTimeout(5000);
      await page.route("**/*", route => {
        const url = new URL(route.request().url());
        if (url.origin !== "http://localhost") return route.abort();
        return route.fulfill({ path: path.join(process.cwd(), url.pathname) });
      });
      await page.goto("http://localhost/index.html");
      const dialog = page.locator("#announcement");
      const key = "parle.announcement";
      const id = await dialog.getAttribute("data-announcement");
      assert.ok(await dialog.isVisible());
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
      await page.waitForFunction(([key, id]) => localStorage.getItem(key) === id, [key, id]);
      await page.reload();
      assert.equal(await dialog.isVisible(), false);
      await page.evaluate(key => localStorage.setItem(key, "previous"), key);
      await page.reload();
      assert.ok(await dialog.isVisible());
      await page.close();
      console.log("OK", width, height);
    }
  } finally {
    await browser.close();
  }
})();
