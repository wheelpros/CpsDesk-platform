import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";
import type { WantedTeammate } from "./post-teammates.repository";
import {
  CONTENT_CAPTION_TEXT_MAX_LENGTH,
  type CreatePost,
  type UpdatePost,
} from "@cpsdesk/contracts";
import { sanitizeRichText } from "../../../core/html/rich-text";
import { notFound } from "../../../core/http/not-found";
import { ContentPeopleRepository } from "../content-people.repository";
import { canPublish } from "../content-rules";
import type { StaffViewer } from "../content-viewer";
import type { PostValues } from "./post-writes.repository";

/** The business rules a post's fields must pass before they're written. */
@Injectable()
export class PostChecks {
  constructor(private readonly people: ContentPeopleRepository) {}

  /** What gets stored: publishing needs content.publish, and the client must be the viewer's. */
  async valuesFor(
    agencyId: string,
    viewer: StaffViewer,
    input: CreatePost | UpdatePost,
  ): Promise<PostValues> {
    const publishes = !input.keepDraft && (input.publishNow || input.date !== null);
    const publishesNow = publishes && input.publishNow;
    if (publishes && !canPublish(viewer)) {
      throw new ForbiddenException("Only someone who can publish schedules or publishes posts");
    }
    if (publishes && !publishesNow && !input.time) {
      throw new BadRequestException("time: a scheduled post needs its time");
    }
    if (input.clientId === null && !canPublish(viewer)) {
      throw new ForbiddenException("Only someone who can publish makes a public post");
    }
    if (input.clientId) await this.checkClient(agencyId, viewer, input.clientId);
    const caption = sanitizeRichText(input.caption);
    if (caption.textLength > CONTENT_CAPTION_TEXT_MAX_LENGTH) {
      throw new BadRequestException(
        `caption: keep it to ${CONTENT_CAPTION_TEXT_MAX_LENGTH} characters`,
      );
    }
    return {
      title: input.title,
      clientAccountId: input.clientId,
      platform: input.platform,
      type: input.type,
      shape: input.shape,
      caption: caption.html,
      link: input.link,
      priority: input.priority,
      dueDate: input.dueDate,
      notes: input.notes,
      date: publishesNow ? null : input.date,
      time: publishesNow || !input.date ? null : input.time,
      status: publishes ? "published" : "draft",
    };
  }

  /** Another agency's client, or one the viewer can't see, is the same 404 as none. */
  async checkClient(agencyId: string, viewer: StaffViewer, clientId: string) {
    const [client] = await this.people.clientsFor(agencyId, viewer, clientId);
    if (!client) throw notFound();
  }

  /**
   * Newcomers come from the client's team (any staff for a public post):
   * anyone else would be told about a post they can't open. Who is already
   * on the post may stay when the client changes; the form flags them.
   */
  async checkTeam(
    agencyId: string,
    clientId: string | null,
    wanted: readonly WantedTeammate[],
    already: readonly string[],
  ): Promise<WantedTeammate[]> {
    const team = [...new Map(wanted.map((mate) => [mate.userId, mate])).values()];
    const newcomers = team.map((mate) => mate.userId).filter((id) => !already.includes(id));
    if (!newcomers.length) return team;
    const pool = new Set((await this.people.pool(agencyId, clientId)).map((person) => person.id));
    if (newcomers.some((id) => !pool.has(id))) {
      throw new BadRequestException("teammates: only the client's team can work on its posts");
    }
    return team;
  }
}
