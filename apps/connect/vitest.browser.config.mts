import config from "../api/vitest.config.mts";
export default { ...config, test: { ...config.test, include: ["test/*.browser.ts"] } };
