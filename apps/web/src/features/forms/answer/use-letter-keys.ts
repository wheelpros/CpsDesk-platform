import type { FormQuestion } from "@cpsdesk/contracts";
import { useEffect } from "react";
import type { Answer } from "./answers";
import { toggleChoice } from "./controls/choice-tiles";

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.matches("textarea, select, [role=combobox], input:not([type=checkbox], [type=radio])");

/** A checklist's options by their letters, unless the person is typing or a pop-up is open. */
export function useLetterKeys(
  question: FormQuestion,
  answer: Answer | undefined,
  onChange: (value: string[]) => void,
) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (question.type !== "checklist" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTyping(event.target) || document.querySelector("[role=dialog], [role=alertdialog]"))
        return;
      if (!/^[a-z]$/i.test(event.key)) return;
      const option = question.options[event.key.toUpperCase().charCodeAt(0) - 65];
      if (option !== undefined) onChange(toggleChoice(question, answer, option));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
}
