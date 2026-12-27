export interface SignInEvent {
  step: "authorize" | "callback" | "token";
  portal: string;
  outcome: string;
}

export type Report = (event: SignInEvent) => void;

/** One line per step for operators. Never who signed in, and never a code or a key. */
export const reportToConsole: Report = (event) => console.info(JSON.stringify(event));
