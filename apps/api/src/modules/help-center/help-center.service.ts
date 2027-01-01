import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import {
  MAX_HELP_QUESTIONS,
  type HelpArticle,
  type HelpArticleList,
  type HelpQuestion,
  type HelpQuestionList,
  type SaveHelpQuestion,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { isUuid, notFound } from "../../core/http/not-found";
import { cleanAnswer } from "./clean-answer";
import { HelpCenterRepository } from "./help-center.repository";

/** The questions and answers an agency writes for its clients. */
@Injectable()
export class HelpCenterService {
  constructor(private readonly questions: HelpCenterRepository) {}

  /** Only what readers are meant to see. */
  async listArticles(agencyId: string): Promise<HelpArticleList> {
    const all = await this.questions.list(agencyId);
    return { items: all.filter(({ hidden }) => !hidden).map(toArticle) };
  }

  async listQuestions(agencyId: string): Promise<HelpQuestionList> {
    return { items: await this.questions.list(agencyId) };
  }

  /** One question, for whoever writes the Help Center. */
  async question(agencyId: string, id: string): Promise<HelpQuestion> {
    const found = isUuid(id) ? await this.questions.find(agencyId, id) : null;
    if (!found) throw notFound();
    return found;
  }

  /** One question as its readers see it; a hidden one isn't there for them. */
  async article(agencyId: string, id: string): Promise<HelpArticle> {
    const found = await this.question(agencyId, id);
    if (found.hidden) throw notFound();
    return toArticle(found);
  }

  async add(agencyId: string, input: SaveHelpQuestion, actor: Actor): Promise<HelpQuestion> {
    const added = await this.questions.add(agencyId, cleaned(input), MAX_HELP_QUESTIONS, actor);
    if (!added) {
      throw new ConflictException({
        code: "help_center_full",
        message: `You can have up to ${MAX_HELP_QUESTIONS} questions`,
      });
    }
    return added;
  }

  async update(
    agencyId: string,
    id: string,
    input: SaveHelpQuestion,
    actor: Actor,
  ): Promise<HelpQuestion> {
    if (!isUuid(id)) throw notFound();
    const saved = await this.questions.update(agencyId, id, cleaned(input), actor);
    if (!saved) throw notFound();
    return saved;
  }

  async remove(agencyId: string, id: string, actor: Actor): Promise<void> {
    if (!isUuid(id) || !(await this.questions.remove(agencyId, id, actor))) throw notFound();
  }

  async reorder(agencyId: string, ids: string[], actor: Actor): Promise<HelpQuestionList> {
    if (!(await this.questions.reorder(agencyId, ids, actor))) {
      throw new BadRequestException("ids: List every question once");
    }
    return this.listQuestions(agencyId);
  }
}

const cleaned = (input: SaveHelpQuestion): SaveHelpQuestion => ({
  ...input,
  answer: cleanAnswer(input.answer),
});

const toArticle = ({ hidden: _hidden, ...article }: HelpQuestion): HelpArticle => article;
