// Build both variants from the same source, then restore and build the lazy version.
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { gzipSync } from "node:zlib";
const original = readFileSync("src/App.jsx", "utf8");
const staticSource = original
  .replace(
    /const AgentPanel = lazy\(\(\) => import\(['"]\.\/pages\/AgentPanel['"]\)\);/,
    "import AgentPanel from './pages/AgentPanel';",
  )
  .replace(
    /<Suspense\s+fallback=\{[\s\S]*?\}\s*>\s*<AgentPanel \/>\s*<\/Suspense>/,
    "<AgentPanel />",
  );
if (
  staticSource === original ||
  staticSource.includes("const AgentPanel = lazy")
) {
  throw new Error(
    "Could not create the static baseline; check App.jsx formatting.",
  );
}
function build(label) {
  const log = execFileSync(
    process.execPath,
    ["node_modules/vite/bin/vite.js", "build"],
    { encoding: "utf8" },
  );
  writeFileSync(`evidence/build-${label}.txt`, log);
  process.stdout.write(log);
  const files = readdirSync("dist/assets").filter((name) =>
    name.endsWith(".js"),
  );
  return files.map((name) => ({
    name,
    bytes: statSync(`dist/assets/${name}`).size,
    gzipBytes: gzipSync(readFileSync(`dist/assets/${name}`)).length,
  }));
}
let before;
try {
  writeFileSync("src/App.jsx", staticSource);
  before = build("before");
} finally {
  writeFileSync("src/App.jsx", original);
}
const after = build("after");
if (
  before.some((file) => file.name.startsWith("AgentPanel-")) ||
  !after.some((file) => file.name.startsWith("AgentPanel-"))
) {
  throw new Error(
    "Expected no AgentPanel chunk before splitting and a separate chunk afterwards.",
  );
}
writeFileSync(
  "evidence/bundle-sizes.json",
  JSON.stringify({ unit: "bytes", before, after }, null, 2),
);
console.log(JSON.stringify({ before, after }, null, 2));
