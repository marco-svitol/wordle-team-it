const fs = require("node:fs");
const { version } = require("../package.json");

const config = {
  API_BASE_URL: process.env.API_BASE_URL || "",
  APP_VERSION: version,
  BUILD_SHA: process.env.GITHUB_SHA?.slice(0, 7) || "",
};
fs.writeFileSync("config.js", "window.TEAM_CONFIG = " + JSON.stringify(config, null, 2) + ";\n");
