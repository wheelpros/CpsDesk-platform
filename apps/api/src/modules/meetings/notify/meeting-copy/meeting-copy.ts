export type MeetingEvent =
  | "booked"
  | "proposed"
  | "moved"
  | "handed_over"
  | "new_host"
  | "host_assigned"
  | "confirmed"
  | "declined"
  | "cancelled"
  | "requested"
  | "request_changed"
  | "withdrawn"
  | "picked";

export interface MeetingCopy {
  events: Record<
    MeetingEvent,
    { subject: (topic: string) => string; heading: (actor: string) => string }
  >;
  lines: { when: string; topic: string; message: string; reason: string; open: string };
  /** The email that sends a booking link. */
  link: {
    subject: (topic: string) => string;
    heading: (host: string) => string;
    action: string;
    footnote: (until: string) => string;
  };
  minutes: (count: number) => string;
}
