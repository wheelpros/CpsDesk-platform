// Sends requests at a fixed rate from its own process. Latency counts from the moment a
// request was due, so a slow reply can't hide the wait it causes for the next ones.
import { Agent, request } from "node:http";
import { performance } from "node:perf_hooks";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";

const agent = new Agent({ keepAlive: true, maxSockets: 64 });

function send({ port, path, method = "GET", headers, body }) {
  return new Promise((resolve) => {
    const req = request({ host: "127.0.0.1", port, path, method, headers, agent }, (res) => {
      let text = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => (text += chunk));
      res.on("end", () => resolve({ status: res.statusCode, text }));
      res.on("error", () => resolve({ status: 0, text: "" }));
    });
    req.setTimeout(10_000, () => req.destroy());
    req.on("error", () => resolve({ status: 0, text: "" }));
    req.end(body);
  });
}

process.on("message", async ({ requests, ratePerSecond, seconds }) => {
  const total = Math.round(ratePerSecond * seconds);
  const start = performance.now() + 100;
  const results = [];
  const pending = [];
  for (let i = 0; i < total; i++) {
    const due = start + (i * 1000) / ratePerSecond;
    const wait = due - performance.now();
    if (wait > 0) await delay(wait);
    const item = requests[i % requests.length];
    pending.push(
      send(item).then(({ status, text }) => {
        const ok = status === 200 && (!item.expect || text.includes(item.expect));
        results.push({ name: item.name, status, ok, ms: performance.now() - due });
      }),
    );
  }
  await Promise.all(pending);
  process.send(results);
});
process.on("disconnect", () => process.exit(0));
process.send("ready");
