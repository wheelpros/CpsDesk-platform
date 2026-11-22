/**
 * Wraps a typed value (a name, an email) in Unicode isolates, so it keeps its
 * own direction inside a translated sentence. For plain strings such as toasts
 * and dialog text, where a <bdi> can't go.
 */
export const isolate = (value: string) => `⁨${value}⁩`;
