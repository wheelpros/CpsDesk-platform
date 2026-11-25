import { TriangleAlert } from "lucide-react";

export const noteIdOf = (questionId: string) => `answer-note-${questionId}`;

/** What is wrong with an answer, under it. */
export function AnswerNote({ questionId, text }: { questionId: string; text: string | null }) {
  return (
    <p id={noteIdOf(questionId)} role="status" className="text-sm font-bold text-danger">
      {text && (
        <span className="note-in flex items-center gap-1.5 pt-2">
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          {text}
        </span>
      )}
    </p>
  );
}
