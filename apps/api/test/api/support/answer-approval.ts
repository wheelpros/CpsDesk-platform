import type { ProjectFixtures } from "./project-fixtures";

const NOTHING_SEEN = { roundId: "00000000-0000-4000-8000-000000000000", revision: 1 };

/** Answers the newest ask on a post or a phase as it reads now, the way the client's page does. */
export async function answerApproval(
  f: ProjectFixtures,
  cookie: string,
  itemUrl: string,
  answer: object,
) {
  const item = (await f.call(cookie, "GET", itemUrl)).json();
  const [round] = item.rounds ?? [];
  const seen = round ? { roundId: round.id, revision: round.revision } : NOTHING_SEEN;
  return f.call(cookie, "POST", `${itemUrl}/approval/answer`, { ...seen, ...answer });
}
