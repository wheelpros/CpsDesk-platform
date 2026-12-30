import { sharedSampleTexts, type DemoText } from "@cpsdesk/db";
import {
  CONTRACT_DEFAULT_REMINDER,
  type ContractDetail,
  type ContractDraft,
  type ContractParties,
  type ContractSigners,
  type ContractText,
  type ContractType,
  type MyContract,
} from "@cpsdesk/contracts";
import { pdf } from "../../images/render";
import type { ShowcaseContext } from "../../showcase-context";
import { daysFromToday } from "../notes";

const { contracts: c } = sharedSampleTexts;
const AT = "/api/contracts";

interface Sample {
  client: string;
  title: DemoText;
  type: ContractType;
  /** Its first and last day, counted from today. */
  days: [number, number];
}

/** What the Director and the clients do with a contract, each through the portal's own rules. */
export class ContractDesk {
  constructor(private readonly ctx: ShowcaseContext) {}

  async write(sample: Sample, text: ContractText): Promise<ContractDetail> {
    const director = await this.ctx.director();
    const about = await this.about(sample);
    const { firstParty, secondParty } = await director.get<ContractParties>(
      `${AT}/clients/${about.clientId}/parties`,
    );
    const draft = { ...about, firstParty, secondParty, text } satisfies ContractDraft;
    return director.write("POST", AT, draft);
  }

  /** The Director signs as they send it, so only the client's signature is left. */
  async send({ id, version }: ContractDetail): Promise<ContractDetail> {
    const director = await this.ctx.director();
    const signers = await director.get<ContractSigners>(`${AT}/${id}/signers`);
    return director.write("POST", `${AT}/${id}/send`, {
      version,
      staffSignerId: await this.ctx.userId(this.ctx.staffEmail("director")),
      clientSignerId: signers.client[0]!.id,
      message: c.sentMessage.ar,
      reminderDays: CONTRACT_DEFAULT_REMINDER,
      jobTitle: c.directorTitle.ar,
    });
  }

  async signAs(client: string, { id, version }: ContractDetail): Promise<MyContract> {
    const owner = await this.ctx.as(this.ctx.ownerEmailOf(client));
    const { name } = await owner.get<{ name: string }>("/api/auth/me");
    return owner.write("POST", `/api/me/contracts/${id}/sign`, {
      version,
      fullName: name,
      jobTitle: c.ownerTitle.ar,
      agreed: true,
    });
  }

  async askForChanges(client: string, { id, version }: ContractDetail): Promise<MyContract> {
    const owner = await this.ctx.as(this.ctx.ownerEmailOf(client));
    return owner.write("POST", `/api/me/contracts/${id}/changes`, {
      version,
      note: c.changesAsked.ar,
    });
  }

  async uploadPaper(sample: Sample): Promise<ContractDetail> {
    const director = await this.ctx.director();
    const options = JSON.stringify({ source: "paper", ...(await this.about(sample)) });
    return director.upload("POST", `${AT}/upload`, await pdf("contract.pdf"), {
      fields: { options },
    });
  }

  private async about({ client, title, type, days: [starts, ends] }: Sample) {
    return {
      clientId: await this.ctx.clientId(client),
      title: title.ar,
      type,
      language: "ar" as const,
      startsOn: daysFromToday(starts),
      endsOn: daysFromToday(ends),
    };
  }
}
