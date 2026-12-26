// Private subprocess of season.py. Do not pipe its output to CI logs.
const fs = require("node:fs");
const { generate } = require("../api/src/rotation");
const { validate } = require("../api/scripts/calendar.cjs");
const { history, start, days, catalog } = JSON.parse(fs.readFileSync(0,"utf8"));
const planned = generate(catalog,history,start,days);
validate([...history,...planned],history.find(r=>r.theme)?.puzzleId || start,catalog);
process.stdout.write(JSON.stringify(planned));
