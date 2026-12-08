const fs = require("node:fs");
const config = { API_BASE_URL: process.env.API_BASE_URL || "" };
fs.writeFileSync("config.js", "window.TEAM_CONFIG = " + JSON.stringify(config, null, 2) + ";\n");
