// Publish only sanitized results: raw Postman reports include credentials and stay in .local.
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = (name) =>
  JSON.parse(fs.readFileSync(path.join(root, ".local", name), "utf8"));
const postman = read("postman-results.json");
const api = read("api-results.json");
const database = read("database-verification.json");
if (postman.run.failures.length)
  throw new Error("Refusing to publish a failed Postman run as successful");
const samples = postman.run.executions
  .filter((x) => /^(MISS|HIT) measurement/.test(x.item.name))
  .map((x) => ({
    sample: Number(x.item.name.split(" ").at(-1)),
    cache: x.response.header.find((h) => h.key.toLowerCase() === "x-cache")
      .value,
    milliseconds: x.response.responseTime,
    status: x.response.code,
  }));
const means = Object.fromEntries(
  ["MISS", "HIT"].map((kind) => {
    const rows = samples.filter((s) => s.cache === kind);
    if (rows.length !== 3 || rows.some((r) => r.status !== 200))
      throw new Error("Expected three successful measurements per cache state");
    return [
      kind,
      rows.reduce((sum, r) => sum + r.milliseconds, 0) / rows.length,
    ];
  }),
);
const log = fs
  .readFileSync(path.join(root, ".local/server.log"), "utf8")
  .split(/\r?\n/);
const start = log.findIndex((l) => l.startsWith("[NOTIFY] start"));
const trackingId = log[start]?.split(" ").at(-1);
const response = log.findIndex(
  (l, i) => i > start && l.startsWith("[POST] [/api/v1/parcels] [201]"),
);
const done = log.findIndex(
  (l) => l.startsWith("[NOTIFY] done") && l.includes(trackingId),
);
if (start < 0 || response < start || done < response)
  throw new Error("Notification response ordering not verified");
const evidence = {
  recordedAt: new Date().toISOString(),
  postman: {
    runner: "Newman 6.2.3 (Postman command-line collection runner)",
    requests: postman.run.stats.requests,
    assertions: postman.run.stats.assertions,
    failures: postman.run.failures.length,
    samples,
    averageMilliseconds: means,
  },
  api: {
    recordedAt: api.measuredAt,
    checks: api.results.length,
    results: api.results,
  },
  database,
  notification: {
    trackingId,
    verifiedOrder: [log[start], log[response], log[done]],
  },
  graphicalEvidence: "See README and the PDF report for separately captured graphical evidence and any remaining gaps.",
};
fs.mkdirSync(path.join(root, "evidence"), { recursive: true });
fs.writeFileSync(
  path.join(root, "evidence/verification.json"),
  JSON.stringify(evidence, null, 2),
);
fs.writeFileSync(
  path.join(root, "evidence/notification.txt"),
  evidence.notification.verifiedOrder.join("\n") + "\n",
);
console.log("Sanitized evidence exported. Cache averages:", means);
