import { Injectable } from "@nestjs/common";
import { teamResultsPage, textDirectionOf, type Locale } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { listSeparatorOf } from "../../../core/i18n/list-separator";
import { StorageService } from "../../../core/storage/storage.service";
import { TeamViewers, type TeamViewer } from "../team-viewer";
import { ResultsRepository } from "./results.repository";

const headings: Record<Locale, [string, string]> = {
  en: ["Name", "Submitted (UTC)"],
  ar: ["الاسم", "وقت الإرسال (UTC)"],
  de: ["Name", "Eingereicht (UTC)"],
  es: ["Nombre", "Enviado (UTC)"],
  fr: ["Nom", "Envoi (UTC)"],
  it: ["Nome", "Invio (UTC)"],
};

@Injectable()
export class TeamResultsService {
  constructor(
    private readonly viewers: TeamViewers,
    private readonly results: ResultsRepository,
    private readonly storage: StorageService,
  ) {}
  async page(agencyId: string, user: UserRow, id: string, page: number) {
    return this.pageFor(agencyId, await this.viewers.of(agencyId, user), id, page);
  }
  async pageFor(agencyId: string, viewer: TeamViewer, id: string, page: number) {
    if (!isUuid(id)) throw notFound();
    return teamResultsPage.parse(await this.results.page(agencyId, viewer, id, page));
  }
  /** One recipient's answers, or null while they haven't sent them. */
  async answersOf(agencyId: string, viewer: TeamViewer, id: string, userId: string) {
    if (!isUuid(id) || !isUuid(userId)) throw notFound();
    return this.results.answersOf(agencyId, viewer, id, userId);
  }
  async link(agencyId: string, user: UserRow, id: string, fileId: string, actor: Actor) {
    if (!isUuid(id) || !isUuid(fileId)) throw notFound();
    const file = await this.results.file(
      agencyId,
      await this.viewers.of(agencyId, user),
      id,
      fileId,
      actor,
    );
    return this.storage.downloadUrl(file.key, file.name);
  }
  async export(agency: AgencyRow, user: UserRow, id: string, actor: Actor) {
    if (!isUuid(id)) throw notFound();
    const viewer = await this.viewers.of(agency.id, user);
    const { title, sections, rows } = await this.results.export(agency.id, viewer, id, actor);
    const locale = user.locale ?? agency.defaultLocale;
    const { default: writeXlsxFile } = await import("write-excel-file/node");
    const questions = sections.flatMap((s) => s.questions);
    const header = [...headings[locale], ...questions.map((q) => q.prompt)];
    const text = (value: string) => ({ type: String, value, wrap: true });
    const data = rows.map((row) => {
      const values = new Map(
        row.answers?.map((a) => [
          a.questionId,
          a.text ?? a.file?.name ?? a.choices?.join(listSeparatorOf(locale)),
        ]),
      );
      return [row.name, row.submittedAt ?? "", ...questions.map((q) => values.get(q.id) ?? "")].map(
        text,
      );
    });
    const body = await writeXlsxFile([header.map(text), ...data], {
      columns: header.map(() => ({ width: 32 })),
      rightToLeft: textDirectionOf(locale) === "rtl",
    }).toBuffer();
    return { body, fileName: title + ".xlsx" };
  }
}
