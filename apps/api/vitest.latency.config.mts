import config from "./vitest.config.mts";
export default { ...config, test: { ...config.test, include: ["test/latency/*.latency.ts"] } };
