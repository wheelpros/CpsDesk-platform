import type { ContentTestbed } from "../content/content-testbed";

type Caller = Pick<ContentTestbed, "f">;

interface Notice {
  type: string;
  params: Record<string, string>;
  target: { id: string };
  gone: boolean;
}

/** Someone's notices of one type, newest first. */
export async function noticesOf(bed: Caller, cookie: string, type: string): Promise<Notice[]> {
  const { items } = (await bed.f.call(cookie, "GET", "/api/notifications")).json();
  return items.filter((notice: Notice) => notice.type === type);
}

export const newestNotice = async (bed: Caller, cookie: string, type: string) =>
  (await noticesOf(bed, cookie, type))[0];
