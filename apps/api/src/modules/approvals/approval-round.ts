import type { ApprovalRound } from "@cpsdesk/contracts";
import { sql, type Column } from "@cpsdesk/db";

/** A post's or a phase's round, with the names of the people in it. */
export interface RoundRow {
  round: {
    id: string;
    note: string | null;
    askedAt: Date;
    revision: number;
    revisedAt: Date | null;
    askedUserId: string | null;
    outcome: ApprovalRound["outcome"];
    comment: string | null;
    answeredAt: Date | null;
  };
  askedBy: string | null;
  askedUser: string | null;
  answeredBy: string | null;
}

/** The name behind a column of user ids; none once they are gone. */
export const personName = (id: Column) =>
  sql<string | null>`(select u.name from users u where u.id = ${id})`;

const openRoundOf = (rounds: readonly RoundRow[]) =>
  rounds.find(({ round }) => round.outcome === null);

/** Only the person who was asked answers; an ask that names nobody is for anyone at the client. */
export function mayAnswer(viewerId: string, rounds: readonly RoundRow[]): boolean {
  const asked = openRoundOf(rounds)?.round.askedUserId;
  return !asked || asked === viewerId;
}

/** The history and who is being waited for, as the page shows them. */
export const presentRounds = (rounds: readonly RoundRow[]) => ({
  rounds: rounds.map(({ round, askedBy, answeredBy }): ApprovalRound => ({
    id: round.id,
    askedBy,
    note: round.note,
    askedAt: round.askedAt.toISOString(),
    revision: round.revision,
    revisedAt: round.revisedAt?.toISOString() ?? null,
    outcome: round.outcome,
    answeredBy,
    comment: round.comment,
    answeredAt: round.answeredAt?.toISOString() ?? null,
  })),
  waitingFor: openRoundOf(rounds)?.askedUser ?? null,
});
