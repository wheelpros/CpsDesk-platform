import type { ActivityReport } from "@cpsdesk/contracts";
import { useRef, useState } from "react";
import type { ReportSaves } from "./use-report-saves";

interface AutosaveOptions<T> {
  saves: ReportSaves;
  part: string;
  saved: T;
  send: (value: T) => Promise<ActivityReport>;
}

const isSame = <T extends object>(a: T, b: T) =>
  (Object.keys(a) as (keyof T)[]).every((key) => a[key] === b[key]);

export interface Autosave<T> {
  value: T;
  change: (patch: Partial<T>) => void;
  commit: () => void;
  /** For a choice, which is final as soon as it is made. */
  choose: (patch: Partial<T>) => void;
}

/**
 * A part's fields as typed. `change` keeps them, `commit` saves them when
 * they differ from what was last sent. Answers from the server never
 * overwrite what is being typed.
 */
export function useAutosave<T extends object>(options: AutosaveOptions<T>): Autosave<T> {
  const { saves, part, saved, send } = options;
  const [value, setValue] = useState(saved);
  const latest = useRef(saved);
  const sent = useRef(saved);

  const change = (patch: Partial<T>) => {
    latest.current = { ...latest.current, ...patch };
    setValue(latest.current);
    saves.startTyping(part);
  };
  const commit = () => {
    const next = latest.current;
    saves.stopTyping(part);
    if (isSame(next, sent.current)) return;
    sent.current = next;
    saves.save({ part, run: () => send(next) });
  };
  return {
    value,
    change,
    commit,
    choose: (patch) => {
      change(patch);
      commit();
    },
  };
}
