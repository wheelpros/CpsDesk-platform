import type { MeetingCopy } from "./meeting-copy";

export const en: MeetingCopy = {
  events: {
    booked: {
      subject: (t) => `Meeting booked: ${t}`,
      heading: (a) => `${a} booked a meeting with you`,
    },
    proposed: {
      subject: (t) => `Can you meet? ${t}`,
      heading: (a) => `${a} asks to meet. Confirm or decline in the portal`,
    },
    moved: { subject: (t) => `Meeting moved: ${t}`, heading: (a) => `${a} moved your meeting` },
    handed_over: {
      subject: (t) => `Meeting handed over: ${t}`,
      heading: (a) => `${a} is now meeting someone else on your team`,
    },
    host_assigned: {
      subject: (t) => `You now lead a meeting: ${t}`,
      heading: (a) => `${a} asked you to lead this meeting`,
    },
    new_host: {
      subject: (t) => `Someone new leads your meeting: ${t}`,
      heading: (a) => `${a} will now lead your meeting`,
    },
    confirmed: {
      subject: (t) => `Meeting confirmed: ${t}`,
      heading: (a) => `${a} confirmed the meeting`,
    },
    declined: {
      subject: (t) => `Meeting declined: ${t}`,
      heading: (a) => `${a} declined the meeting`,
    },
    cancelled: {
      subject: (t) => `Meeting cancelled: ${t}`,
      heading: (a) => `${a} cancelled the meeting`,
    },
    requested: {
      subject: (t) => `Meeting request: ${t}`,
      heading: (a) => `${a} asked for a meeting`,
    },
    request_changed: {
      subject: (t) => `Meeting request changed: ${t}`,
      heading: (a) => `${a} changed their meeting request`,
    },
    withdrawn: {
      subject: (t) => `Meeting request withdrawn: ${t}`,
      heading: (a) => `${a} withdrew their meeting request`,
    },
    picked: { subject: (t) => `Time picked: ${t}`, heading: (a) => `${a} picked a time to meet` },
  },
  lines: {
    when: "When",
    topic: "Topic",
    message: "Message",
    reason: "Reason",
    open: "Open the meeting",
  },
  link: {
    subject: (topic) => `Pick a time to meet: ${topic}`,
    heading: (host) => `${host} asks you to pick a time to meet`,
    action: "Pick a time",
    footnote: (until) =>
      `Times are open until ${until}. If the button doesn't work, open this address:`,
  },
  minutes: (count) => `${count} minutes`,
};
