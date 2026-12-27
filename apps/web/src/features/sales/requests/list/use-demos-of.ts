import type { DemoLink, DemoRequest } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { demosOfQuery } from "../../demos/demos-api";

/** The demos made for these requests, by link. Empty while the demo site doesn't answer: the list does without. */
export function useDemosOf(requests: readonly DemoRequest[]): ReadonlyMap<string, DemoLink> {
  const ids = requests.flatMap(({ demoLinkId }) => demoLinkId ?? []);
  const { data } = useQuery({ ...demosOfQuery(ids), enabled: ids.length > 0 });
  return new Map(data?.items.map((demo) => [demo.id, demo]));
}
