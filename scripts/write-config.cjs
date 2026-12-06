const fs = require("node:fs");
const keys = ["API_BASE_URL", "ENTRA_EXTERNAL_TENANT_ID", "ENTRA_AUTHORITY", "SPA_CLIENT_ID", "API_SCOPE", "SPA_REDIRECT_URI"];
const config = Object.fromEntries(keys.map(key => [key, process.env[key] || ""]));
if (Object.values(config).some(Boolean) && Object.values(config).some(value => !value)) {
  throw new Error("Incomplete public frontend configuration");
}
fs.writeFileSync("config.js", "window.TEAM_CONFIG = " + JSON.stringify(config, null, 2) + ";\n");