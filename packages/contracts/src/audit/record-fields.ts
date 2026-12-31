import { date, datetime, minutes, people, percent, person, status, text } from "./fields";

/** The values Tracking shows for each kind of record, shared by its actions. */
export const project = {
  title: text,
  startDate: date,
  endDate: date,
  status: status("project"),
  progress: percent,
  managerUserId: person,
  memberIds: people,
};
export const phase = { title: text, status: status("publish"), date };
export const post = { title: text, status: status("publish"), date };
export const form = { title: text, status: status("form") };
export const contract = { title: text, status: status("contract") };
export const contractDetails = { title: text, price: text, startsOn: date, endsOn: date };
export const meeting = {
  topic: text,
  startsAt: datetime,
  durationMinutes: minutes,
  status: status("meeting"),
  hostUserId: person,
};
export const report = { title: text, userId: person, dueDate: date };
export const fileName = { name: text };
