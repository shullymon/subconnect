// Orval generates an index.ts that references api.schemas.ts, which it does not
// produce for the zod client. This script removes that stale export line.
const fs = require("fs");
const path = require("path");
const indexPath = path.resolve(__dirname, "../../lib/api-zod/src/index.ts");
const content = fs.readFileSync(indexPath, "utf8");
const fixed = content
  .split("\n")
  .filter((l) => !l.includes("api.schemas"))
  .join("\n");
fs.writeFileSync(indexPath, fixed);
