const fs = require("node:fs");
const path = require("node:path");
fs.copyFileSync(path.join(__dirname, "../../calendar.js"), path.join(__dirname, "../dist/calendar.js"));