const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const out = process.argv[2] || "_site";
fs.mkdirSync(out);
for (const name of ["index.html", "config.js", "start.js", "hint.js", "wordle-it.js", "calendar.js", "solutions.js",
  "editoriale.css", "teams.css", "bacheca.js", "teams.js", "statistics.js", "pending.js", "manifest.json", "images", "fonts", "guesses", "LICENSE"]) {
  fs.cpSync(name, path.join(out, name), { recursive: true });
}
fs.writeFileSync(path.join(out, "sw.js"), fs.readFileSync("sw.js", "utf8").replace("BUILD_ID", crypto.randomUUID()));
