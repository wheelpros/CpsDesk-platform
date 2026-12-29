import { execFileSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";

const docker = (...args) => execFileSync("docker", args, { encoding: "utf8" }).trim();

async function waitUntilUp(origin) {
  for (let attempt = 0; attempt < 40; attempt++) {
    if (await fetch(origin).catch(() => null)) return;
    await wait(250);
  }
  throw new Error("The web image didn't start.");
}

/** Starts a built web image, runs a check against its address and stops it again. */
export async function withWebImage(image, env, check) {
  const flags = env.flatMap((variable) => ["-e", variable]);
  const container = docker("run", "-d", "--rm", "-p", "127.0.0.1::8080", ...flags, image);
  try {
    const origin = `http://${docker("port", container, "8080/tcp")}`;
    await waitUntilUp(origin);
    await check(origin);
  } finally {
    docker("stop", container);
  }
}
