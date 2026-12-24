import type { StaffPost, UpdatePost } from "@cpsdesk/contracts";

/** The post as it stands, in the shape a save takes: everyone on it stays as they are. */
export function postInputOf(post: StaffPost): UpdatePost {
  const { title, type, shape, platform, caption, link, priority, dueDate, notes, version } = post;
  return {
    title,
    clientId: post.client?.id ?? null,
    type,
    shape,
    platform,
    caption,
    link,
    priority,
    dueDate,
    notes,
    version,
    date: post.date,
    time: post.time,
    publishNow: post.published && post.date === null,
    teammates: post.teammates.map(({ id }) => ({ userId: id })),
  };
}
