import { hideLinkTargets } from "./hide-link-targets";

type ClarityCall = [command: string, ...args: unknown[]];

/** Clarity's global: calls wait in `q` until its script has loaded and takes over. */
interface Clarity {
  (...call: ClarityCall): void;
  q?: ClarityCall[];
}

declare global {
  interface Window {
    clarity?: Clarity;
  }
}

const SCRIPT_ORIGIN = "https://www.clarity.ms";

function queueCalls(): Clarity {
  const clarity: Clarity = (...call) => {
    (clarity.q ??= []).push(call);
  };
  return clarity;
}

/**
 * Loads Microsoft Clarity, once, for someone who agreed. The whole page is
 * masked, over whatever the Clarity project is set to, so names, messages and
 * files never leave the portal. Clarity's own snippet is an inline script,
 * which the Content-Security-Policy refuses.
 */
export function startClarity(projectId: string) {
  if (window.clarity) return;
  document.documentElement.setAttribute("data-clarity-mask", "true");
  hideLinkTargets();

  window.clarity = queueCalls();
  window.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });

  const script = document.createElement("script");
  script.async = true;
  script.src = `${SCRIPT_ORIGIN}/tag/${projectId}`;
  document.head.append(script);
}

/** Withdraws consent, which deletes Clarity's cookies, and reloads the page without its script. */
export function stopClarity() {
  if (!window.clarity) return;
  window.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "denied" });
  window.location.reload();
}
