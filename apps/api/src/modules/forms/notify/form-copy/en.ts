import type { FormCopy } from "./form-event";

export const en: FormCopy = {
  needs_review: {
    subject: (title) => `Form to review: ${title}`,
    body: (title) => `“${title}” is waiting for your review before the client sees it.`,
    open: "Review the form",
  },
  released: {
    subject: (title) => `A form for you: ${title}`,
    body: (title) => `“${title}” is ready for you to fill in.`,
    open: "Open the form",
  },
  changed: {
    subject: (title) => `A form was updated: ${title}`,
    body: (title) => `“${title}” has changed. Answers you had started are kept where they fit.`,
    open: "Open the form",
  },
  approved: {
    subject: (title) => `Your form was approved: ${title}`,
    body: (title) => `“${title}” was approved and sent to the client.`,
    open: "Open the form",
  },
  returned: {
    subject: (title) => `Your form was returned: ${title}`,
    body: (title) => `“${title}” came back with a note. Open it to see what should change.`,
    open: "Open the form",
  },
  answered: {
    subject: (title) => `Form answered: ${title}`,
    body: (title) => `The client has sent their answers to “${title}”.`,
    open: "Read the answers",
  },
};
