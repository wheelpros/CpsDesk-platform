// One API replica in its own process, started from the build with the settings it is given.
// It skips main.js so the repository's .env can't change what is measured.
import { createRequire } from "node:module";
import { monitorEventLoopDelay } from "node:perf_hooks";
import process from "node:process";

const require = createRequire(import.meta.url);
const { createApp } = require("../../dist/app.js");
const { loadConfig } = require("../../dist/config.js");

const app = await createApp(loadConfig());
await app.listen(0, "127.0.0.1");
const delay = monitorEventLoopDelay({ resolution: 10 });
delay.enable();

process.on("message", async (message) => {
  if (message === "stop") {
    await app.close();
    process.exit(0);
  }
  if (message === "reset") delay.reset();
  process.send({
    loopP99Ms: Number((delay.percentile(99) / 1e6).toFixed(2)),
    rssMiB: Math.round(process.memoryUsage.rss() / 2 ** 20),
  });
});
process.send({ port: app.getHttpServer().address().port });
