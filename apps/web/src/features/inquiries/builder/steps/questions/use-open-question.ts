import { useEffect, useState } from "react";
import type { FieldErrors } from "react-hook-form";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";

type QuestionErrors = FieldErrors<InquiryFormValues>["questions"];

const firstFailed = (errors: QuestionErrors) =>
  Array.isArray(errors) ? errors.findIndex(Boolean) : -1;

/**
 * Which question is open: one at a time, following it when it moves, and
 * opening the first one with something to fix when a check fails.
 */
export function useOpenQuestion(errors: QuestionErrors) {
  const [open, setOpen] = useState<number | null>(0);

  useEffect(() => {
    const failed = firstFailed(errors);
    if (failed < 0) return;
    setOpen((current) =>
      current !== null && Array.isArray(errors) && errors[current] ? current : failed,
    );
  }, [errors]);

  return {
    open,
    toggle: (index: number) => setOpen((current) => (current === index ? null : index)),
    added: (index: number) => setOpen(index),
    moved: (from: number, to: number) =>
      setOpen((current) => (current === from ? to : current === to ? from : current)),
    removed: (index: number) =>
      setOpen((current) =>
        current === null || current === index ? null : current > index ? current - 1 : current,
      ),
  };
}
