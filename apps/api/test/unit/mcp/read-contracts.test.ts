import { expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import {
  openTimesInput,
  teamInput,
  readRecord,
  scheduleInput,
  workInput,
  getProjectInput,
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
  const estimate = { minutes: 90, missing: 1 };
  const project = {
    id: randomUUID(),
    title: "Example",
    status: "active",
    endDate: "2026-03-30",
    estimate,
  };
  const item = { id: randomUUID(), title: "Release", dueDate: null };
  expect(
    getProjectOutput.safeParse({ ...project, milestones: { ...page, items: [item] } }).success,
  ).toBe(true);
  const items = [{ ...item, notes: "private" }];
  expect(getProjectOutput.safeParse({ ...project, milestones: { ...page, items } }).success).toBe(
    false,
  );
});

it("never accepts authority or permission fields in a read input", () => {
  const dates = { from: "2027-01-01", to: "2027-01-14" };
  for (const [schema, valid] of [
    [readRecord, { id: randomUUID() }],
    [getProjectInput, { id: randomUUID() }],
    [teamInput, { id: randomUUID() }],
    [scheduleInput, {}],
    [workInput, {}],
    [searchClientsInput, {}],
    [listProjectsInput, {}],
    [openTimesInput, dates],
  ] as const) {
    expect(schema.safeParse(valid).success).toBe(true);
    for (const key of ["agencyId", "userId", "access", "holds", "seesAll"])
      expect(schema.safeParse({ ...valid, [key]: randomUUID() }).success).toBe(false);
  }
  for (const invalid of [
    { to: "2026-12-31" },
    { to: "2027-02-12" },
    { duration: 0 },
    { zone: "bad zone" },
    { page: 0 },
  ]) {
    expect(openTimesInput.safeParse({ ...dates, ...invalid }).success).toBe(false);
  }
});
