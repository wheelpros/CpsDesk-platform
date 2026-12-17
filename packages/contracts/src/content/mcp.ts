import { z } from "zod";
import { readPageOf, recordInput } from "../mcp/paging";
import { searchInput } from "../mcp/staff";
import {
  contentCardSchema,
  contentStageSchema,
  contentTypeSchema,
  contentTeammateSchema,
  staffPostSchema,
} from "./replies";

export const postListInput = searchInput.extend({
  clientId: recordInput.shape.id.optional(),
  type: contentTypeSchema.optional(),
  stage: contentStageSchema.describe("Use awaiting for posts waiting for the client.").optional(),
});
const fields = {
  id: true,
  title: true,
  type: true,
  client: true,
  platform: true,
  stage: true,
  approval: true,
  date: true,
  time: true,
  shape: true,
} as const;
export const postListOutput = readPageOf(contentCardSchema.pick(fields));
export const postOutput = staffPostSchema.pick({
  ...fields,
  caption: true,
  priority: true,
  dueDate: true,
});
export const postTeamOutput = readPageOf(
  contentTeammateSchema.pick({ id: true, name: true, role: true, status: true }),
);
export const postTypesOutput = z.strictObject({ types: z.array(contentTypeSchema) });
