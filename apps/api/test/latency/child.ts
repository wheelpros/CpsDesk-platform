import { fork, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";

/** Starts one of this folder's processes and waits for its first message. */
export async function start(file: string, env: NodeJS.ProcessEnv = {}) {
  const child = fork(resolve("test/latency", file), [], {
    // Only what a process needs to run, so nothing set on this computer leaks in.
    env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT, ...env },
    execArgv: [],
    stdio: ["ignore", "ignore", "inherit", "ipc"],
  });
  return { child, hello: await reply(child) };
}

async function reply(child: ChildProcess): Promise<unknown> {
  const ended = new AbortController();
  try {
    return await Promise.race([
      once(child, "message", { signal: ended.signal }).then(([message]) => message as unknown),
      once(child, "exit", { signal: ended.signal }).then(([code]) => {
        throw new Error(`Process ended early (${code})`);
      }),
    ]);
  } finally {
    ended.abort();
  }
}

export function ask(child: ChildProcess, message: object | string) {
  const answer = reply(child);
  child.send(message);
  return answer;
}
