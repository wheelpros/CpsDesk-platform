import { sharedSampleTexts, type SampleSet } from "@cpsdesk/db";
import type { ContractText } from "@cpsdesk/contracts";

const { contracts: c } = sharedSampleTexts;

type Fields = ContractText["fields"];
type ProjectSample = SampleSet["contracts"]["waiting"];

const COMMON: Fields = {
  background: c.background.ar,
  obligationFirst: c.agencyDuties.ar,
  obligationSecond: c.clientDuties.ar,
  milestones: c.milestones.ar,
  revisionCount: c.rounds.ar,
  revisionDefinition: c.roundMeaning.ar,
  confidentialInfo: c.confidentialInfo.ar,
};

const withFields = (fields: Fields): ContractText => ({
  fields: { ...COMMON, ...fields },
  sections: ["revisions", "confidentiality"],
  own: [],
});

/** Paid in two halves, with the project's phases as what is included. */
export const projectTerms = ({ purpose, included }: ProjectSample) =>
  withFields({
    purpose: purpose.ar,
    scopeIncluded: included.ar,
    price: c.projectPrice.ar,
    schedule: c.halves.ar,
  });

/** Paid every month. What it is for is still to be written in the template. */
export const monthlyTerms = (purpose = "") =>
  withFields({ purpose, price: c.monthlyPrice.ar, schedule: c.monthly.ar });
