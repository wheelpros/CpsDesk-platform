import type { UserRow } from "../../core/auth/sessions/sessions.repository";

/** Who is asking. The Director reaches every announcement, a sender only their own. */
export interface AnnouncementManager {
  id: string;
  director: boolean;
}

export const managerOf = (user: UserRow): AnnouncementManager => ({
  id: user.id,
  director: user.role === "director",
});

export const manages = (viewer: AnnouncementManager, senderId: string | null) =>
  viewer.director || senderId === viewer.id;
