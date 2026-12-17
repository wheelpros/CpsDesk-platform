import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  contentWarning,
  inquiryAttachment,
  INQUIRY_MIN_FILL_MS,
  pendingChange,
  prepareInquiryInput,
  submittedInquiry,
  type PrepareInquiry,
  type SubmitInquiry,
} from "@cpsdesk/contracts";
import { afterCommit, type AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { hashToken, newToken } from "../../../core/auth/tokens";
import { ActivityRepository } from "../../mcp/activity/activity.repository";
import { ConfirmationExpiry } from "../../mcp/changes/confirmation-expiry";
import { ConfirmationRepository } from "../../mcp/changes/confirmation.repository";
import { StaleChange, UnknownChange } from "../../mcp/changes/confirmation.service";
import { quote } from "../../mcp/changes/summary";
import { checkLead, type CheckedLead } from "./lead-answers";
import type { PublicInquiryRow } from "./public-inquiry.repository";
import { PublicInquiryService } from "./public-inquiry.service";

export interface InquiryCall {
  agency: AgencyRow;
  requestId: string;
  start: number;
  confirmationId?: string;
  recorded?: boolean;
}

const operation = "submit_inquiry_response";
const oneHour = 60 * 60 * 1000;
const fields = prepareInquiryInput.omit({ formToken: true, slug: true });
function visitor(agency: AgencyRow, { slug, formToken }: PrepareInquiry | SubmitInquiry) {
  return { agencyId: agency.id, visitorHash: hashToken(JSON.stringify([slug, formToken])) };
}

function summaryFor(host: string, form: PublicInquiryRow, lead: CheckedLead) {
  return [
    "Submit this response to " + host + " for " + quote(form.title),
    "Name = " + quote(lead.name),
    ...(lead.email ? ["Email = " + quote(lead.email)] : []),
    ...(lead.phone ? ["Phone = " + quote(lead.phone)] : []),
    ...lead.answers.map((a) => quote(a.prompt) + " = " + quote(a.text ?? a.choices)),
  ].join("\n");
}

@Injectable()
export class InquirySubmissionService {
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly inquiries: PublicInquiryService,
    private readonly confirmations: ConfirmationRepository,
    private readonly expiry: ConfirmationExpiry,
    private readonly history: ActivityRepository,
  ) {}

  // A fresh visitor capability on every open. No server-side state until a proposal is saved.
  private signature(agency: AgencyRow, slug: string, form: PublicInquiryRow, prefix: string) {
    return createHmac("sha256", this.config.MCP_COOKIE_SECRET!)
      .update(
        JSON.stringify(["public-inquiry-v1", agency.id, agency.subdomain, slug, form, prefix]),
      )
      .digest("base64url");
  }

  async open({ agency }: InquiryCall, slug: string) {
    const form = await this.inquiries.find(agency, slug);
    const prefix = Date.now() + "." + newToken();
    return inquiryAttachment.parse({
      warning: contentWarning,
      untrusted_content: this.inquiries.display(form),
      ...(form.takingAnswers && {
        formToken: prefix + "." + this.signature(agency, slug, form, prefix),
      }),
    });
  }

  private async current(agency: AgencyRow, { slug, formToken }: PrepareInquiry | SubmitInquiry) {
    const form = await this.inquiries.find(agency, slug);
    const [start, nonce, signature] = formToken.split(".");
    const expected = this.signature(agency, slug, form, start + "." + nonce);
    if (!form.takingAnswers || !timingSafeEqual(Buffer.from(expected), Buffer.from(signature!)))
      throw new NotFoundException();
    return {
      form,
      age: Date.now() - Number(start),
      host: agency.subdomain + "." + this.config.BASE_DOMAIN,
    };
  }

  async prepare(call: InquiryCall, args: PrepareInquiry, signal: AbortSignal) {
    const { form, age, host } = await this.current(call.agency, args);
    if (age < INQUIRY_MIN_FILL_MS || age > oneHour) throw new BadRequestException();
    const lead = checkLead(form, args);
    const summary = summaryFor(host, form, lead);
    if (Buffer.byteLength(JSON.stringify(summary)) > 16000) throw new BadRequestException();
    const details = {
      name: lead.name,
      email: lead.email ?? "",
      phone: lead.phone ?? "",
      answers: Object.fromEntries(lead.answers.map((a) => [a.questionId, a.text ?? a.choices])),
    };
    signal.throwIfAborted();
    const id = randomUUID();
    const code = newToken();
    const expiresAt = await this.confirmations.save(visitor(call.agency, args), {
      id,
      operation,
      code,
      summary,
      details,
    });
    call.confirmationId = id;
    await this.expiry.schedule(call.agency.id, expiresAt);
    return pendingChange.parse({
      status: "pending",
      warning: contentWarning,
      code,
      expiresAt,
      instruction:
        "Show the whole summary as plain text and ask. Only after explicit agreement call submit_inquiry_response with the same slug, formToken, code and unchanged summary.",
      untrusted_content: { summary },
    });
  }

  async submit(call: InquiryCall, proof: SubmitInquiry, signal: AbortSignal) {
    signal.throwIfAborted();
    const { agency, requestId } = call;
    const row = await this.confirmations.claim(
      visitor(agency, proof),
      proof,
      (name) => name === operation,
    );
    if (!row) throw new NotFoundException();
    call.confirmationId = row.id;
    if (row.result) return submittedInquiry.parse(row.result);
    if (row.claimedAt) throw new UnknownChange();
    return this.confirmations.atomic(agency.id, async (tx) => {
      const { form, host } = await this.current(agency, proof);
      const lead = checkLead(form, fields.parse(row.details));
      if (summaryFor(host, form, lead) !== proof.summary) throw new StaleChange();
      signal.throwIfAborted();
      await afterCommit(async () => {
        call.recorded = true;
      });
      const receipt = submittedInquiry.parse({
        status: "submitted",
        warning: contentWarning,
        untrusted_content: await this.inquiries.save(agency, form, lead, requestId),
      });
      await this.confirmations.finish(tx, row.id, receipt);
      await this.history.record(agency.id, {
        operation,
        requestId,
        confirmationId: row.id,
        outcome: "success",
        durationMs: Math.round(performance.now() - call.start),
      });
      signal.throwIfAborted();
      return receipt;
    });
  }
}
