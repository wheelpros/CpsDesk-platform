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
 * Loads Microsoft Clarity, once. The whole page is masked, over whatever the
 * Clarity project is set to, so names, messages and files never leave the
 * portal. Nobody is asked, so no consent is reported: Clarity then records
 * without cookies where it requires consent (EEA, UK, Switzerland). Its
 * own snippet is an inline script, which the Content-Security-Policy refuses.
 */
export function startClarity(projectId: string) {
  if (window.clarity) return;
  document.documentElement.setAttribute("data-clarity-mask", "true");
  hideLinkTargets();

  window.clarity = queueCalls();

  const script = document.createElement("script");
  script.async = true;
  script.src = `${SCRIPT_ORIGIN}/tag/${projectId}`;
  document.head.append(script);
}
