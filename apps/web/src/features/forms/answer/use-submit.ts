import type { MyForm, SubmittedAnswer } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { myFormsApi } from "../forms-api";
import { refreshForms } from "../forms-queries";
import { isFilled, type Answer, type Answers } from "./answers";

/** A file the server won't take, and the question it answers. */
class RefusedFile extends Error {
  constructor(
    readonly questionId: string,
    readonly reason: string,
  ) {
    super(reason);
  }
}

const REFUSED: Record<number, string> = {
  413: "forms.answer.fileTooBig",
  415: "forms.answer.fileType",
};

interface SubmitOptions {
  form: MyForm;
  answers: Answers;
  onSent: () => void;
  onFileRefused: (questionId: string, reason: string) => void;
}

/** Uploads the files, then sends every answer at once. A retry doesn't upload a file again. */
export function useSubmit({ form, answers, onSent, onFileRefused }: SubmitOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const uploaded = useRef(new Map<File, string>());

  const upload = async (questionId: string, file: File) => {
    const known = uploaded.current.get(file);
    if (known) return known;
    const { id } = await myFormsApi.upload(form.id, questionId, file).catch((error: unknown) => {
      const reason = error instanceof ApiRequestError && REFUSED[error.status];
      throw reason ? new RefusedFile(questionId, reason) : error;
    });
    uploaded.current.set(file, id);
    return id;
  };

  const valueOf = async (questionId: string, answer: Answer): Promise<SubmittedAnswer["value"]> => {
    if (answer instanceof File) return { fileId: await upload(questionId, answer) };
    return typeof answer === "string" ? { text: answer } : { choices: answer };
  };

  return useMutation({
    mutationFn: async () => {
      const sent: SubmittedAnswer[] = [];
      for (const [questionId, answer] of Object.entries(answers)) {
        if (!isFilled(answer)) continue;
        sent.push({ questionId, value: await valueOf(questionId, answer) });
      }
      await myFormsApi.submit(form.id, { version: form.version, answers: sent });
    },
    onSuccess: async () => {
      onSent();
      await refreshForms(queryClient);
    },
    onError: async (error) => {
      if (error instanceof RefusedFile) return onFileRefused(error.questionId, error.reason);
      const answered = error instanceof ApiRequestError && error.code === "form_answered";
      toast.error(
        errorMessage(error, t, {
          404: "forms.answer.gone",
          409: answered ? "forms.answer.alreadySent" : "forms.answer.changed",
        }),
      );
      if (error instanceof ApiRequestError && [404, 409].includes(error.status)) {
        await refreshForms(queryClient);
      }
    },
  });
}
