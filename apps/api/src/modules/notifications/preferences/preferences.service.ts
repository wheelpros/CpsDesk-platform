import { Injectable } from "@nestjs/common";
import {
  CATEGORIES_FOR,
  DEFAULT_CHANNELS,
  DEFAULT_SOUND,
  EMAIL_CATEGORIES,
  type Channels,
  type NotificationCategory,
  type NotificationPreferences,
  type NotificationPreferencesInput,
} from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { NotificationReaders } from "../notification-readers";
import { PreferencesRepository } from "./preferences.repository";

const emails = (category: NotificationCategory) => EMAIL_CATEGORIES.includes(category);

/** Email only where the portal sends one for the category. */
const allowed = (category: NotificationCategory, chosen: Channels): Channels => ({
  email: emails(category) && chosen.email,
  push: chosen.push,
});

/**
 * How each person hears about each category beyond the portal: by email,
 * by push to their browsers, and whether a new notice plays a sound.
 */
@Injectable()
export class PreferencesService {
  constructor(
    private readonly readers: NotificationReaders,
    private readonly preferences: PreferencesRepository,
  ) {}

  async get(agencyId: string, user: UserRow): Promise<NotificationPreferences> {
    await this.readers.assert(agencyId, user);
    const stored = await this.preferences.of(agencyId, user.id);
    const chosen = new Map(stored.categories.map((row) => [row.category, row]));
    return {
      categories: CATEGORIES_FOR[user.kind].map((category) => ({
        category,
        ...allowed(category, chosen.get(category) ?? DEFAULT_CHANNELS[category]),
      })),
      sound: stored.sound ?? DEFAULT_SOUND,
    };
  }

  async save(
    agencyId: string,
    user: UserRow,
    input: NotificationPreferencesInput,
  ): Promise<NotificationPreferences> {
    await this.readers.assert(agencyId, user);
    const categories = input.categories
      .filter(({ category }) => CATEGORIES_FOR[user.kind].includes(category))
      .map((row) => ({ category: row.category, ...allowed(row.category, row) }));
    await this.preferences.save(agencyId, user.id, { categories, sound: input.sound });
    return this.get(agencyId, user);
  }

  /** The people here who want this category by email; each module sends its own. */
  async wantingEmail<T extends { id: string }>(
    agencyId: string,
    people: readonly T[],
    category: NotificationCategory,
  ): Promise<T[]> {
    const ids = new Set(
      await this.wanting(
        agencyId,
        people.map((person) => person.id),
        category,
        "email",
      ),
    );
    return people.filter((person) => ids.has(person.id));
  }

  /** Of these people, who wants this category by email, or by push. */
  async wanting(
    agencyId: string,
    userIds: readonly string[],
    category: NotificationCategory,
    channel: keyof Channels,
  ): Promise<string[]> {
    const chosen = new Map(
      (await this.preferences.forCategory(agencyId, userIds, category)).map((row) => [
        row.userId,
        row,
      ]),
    );
    return userIds.filter(
      (id) => allowed(category, chosen.get(id) ?? DEFAULT_CHANNELS[category])[channel],
    );
  }
}
