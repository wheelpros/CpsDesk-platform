import { CONTRACT_FILE_MAX_BYTES } from "@cpsdesk/contracts";
import { beforeEach, expect, it, vi } from "vitest";
import { canOpenPdf } from "@/shared/ui/files/pdf/can-open-pdf";
import { pdfProblem } from "./pdf-problem";

// The reader runs in a worker, which only a browser has. The journeys use the real one.
vi.mock("@/shared/ui/files/pdf/can-open-pdf", () => ({ canOpenPdf: vi.fn() }));

const pdf = (content: BlobPart, type = "application/pdf") =>
  new File([content], "contract.pdf", { type });

beforeEach(() => vi.mocked(canOpenPdf).mockReset().mockResolvedValue(true));

it("takes a PDF the portal can show", async () => {
  expect(await pdfProblem(pdf("%PDF-1.7 pages"))).toBeNull();
});

it("says so when a file only has a PDF's name", async () => {
  expect(await pdfProblem(pdf("plain words"))).toBe("contracts.upload.wrongType");
  expect(await pdfProblem(pdf("%PDF-1.7", "text/plain"))).toBe("contracts.upload.wrongType");
  expect(canOpenPdf).not.toHaveBeenCalled();
});

it("refuses one that is too big, or that the portal can't open", async () => {
  const huge = new Uint8Array(CONTRACT_FILE_MAX_BYTES + 1);
  expect(await pdfProblem(pdf(huge))).toBe("contracts.upload.tooBig");
  vi.mocked(canOpenPdf).mockResolvedValue(false);
  expect(await pdfProblem(pdf("%PDF-1.7 cut off"))).toBe("contracts.upload.unreadable");
});
