import type { ContentCard } from "@cpsdesk/contracts";
import { dateLocaleOf } from "@/shared/lib/time/dates";

export interface MonthGroup {
  /** YYYY-MM. */
  key: string;
  label: string;
  posts: ContentCard[];
}

/** Posts under the month they go out, or were last changed when they have no date; in list order. */
export function groupByMonth(posts: readonly ContentCard[], language: string): MonthGroup[] {
  const format = new Intl.DateTimeFormat(dateLocaleOf(language), {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const groups = new Map<string, MonthGroup>();
  for (const post of posts) {
    const key = (post.date ?? post.updatedAt).slice(0, 7);
    const group = groups.get(key) ?? {
      key,
      label: format.format(new Date(`${key}-01T00:00:00Z`)),
      posts: [],
    };
    group.posts.push(post);
    groups.set(key, group);
  }
  return [...groups.values()];
}
