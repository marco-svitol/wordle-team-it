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

if (process.env.PARLE_NEW_YEAR !== "2027") return;

// Last successful pre-2.0 Pages release. Keep its browser assets isolated.
const legacy = "a460be9fca1317aae2c2a54cb8c19de3b1fc67ef";
const readLegacy = name => require("node:child_process").execFileSync(
  "git", ["show", legacy + ":" + name], { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
const assets = ["calendar.js", "solutions.js", "bacheca.js", "pending.js",
  "statistics.js", "wordle-it.js", "teams.js", "teams.css"];
fs.mkdirSync(path.join(out, "legacy"));
let old = readLegacy("index.html");
for (const name of assets) {
  let source = readLegacy(name);
  if (name === "wordle-it.js") source = source.replace('"teams.css"', '"legacy/teams.css"');
  fs.writeFileSync(path.join(out, "legacy", name), source);
  old = old.replace('"' + name + '"', '"legacy/' + name + '"');
}
const config = fs.readFileSync("config.js", "utf8")
  .replace(/"APP_VERSION": "[^"]*"/, '"APP_VERSION": "' + JSON.parse(readLegacy("package.json")).version + '"')
  .replace(/"BUILD_SHA": "[^"]*"/, '"BUILD_SHA": "' + legacy.slice(0, 7) + '"');
fs.writeFileSync(path.join(out, "legacy/config.js"), config);
old = old.replace('"config.js"', '"legacy/config.js"');

// Only static, trusted build inputs. Preserve parser order for custom elements.
// Keep the head metadata visible to link previews on both sides of the cutoff.
const current = fs.readFileSync("index.html", "utf8");
const split = html => html.indexOf('<link rel="stylesheet"');
if (split(old) < 0 || split(current) < 0) throw Error("Missing stylesheet boundary");
const markup = html => JSON.stringify(html.slice(split(html))).replaceAll("<", "\\u003c");
const gate = fs.readFileSync("scripts/cutover.js", "utf8");
fs.writeFileSync(path.join(out, "index.html"), current.slice(0, split(current)) +
  "<script>\n" + gate + "\ndocument.write(selectRelease(" + markup(old) + "," + markup(current) + "));\n</script>");
