import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import type { Redis } from "ioredis";
import { oauthKey } from "../provider/oauth-redis";

// Cache the approval digest only. An active matching tenant record is always required.
const acquire = `
local ttl=redis.call('pttl',KEYS[1])
if ttl>0 and ttl<=3600000 then
  if ARGV[3]=='recheck' then return 3 end
  if ARGV[1]~='' and redis.call('get',KEYS[1])==ARGV[1] then return 1 end
end
if redis.call('exists',KEYS[2])==1 then return 0 end
local count=redis.call('incr',KEYS[3])
if count==1 then redis.call('expire',KEYS[3],60) end
if count>12 then return -1 end
redis.call('set',KEYS[2],ARGV[2],'PX',5000)
return 2`;
const finish = `
if redis.call('get',KEYS[2])~=ARGV[1] then return 0 end
if tonumber(ARGV[3])>0 then redis.call('set',KEYS[1],ARGV[2],'EX',ARGV[3]) end
redis.call('del',KEYS[2])
return 1`;

export async function revalidate(
  redis: Redis,
  agency: string,
  id: string,
  signal: AbortSignal,
  current: () => Promise<string | undefined>,
  refresh: () => Promise<{ digest: string; ttl: number }>,
) {
  const key = oauthKey(agency, "cimd", id);
  const owner = randomUUID();
  const lock = key + ":lock";
  const budget = oauthKey(agency, "cimd-budget", agency);
  let digest = await current();
  let rechecked = false;
  for (;;) {
    signal.throwIfAborted();
    const result = await redis.eval(
      acquire,
      3,
      key,
      lock,
      budget,
      digest ?? "",
      owner,
      !digest && !rechecked ? "recheck" : "",
    );
    // Another replica can commit and release its lease after our first SQL miss.
    // Retry the digest comparison once before spending the retrieval budget.
    if (result === 3) {
      digest = await current();
      rechecked = true;
      continue;
    }
    if (result === 1 && digest) return "hit";
    if (result === 2) break;
    if (result !== 0) throw new Error("Metadata limit");
    await delay(100, undefined, { signal });
    // Waiters only need a fresh SQL read after the previous owner has finished.
    if (!(await redis.exists(lock))) digest = await current();
  }
  try {
    signal.throwIfAborted();
    const approved = await refresh();
    signal.throwIfAborted();
    if ((await redis.eval(finish, 2, key, lock, owner, approved.digest, approved.ttl)) !== 1)
      throw new Error("Lost metadata lease");
    return "fetched";
  } catch (error) {
    await redis.eval(finish, 2, key, lock, owner, "", 0);
    throw error;
  }
}
