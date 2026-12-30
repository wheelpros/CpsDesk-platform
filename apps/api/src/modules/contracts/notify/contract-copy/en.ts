import type { ContractCopy } from "./contract-message";

export const en: ContractCopy = {
  to_sign: {
    subject: ({ title }) => `A contract to sign: ${title}`,
    body: ({ title }) =>
      `“${title}” is ready for your signature. Read it, then sign it or ask for changes.`,
    open: "Read and sign",
  },
  signed: {
    subject: ({ title }) => `Contract signed: ${title}`,
    body: ({ title, by }) => `${by} signed “${title}”. The other side still has to sign it.`,
    open: "Open the contract",
  },
  complete: {
    subject: ({ title }) => `Signed by both sides: ${title}`,
    body: ({ title }) =>
      `“${title}” now has both signatures. You can open and download it at any time.`,
    open: "Open the contract",
  },
  changes_requested: {
    subject: ({ title }) => `Changes requested: ${title}`,
    body: ({ title, by }) =>
      `${by} asked for changes to “${title}”. Open it to read what they wrote.`,
    open: "Read the request",
  },
  ending: {
    subject: ({ title }) => `Contract ending soon: ${title}`,
    body: ({ title, day }) =>
      `“${title}” ends on ${day}. If the work goes on, you can renew it from its page.`,
    open: "Open the contract",
  },
};
