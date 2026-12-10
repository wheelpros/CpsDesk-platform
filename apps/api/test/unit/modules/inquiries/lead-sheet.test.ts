import { describe, expect, it } from "vitest";
import type { InquiryQuestion } from "@cpsdesk/contracts";
import type { InquiryLeads } from "../../../../src/modules/inquiries/leads/lead-export.repository";
import { leadRows } from "../../../../src/modules/inquiries/leads/lead-sheet";
import { LEAD_SHEET_LABELS } from "../../../../src/modules/inquiries/leads/lead-sheet.labels";

const COMPANY = "00000000-0000-4000-8000-000000000001";
const GOAL = "00000000-0000-4000-8000-000000000002";

const question = (id: string, prompt: string): InquiryQuestion => ({
  id,
  type: "text",
  prompt,
  required: false,
  options: [],
  single: false,
});

const data = (answers: InquiryLeads["leads"][number]["answers"]): InquiryLeads => ({
  title: "Free audit",
  questions: [question(COMPANY, "Company"), question(GOAL, "Goal")],
  leads: [
    {
      name: "Sam Lee",
      email: "sam@example.com",
      phone: null,
      status: "contacted",
      submittedAt: new Date("2026-12-08T12:05:00Z"),
      answers,
    },
  ],
});

describe("leadRows", () => {
  it("puts a lead on each row and each question in its own column", () => {
    const rows = leadRows(
      data([
        { questionId: GOAL, prompt: "Goal", text: null, choices: ["Sales", "Brand"] },
        { questionId: COMPANY, prompt: "Company", text: "=Northwind", choices: null },
      ]),
      "en",
      "Africa/Cairo",
    );
    expect(rows).toEqual([
      ["Name", "Email", "Phone", "Status", "Submitted", "Company", "Goal"],
      [
        "Sam Lee",
        "sam@example.com",
        "",
        "Contacted",
        "2026-12-08 14:05",
        "=Northwind",
        "Sales, Brand",
      ],
    ]);
  });

  it("gathers answers to removed questions in one last column, under their old prompts", () => {
    const rows = leadRows(
      data([{ questionId: null, prompt: "Budget", text: "5k", choices: null }]),
      "ar",
      "UTC",
    );
    expect(rows[0]!.at(-1)).toBe("أسئلة محذوفة");
    expect(rows[1]).toEqual([
      "Sam Lee",
      "sam@example.com",
      "",
      "تم التواصل",
      "2026-12-08 12:05",
      "",
      "",
      "Budget: 5k",
    ]);
  });

  it("heads the columns in the reader's language", () => {
    const rows = leadRows(data([]), "de", "UTC");
    expect(rows[0]!.slice(0, 5)).toEqual(LEAD_SHEET_LABELS.de.fixed);
    expect(rows[1]![3]).toBe(LEAD_SHEET_LABELS.de.status.contacted);
    expect(rows[1]![3]).not.toBe("Contacted");
  });
});
