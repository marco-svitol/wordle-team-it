const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const calendar = require("../calendar.js");
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    for (const [width, height, word] of [[320,568,"limone"],[390,844,"prato"],[1280,800,"mare"]]) {
      const page = await browser.newPage({ viewport: { width, height }, colorScheme: "dark" });
      page.setDefaultTimeout(4500);
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem("parle.rules","1"));
      await page.route("**/*",route => {
        const url = new URL(route.request().url());
        if (url.origin !== "http://localhost") return route.abort();
        if (url.pathname === "/config.js") return route.fulfill({ contentType:"text/javascript", body:'window.TEAM_CONFIG={API_BASE_URL:"/api"}' });
        if (url.pathname === "/api/daily") return route.fulfill({ json:{puzzleId:calendar.puzzleId(Date.now()),word} });
        if (url.pathname.startsWith("/api/archive/")) {
          const month=url.pathname.split("/").pop();
          return route.fulfill({json:Array.from({length:28},(_,i)=>({puzzleId:month+"-"+String(28-i).padStart(2,"0"),word}))});
        }
        return route.fulfill({path:"."+url.pathname});
      });
      await page.goto("http://localhost/index.html");
      await page.locator("#dismiss-release").click();
      await page.evaluate(()=>document.fonts.ready);
      assert.equal(await page.locator("nav button").count(),5);
      assert(await page.locator("body.nightmode").count());
      assert((await page.locator("nav").boundingBox()).y < height-40);
      if(process.env.CAPTURE_DIR) await page.screenshot({path:process.env.CAPTURE_DIR+"/play"+width+".png"});
      await page.locator("#settings").click();
      const settings = page.locator("game-settings");
      const feedback = settings.getByRole("link", { name: "Feedback", exact: true });
      await feedback.waitFor();
      assert.equal(await feedback.getAttribute("href"), "https://github.com/marco-svitol/wordle-team-it/issues");
      assert.equal(await settings.getByText("Issue su GitHub").count(), 0);
      const offsets = await settings.locator("summary, .help-feedback").evaluateAll(items =>
        items.map(el => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft)));
      assert.equal(offsets.length, 4);
      assert.ok(offsets.every(x => x === offsets[0] && x >= 16));
      if (process.env.CAPTURE_DIR) await page.screenshot({animations:"disabled",path:process.env.CAPTURE_DIR+"/settings"+width+".png"});
      await page.locator("#dark-theme").selectOption("false");
      assert.equal(await page.locator("body.nightmode").count(),0);
      await page.locator("#dark-theme").selectOption("system");
      assert.equal(await page.locator("body.nightmode").count(),1);
      await page.emulateMedia({colorScheme:"light"});
      await page.locator("body:not(.nightmode)").waitFor();
      await page.locator(".word-archive summary").click();
      await page.locator("#archive-month").selectOption({index:1});
      const days = page.locator(".archive-grid button");
      await days.nth(20).click();
      assert.equal(await days.first().textContent(),"1");
      const offset = await days.nth(21).evaluate(el=>el.getBoundingClientRect().top);
      await days.nth(21).click();
      assert.equal(await days.nth(21).evaluate(el=>el.getBoundingClientRect().top),offset);
      assert((await page.locator(".archive-selection").textContent()).includes(word));
      assert.deepEqual(errors,[]);
      console.log("OK",width,word.length);
      await page.close();
    }
  } finally { await browser.close(); }
})();
