import { expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import {
  listProjectsInput,
  searchClientsInput,
  searchClientsOutput,
  getProjectOutput,
} from "@cpsdesk/contracts";

it("rejects unbounded pages and caller-selected permission flags", () => {
  for (const schema of [listProjectsInput, searchClientsInput]) {
    for (const page of [0, 1.5, 100_001, "2"])
      expect(schema.safeParse({ page }).success).toBe(false);
    expect(schema.safeParse({ seesAll: true }).success).toBe(false);
  }
});

it("rejects an oversized page, contact fields or private milestone notes", () => {
  const company = { id: randomUUID(), name: "Example" };
  const page = { page: 1, pageSize: 10, total: 11 };
  for (const items of [Array(11).fill(company), [{ ...company, email: "private@example.test" }]]) {
    expect(searchClientsOutput.safeParse({ ...page, items }).success).toBe(false);
  }
  const project = { id: randomUUID(), title: "Example", status: "active", endDate: "2026-03-30" };
  const items = [{ title: "Release", dueDate: null, notes: "private" }];
  expect(getProjectOutput.safeParse({ ...project, milestones: { ...page, items } }).success).toBe(
    false,
  );
});
