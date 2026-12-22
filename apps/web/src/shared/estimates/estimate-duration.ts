import { ESTIMATE_MAX_MINUTES, type EstimatedPart } from "@cpsdesk/contracts";

function parseWholeNumber(input: string) {
  const digits = input
    .trim()
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) & 15));
  return /^\d*$/.test(digits) ? Number(digits) : NaN;
}

export function estimateFromFields(hoursInput: string, minutesInput: string) {
  const hours = parseWholeNumber(hoursInput);
  const minutes = parseWholeNumber(minutesInput);
  const total = hours * 60 + minutes;
  if (minutes > 59 || !Number.isInteger(total) || total <= 0 || total > ESTIMATE_MAX_MINUTES) {
    return null;
  }
  return total;
}

/** An estimate as the dialog's two fields; empty when there is none yet. */
export function fieldsFromEstimate(total: number | null) {
  if (total === null) return { hours: "", minutes: "" };
  return { hours: String(Math.floor(total / 60)), minutes: String(total % 60) };
}

export function formatEstimate(total: number, language: string) {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const format = (value: number, unit: "hour" | "minute") =>
    new Intl.NumberFormat(language, { style: "unit", unit, unitDisplay: "short" }).format(value);
  return [hours && format(hours, "hour"), minutes && format(minutes, "minute")]
    .filter(Boolean)
    .join(" ");
}

/** Several people's time together; someone deactivated isn't waited for. */
export function summarizeEstimates(members: readonly (EstimatedPart & { active: boolean })[]) {
  return {
    total: members.reduce((sum, member) => sum + (member.estimateMinutes ?? 0), 0),
    missing: members.filter(
      (member) => member.active && member.requireEstimate && member.estimateMinutes === null,
    ).length,
    hasEstimates: members.some(
      (member) => member.requireEstimate || member.estimateMinutes !== null,
    ),
  };
}
