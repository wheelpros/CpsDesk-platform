import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../../mcp/changes/change";
import { MyFormsService } from "./my-forms.service";

@Injectable()
export class FormDraftChanges {
  constructor(private readonly forms: MyFormsService) {}

  tools() {
    return [
      change(
        "save_my_form_draft",
        "Save unfinished answers by question ID without sending them. Answers left out stay as they are.",
        async ({ agency, user }, { id, answers }) => {
          const form = await this.forms.open(agency.id, user, id);
          const questions = new Map(
            form.sections.flatMap((section) => section.questions).map((q) => [q.id, q]),
          );
          const given = Object.entries(answers);
          requireChange(form.status === "waiting" && given.length);
          for (const [questionId, answer] of given) {
            const type = questions.get(questionId)?.type;
            const picked = Array.isArray(answer);
            requireChange(picked ? type === "checklist" : type === "text" || type === "paragraph");
          }
          return {
            state: [form.version, form.draft],
            names: {
              [id]: form.title,
              ...Object.fromEntries([...questions.values()].map((q) => [q.id, q.prompt])),
            },
            apply: async () => {
              const draft = { answers: { ...form.draft, ...answers } };
              await this.forms.saveDraft(agency.id, user, id, draft);
              return id;
            },
          };
        },
      ),
    ];
  }
}
