import { ClientRecordChanges } from "../../clients/clients.changes";
import { SignUpChanges } from "../../clients/sign-ups/sign-ups.changes";
import { SignUpReads } from "../../clients/sign-ups/sign-ups.mcp";
import { TeamWorkReads } from "../../dashboard/team-work/team-work.mcp";
import { PageChanges } from "./page-changes";
import { PageReads } from "./page-reads";

export const pageToolProviders = [
  PageReads,
  PageChanges,
  TeamWorkReads,
  SignUpReads,
  ClientRecordChanges,
  SignUpChanges,
];
