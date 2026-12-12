import type { MyWorkItem, TeamWorkItem } from "@cpsdesk/contracts";
import { linkOptions } from "@tanstack/react-router";

/** A task on either list: mine or the team's. */
export type Task = MyWorkItem | TeamWorkItem;
type OtherTask = Exclude<Task, { type: "phase" }>;

/** The page that opens a task other than a phase. */
export function taskLink(item: OtherTask) {
  switch (item.type) {
    case "content":
      return linkOptions({ to: "/content/$id", params: { id: item.postId } });
    case "inquiry":
      return linkOptions({ to: "/inquiries", search: { tab: "leads", lead: item.leadId } });
    case "report":
      return linkOptions({ to: "/activity-reports/$id", params: { id: item.reportId } });
  }
}

export function taskKey(item: Task): string {
  switch (item.type) {
    case "phase":
      return item.phaseId;
    case "content":
      return item.postId;
    case "inquiry":
      return item.leadId;
    case "report":
      return item.reportId;
  }
}

/** What a task belongs to: its project and client, its inquiry, or the report's author. */
export function taskContext(item: Task): string | null {
  switch (item.type) {
    case "phase":
      return `${item.projectTitle} ${item.clientName}`;
    case "content":
      return item.clientName;
    case "inquiry":
      return item.inquiryTitle;
    case "report":
      return item.authorName;
  }
}

export const taskTypeOf = (item: Task) => item.type;

export const taskSearchText = (item: Task) =>
  [item.title, taskContext(item)].filter(Boolean).join(" ");
