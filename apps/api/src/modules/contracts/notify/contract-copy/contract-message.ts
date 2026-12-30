/** What an email about a contract says. Names people and dates, never the contract's text. */
export type ContractMessage =
  | { event: "to_sign" | "complete"; title: string }
  | { event: "signed" | "changes_requested"; title: string; by: string }
  | { event: "ending"; title: string; endsOn: string };

export type ContractEvent = ContractMessage["event"];

/** The values a sentence can use. The day is already written in the reader's language. */
export interface ContractWords {
  title: string;
  by: string;
  day: string;
}

export type ContractCopy = Record<
  ContractEvent,
  {
    subject: (words: ContractWords) => string;
    body: (words: ContractWords) => string;
    open: string;
  }
>;
