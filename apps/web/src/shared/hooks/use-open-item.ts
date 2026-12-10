import { useEffect, useState } from "react";

const firstFailed = (errors: unknown) => (Array.isArray(errors) ? errors.findIndex(Boolean) : -1);

/**
 * Which item of an editable list is open: one at a time, following it when it
 * moves, and opening the first one with something to fix when a check fails.
 * `errors` is the list's own entry in the form's errors.
 */
export function useOpenItem(errors: unknown) {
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
    closed: () => setOpen(null),
    moved: (from: number, to: number) =>
      setOpen((current) => (current === from ? to : current === to ? from : current)),
    removed: (index: number) =>
      setOpen((current) =>
        current === null || current === index ? null : current > index ? current - 1 : current,
      ),
  };
}
