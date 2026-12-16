export interface Sample {
  name: string;
  status: number;
  ok: boolean;
  ms: number;
}

// The limits proposed in docs/engineering/mcp-phase-5.md.
const PORTAL_P95_MS = 75;
const INCREASE_MS = 10;
const INCREASE_SHARE = 0.2;

export function summary(samples: Sample[]) {
  const times = samples.map((sample) => sample.ms).sort((a, b) => a - b);
  const at = (share: number) => Number(times[Math.ceil(times.length * share) - 1]!.toFixed(2));
  return {
    n: samples.length,
    failed: samples.filter((sample) => !sample.ok).length,
    throttled: samples.filter((sample) => sample.status === 429).length,
    p50: at(0.5),
    p95: at(0.95),
    p99: at(0.99),
    max: at(1),
  };
}

export function verdict(baselineP95: number, mixedP95: number) {
  const allowed = Math.max(INCREASE_MS, baselineP95 * INCREASE_SHARE);
  const increase = Number((mixedP95 - baselineP95).toFixed(2));
  const withinLimits =
    baselineP95 <= PORTAL_P95_MS && mixedP95 <= PORTAL_P95_MS && increase <= allowed;
  return { increase, withinLimits };
}
